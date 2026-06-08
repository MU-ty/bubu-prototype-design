import 'dart:async';
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';

import '../../app/tokens.dart';
import '../../data/api/api_client.dart';
import '../../data/api/session_socket.dart';
import '../_shared/handwriting/handwriting_canvas.dart';
import '../_shared/handwriting/handwriting_controller.dart';

/// 随堂练「真后端」闭环页：登录 → 连 WebSocket → 收到老师推送强制作答
/// → 手写作答抓图上传 → 提交 → 展示 AI 批阅结果。与 mock 版 ClassroomQuizPage 并存。
class LiveClassroomPage extends StatefulWidget {
  const LiveClassroomPage({super.key});

  @override
  State<LiveClassroomPage> createState() => _LiveClassroomPageState();
}

enum _Stage { loading, login, waiting, answering, submitting, result, error }

class _LiveClassroomPageState extends State<LiveClassroomPage> {
  final _api = StudentApi.instance;
  final _canvasKey = GlobalKey();

  _Stage _stage = _Stage.loading;
  String _error = '';

  // login
  final _accountCtrl = TextEditingController(text: 'stu001');
  final _passwordCtrl = TextEditingController(text: 'bubu123');
  bool _authBusy = false;

  // classroom
  String? _classSessionId;
  SessionSocket? _socket;
  StreamSubscription? _sub;
  Timer? _poll;

  // active practice
  String? _practiceId;
  List<Map<String, dynamic>> _questions = const [];
  HandwritingController? _answerCtrl;
  String? _selectedOption;

  // result
  Map<String, dynamic>? _result;

  @override
  void initState() {
    super.initState();
    _bootstrap();
  }

  @override
  void dispose() {
    _poll?.cancel();
    _sub?.cancel();
    _socket?.dispose();
    _answerCtrl?.dispose();
    _accountCtrl.dispose();
    _passwordCtrl.dispose();
    super.dispose();
  }

  Future<void> _bootstrap() async {
    if (!_api.isAuthed) {
      setState(() => _stage = _Stage.login);
      return;
    }
    await _enterClassroom();
  }

  Future<void> _doLogin() async {
    if (_authBusy) return;
    setState(() {
      _authBusy = true;
      _error = '';
    });
    try {
      await _api.login(_accountCtrl.text.trim(), _passwordCtrl.text);
      await _enterClassroom();
    } catch (e) {
      setState(() => _error = '$e');
    } finally {
      if (mounted) setState(() => _authBusy = false);
    }
  }

  Future<void> _enterClassroom() async {
    setState(() => _stage = _Stage.loading);
    try {
      final session = await _api.classroomSession();
      if (!mounted) return;
      if (session['active'] == true && session['sessionId'] != null) {
        _connect(session['sessionId'] as String);
      } else {
        setState(() => _stage = _Stage.waiting);
        _startPolling();
      }
    } catch (e) {
      setState(() {
        _stage = _Stage.error;
        _error = '$e';
      });
    }
  }

  void _startPolling() {
    _poll?.cancel();
    _poll = Timer.periodic(const Duration(seconds: 4), (_) async {
      if (_classSessionId != null) return;
      try {
        final session = await _api.classroomSession();
        if (session['active'] == true && session['sessionId'] != null) {
          _poll?.cancel();
          _connect(session['sessionId'] as String);
        }
      } catch (_) {}
    });
  }

  void _connect(String sessionId) {
    if (_classSessionId == sessionId && _socket != null) return;
    _poll?.cancel();
    _classSessionId = sessionId;
    _socket?.dispose();
    _sub?.cancel();
    _socket = SessionSocket(sessionId, token: _api.token);
    _sub = _socket!.messages.listen(_onMessage);
    _socket!.connect();
    if (mounted && _stage != _Stage.answering) {
      setState(() => _stage = _Stage.waiting);
    }
  }

  void _onMessage(Map<String, dynamic> msg) {
    final type = msg['type'];
    if (type == 'practice_push') {
      final raw = (msg['questions'] as List?) ?? const [];
      final questions = raw
          .whereType<Map>()
          .map((e) => e.cast<String, dynamic>())
          .toList(growable: false);
      _beginPractice(msg['practiceSessionId'] as String?, questions);
    }
  }

  void _beginPractice(String? practiceId, List<Map<String, dynamic>> questions) {
    if (practiceId == null) return;
    _answerCtrl?.dispose();
    setState(() {
      _practiceId = practiceId;
      _questions = questions;
      _answerCtrl = HandwritingController();
      _selectedOption = null;
      _result = null;
      _stage = _Stage.answering;
    });
  }

  List<_Opt> _optionsOf(Map<String, dynamic> q) {
    final opts = q['options'];
    if (opts is! List) return const [];
    final out = <_Opt>[];
    for (var i = 0; i < opts.length; i++) {
      final o = opts[i];
      if (o is Map) {
        out.add(_Opt('${o['id'] ?? String.fromCharCode(65 + i)}', '${o['text'] ?? ''}'));
      } else {
        out.add(_Opt(String.fromCharCode(65 + i), '$o'));
      }
    }
    return out;
  }

  Future<Uint8List?> _captureCanvas() async {
    try {
      final ctx = _canvasKey.currentContext;
      if (ctx == null) return null;
      final boundary = ctx.findRenderObject() as RenderRepaintBoundary?;
      if (boundary == null) return null;
      final image = await boundary.toImage(pixelRatio: 2.0);
      final byteData = await image.toByteData(format: ui.ImageByteFormat.png);
      return byteData?.buffer.asUint8List();
    } catch (_) {
      return null;
    }
  }

  Future<void> _submit() async {
    if (_practiceId == null || _stage == _Stage.submitting) return;
    setState(() {
      _stage = _Stage.submitting;
      _error = '';
    });
    try {
      final mediaUrls = <String>[];
      final bytes = await _captureCanvas();
      if (bytes != null && bytes.isNotEmpty) {
        final url = await _api.uploadImage(bytes, filename: 'practice.png');
        mediaUrls.add(url);
      }
      final result = await _api.submitPractice(
        practiceSessionId: _practiceId!,
        answers: {
          if (_selectedOption != null) 'answer': _selectedOption,
          'text': _selectedOption ?? '',
        },
        mediaUrls: mediaUrls,
      );
      if (!mounted) return;
      setState(() {
        _result = result;
        _stage = _Stage.result;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _stage = _Stage.answering;
        _error = '提交失败：$e';
      });
    }
  }

  void _backToWaiting() {
    _answerCtrl?.dispose();
    setState(() {
      _answerCtrl = null;
      _practiceId = null;
      _questions = const [];
      _result = null;
      _stage = _Stage.waiting;
    });
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: _stage != _Stage.answering && _stage != _Stage.submitting,
      child: Material(
        color: AppColors.pageBg,
        child: SafeArea(child: _body()),
      ),
    );
  }

  Widget _body() {
    switch (_stage) {
      case _Stage.loading:
        return const Center(child: CircularProgressIndicator());
      case _Stage.login:
        return _loginView();
      case _Stage.waiting:
        return _waitingView();
      case _Stage.answering:
      case _Stage.submitting:
        return _answerView();
      case _Stage.result:
        return _resultView();
      case _Stage.error:
        return _errorView();
    }
  }

  Widget _loginView() {
    return Center(
      child: Container(
        width: 360,
        padding: const EdgeInsets.all(28),
        decoration: BoxDecoration(
          color: AppColors.cardBg,
          borderRadius: BorderRadius.circular(AppRadius.card),
          boxShadow: AppShadows.card,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text('步步学生端 · 课堂登录',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: AppColors.textTitle)),
            const SizedBox(height: 18),
            TextField(
              controller: _accountCtrl,
              decoration: const InputDecoration(labelText: '账号', border: OutlineInputBorder()),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _passwordCtrl,
              obscureText: true,
              decoration: const InputDecoration(labelText: '密码', border: OutlineInputBorder()),
            ),
            if (_error.isNotEmpty) ...[
              const SizedBox(height: 10),
              Text(_error, style: const TextStyle(color: Colors.red, fontSize: 12)),
            ],
            const SizedBox(height: 18),
            FilledButton(
              onPressed: _authBusy ? null : _doLogin,
              child: Text(_authBusy ? '登录中…' : '登录并进入课堂'),
            ),
            const SizedBox(height: 10),
            Text('演示账号 stu001 / bubu123 · 后端 ${ApiConfig.base}',
                textAlign: TextAlign.center,
                style: const TextStyle(fontSize: 11, color: AppColors.textHint)),
          ],
        ),
      ),
    );
  }

  Widget _waitingView() {
    final name = _api.user?['name'] ?? '同学';
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            _classSessionId != null ? Icons.wifi_tethering_rounded : Icons.hourglass_empty_rounded,
            size: 56,
            color: AppColors.brand,
          ),
          const SizedBox(height: 16),
          Text(
            _classSessionId != null ? '已进入课堂，等待老师推送随堂练…' : '等待老师开课…',
            style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: AppColors.textTitle),
          ),
          const SizedBox(height: 8),
          Text('$name · ${_classSessionId != null ? '已连接实时通道' : '正在轮询课堂状态'}',
              style: const TextStyle(fontSize: 13, color: AppColors.textMuted)),
        ],
      ),
    );
  }

  Widget _answerView() {
    final q = _questions.isNotEmpty ? _questions.first : <String, dynamic>{};
    final stem = '${q['stem'] ?? q['text'] ?? '请完成老师推送的题目'}';
    final score = q['score'];
    final options = _optionsOf(q);
    final submitting = _stage == _Stage.submitting;

    return Column(
      children: [
        Container(
          width: double.infinity,
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
          decoration: const BoxDecoration(
            color: AppColors.cardBg,
            border: Border(bottom: BorderSide(color: AppColors.border)),
          ),
          child: Row(
            children: [
              const Icon(Icons.assignment_outlined, color: AppColors.brand),
              const SizedBox(width: 8),
              const Text('随堂练（强制作答）',
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: AppColors.textTitle)),
              const Spacer(),
              FilledButton.icon(
                onPressed: submitting ? null : _submit,
                icon: submitting
                    ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                    : const Icon(Icons.send_rounded, size: 18),
                label: Text(submitting ? '批阅中…' : '提交作答'),
              ),
            ],
          ),
        ),
        Expanded(
          child: Padding(
            padding: const EdgeInsets.all(AppSpacing.lg),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: AppColors.brandTint,
                    borderRadius: BorderRadius.circular(AppRadius.button),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('题目${score != null ? '  ·  $score 分' : ''}',
                          style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: AppColors.brand)),
                      const SizedBox(height: 6),
                      Text(stem, style: const TextStyle(fontSize: 15, color: AppColors.textBody, height: 1.5)),
                    ],
                  ),
                ),
                if (options.isNotEmpty) ...[
                  const SizedBox(height: 12),
                  Wrap(
                    spacing: 10,
                    runSpacing: 10,
                    children: options.map((o) {
                      final active = _selectedOption == o.id;
                      return ChoiceChip(
                        selected: active,
                        label: Text('${o.id}. ${o.text}'),
                        onSelected: (_) => setState(() => _selectedOption = o.id),
                      );
                    }).toList(),
                  ),
                ],
                const SizedBox(height: 12),
                if (_error.isNotEmpty)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: Text(_error, style: const TextStyle(color: Colors.red, fontSize: 12)),
                  ),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          const Text('手写作答区（提交后由 AI 识别批阅）',
                              style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: AppColors.textTitle)),
                          const Spacer(),
                          if (_answerCtrl != null)
                            TextButton.icon(
                              onPressed: () => _answerCtrl!.clear(),
                              icon: const Icon(Icons.cleaning_services_outlined, size: 16),
                              label: const Text('清空'),
                            ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Expanded(
                        child: RepaintBoundary(
                          key: _canvasKey,
                          child: _answerCtrl == null
                              ? const SizedBox.shrink()
                              : HandwritingCanvas(
                                  controller: _answerCtrl!,
                                  background: Colors.white,
                                  showGrid: true,
                                  borderRadius: BorderRadius.circular(AppRadius.button),
                                ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _resultView() {
    final r = _result ?? const {};
    final isCorrect = r['isCorrect'];
    final score = r['score'];
    final maxScore = r['maxScore'];
    final feedback = '${r['feedback'] ?? ''}';
    final tags = (r['errorTags'] as List?)?.map((e) => '$e').toList() ?? const [];
    final ok = isCorrect == true;
    final color = ok ? AppColors.success : (isCorrect == false ? Colors.redAccent : AppColors.brand);

    return Center(
      child: Container(
        width: 420,
        padding: const EdgeInsets.all(28),
        decoration: BoxDecoration(
          color: AppColors.cardBg,
          borderRadius: BorderRadius.circular(AppRadius.card),
          boxShadow: AppShadows.card,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(ok ? Icons.check_circle_rounded : (isCorrect == false ? Icons.cancel_rounded : Icons.hourglass_bottom_rounded),
                size: 56, color: color),
            const SizedBox(height: 12),
            Text(
              ok ? '答对了！' : (isCorrect == false ? '还需订正' : '已提交，待复核'),
              style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: color),
            ),
            const SizedBox(height: 8),
            Text('得分 ${score ?? '-'}${maxScore != null ? ' / $maxScore' : ''}',
                style: const TextStyle(fontSize: 15, color: AppColors.textBody)),
            if (feedback.isNotEmpty) ...[
              const SizedBox(height: 14),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: AppColors.brandTint,
                  borderRadius: BorderRadius.circular(AppRadius.button),
                ),
                child: Text('AI 点评：$feedback',
                    style: const TextStyle(fontSize: 13.5, color: AppColors.textBody, height: 1.4)),
              ),
            ],
            if (tags.isNotEmpty) ...[
              const SizedBox(height: 12),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: tags
                    .map((t) => Chip(
                          label: Text(t, style: const TextStyle(fontSize: 12)),
                          backgroundColor: const Color(0xFFFFF1F0),
                          side: const BorderSide(color: Color(0xFFFFCCC7)),
                        ))
                    .toList(),
              ),
            ],
            const SizedBox(height: 22),
            FilledButton(onPressed: _backToWaiting, child: const Text('返回课堂')),
          ],
        ),
      ),
    );
  }

  Widget _errorView() {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(Icons.error_outline_rounded, size: 48, color: Colors.redAccent),
          const SizedBox(height: 12),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 32),
            child: Text(_error, textAlign: TextAlign.center, style: const TextStyle(fontSize: 14, color: AppColors.textBody)),
          ),
          const SizedBox(height: 18),
          FilledButton(onPressed: _bootstrap, child: const Text('重试')),
        ],
      ),
    );
  }
}

class _Opt {
  const _Opt(this.id, this.text);
  final String id;
  final String text;
}
