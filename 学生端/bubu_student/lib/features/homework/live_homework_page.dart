import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';

import '../../app/tokens.dart';
import '../../data/api/api_client.dart';
import '../_shared/handwriting/handwriting_canvas.dart';
import '../_shared/handwriting/handwriting_controller.dart';

/// 作业「真后端」闭环页：登录 → 作业列表 → 逐题作答（选择/填空/手写抓图）
/// → 提交 → AI 批阅结果。与 mock 版作业页并存（?page=live-hw）。
class LiveHomeworkPage extends StatefulWidget {
  const LiveHomeworkPage({super.key});

  @override
  State<LiveHomeworkPage> createState() => _LiveHomeworkPageState();
}

enum _Stage { loading, login, list, answering, submitting, result, error }

bool _isObjective(String type) => type == '选择题' || type == '判断题' || type == '填空题';

class _LiveHomeworkPageState extends State<LiveHomeworkPage> {
  final _api = StudentApi.instance;
  final _canvasKey = GlobalKey();

  _Stage _stage = _Stage.loading;
  String _error = '';

  final _accountCtrl = TextEditingController(text: 'stu001');
  final _passwordCtrl = TextEditingController(text: 'bubu123');
  bool _authBusy = false;

  List<Map<String, dynamic>> _homeworks = const [];

  // answering
  Map<String, dynamic>? _detail;
  List<Map<String, dynamic>> _questions = const [];
  int _index = 0;
  final Map<int, HandwritingController> _handCtrls = {};
  final Map<int, Uint8List> _captured = {};
  final Map<int, String> _choice = {};
  final Map<int, TextEditingController> _fillCtrls = {};

  // result
  Map<String, dynamic>? _result;

  @override
  void initState() {
    super.initState();
    _bootstrap();
  }

  @override
  void dispose() {
    for (final c in _handCtrls.values) {
      c.dispose();
    }
    for (final c in _fillCtrls.values) {
      c.dispose();
    }
    _accountCtrl.dispose();
    _passwordCtrl.dispose();
    super.dispose();
  }

  Future<void> _bootstrap() async {
    if (!_api.isAuthed) {
      setState(() => _stage = _Stage.login);
      return;
    }
    await _loadList();
  }

  Future<void> _doLogin() async {
    if (_authBusy) return;
    setState(() {
      _authBusy = true;
      _error = '';
    });
    try {
      await _api.login(_accountCtrl.text.trim(), _passwordCtrl.text);
      await _loadList();
    } catch (e) {
      setState(() => _error = '$e');
    } finally {
      if (mounted) setState(() => _authBusy = false);
    }
  }

  Future<void> _loadList() async {
    setState(() {
      _stage = _Stage.loading;
      _error = '';
    });
    try {
      final items = await _api.homeworkList();
      if (!mounted) return;
      setState(() {
        _homeworks = items.whereType<Map>().map((e) => e.cast<String, dynamic>()).toList();
        _stage = _Stage.list;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _stage = _Stage.error;
        _error = '$e';
      });
    }
  }

  HandwritingController _ctrlFor(int no) => _handCtrls.putIfAbsent(no, () => HandwritingController());
  TextEditingController _fillFor(int no) => _fillCtrls.putIfAbsent(no, () => TextEditingController());

  Future<void> _openHomework(Map<String, dynamic> hw) async {
    final id = '${hw['id']}';
    final status = '${hw['status']}';
    setState(() {
      _stage = _Stage.loading;
      _error = '';
    });
    try {
      if (status != 'todo') {
        final result = await _api.homeworkResult(id);
        if (!mounted) return;
        setState(() {
          _result = result;
          _stage = _Stage.result;
        });
        return;
      }
      final detail = await _api.homeworkDetail(id);
      if (!mounted) return;
      final qs = ((detail['questions'] as List?) ?? const [])
          .whereType<Map>()
          .map((e) => e.cast<String, dynamic>())
          .toList();
      _handCtrls.clear();
      _captured.clear();
      _choice.clear();
      setState(() {
        _detail = detail;
        _questions = qs;
        _index = 0;
        _stage = _Stage.answering;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _stage = _Stage.error;
        _error = '$e';
      });
    }
  }

  Future<void> _captureCurrent() async {
    if (_questions.isEmpty) return;
    final q = _questions[_index];
    if (_isObjective('${q['type']}')) return;
    final no = q['no'] as int? ?? _index;
    try {
      final ctx = _canvasKey.currentContext;
      if (ctx == null) return;
      final boundary = ctx.findRenderObject() as RenderRepaintBoundary?;
      if (boundary == null) return;
      final image = await boundary.toImage(pixelRatio: 2.0);
      final byteData = await image.toByteData(format: ui.ImageByteFormat.png);
      final bytes = byteData?.buffer.asUint8List();
      if (bytes != null && !_ctrlFor(no).isEmpty) {
        _captured[no] = bytes;
      }
    } catch (_) {}
  }

  Future<void> _goTo(int next) async {
    await _captureCurrent();
    if (!mounted) return;
    setState(() => _index = next.clamp(0, _questions.length - 1));
  }

  Future<void> _submit() async {
    await _captureCurrent();
    if (!mounted) return;
    setState(() {
      _stage = _Stage.submitting;
      _error = '';
    });
    try {
      final answers = <Map<String, dynamic>>[];
      for (final q in _questions) {
        final no = q['no'] as int;
        final type = '${q['type']}';
        String? answerText;
        if (type == '填空题') {
          answerText = _fillCtrls[no]?.text;
        } else if (_isObjective(type)) {
          answerText = _choice[no];
        }
        String? mediaUrl;
        final bytes = _captured[no];
        if (bytes != null && bytes.isNotEmpty) {
          mediaUrl = await _api.uploadImage(bytes, filename: 'hw-$no.png', purpose: 'homework_answer');
        }
        answers.add({
          'questionNo': no,
          'questionId': q['id'],
          'answer': answerText,
          'mediaUrl': mediaUrl,
        });
      }
      await _api.submitHomework('${_detail!['id']}', answers);
      final result = await _api.homeworkResult('${_detail!['id']}');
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

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.pageBg,
      child: SafeArea(child: _bodyForStage()),
    );
  }

  Widget _bodyForStage() {
    switch (_stage) {
      case _Stage.loading:
        return const Center(child: CircularProgressIndicator());
      case _Stage.login:
        return _loginView();
      case _Stage.list:
        return _listView();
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
            const Text('步步学生端 · 作业登录',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: AppColors.textTitle)),
            const SizedBox(height: 18),
            TextField(controller: _accountCtrl, decoration: const InputDecoration(labelText: '账号', border: OutlineInputBorder())),
            const SizedBox(height: 12),
            TextField(controller: _passwordCtrl, obscureText: true, decoration: const InputDecoration(labelText: '密码', border: OutlineInputBorder())),
            if (_error.isNotEmpty) ...[
              const SizedBox(height: 10),
              Text(_error, style: const TextStyle(color: Colors.red, fontSize: 12)),
            ],
            const SizedBox(height: 18),
            FilledButton(onPressed: _authBusy ? null : _doLogin, child: Text(_authBusy ? '登录中…' : '登录并查看作业')),
            const SizedBox(height: 10),
            Text('演示账号 stu001 / bubu123 · 后端 ${ApiConfig.base}',
                textAlign: TextAlign.center, style: const TextStyle(fontSize: 11, color: AppColors.textHint)),
          ],
        ),
      ),
    );
  }

  Widget _listView() {
    return Column(
      children: [
        _topBar('我的作业', null),
        Expanded(
          child: _homeworks.isEmpty
              ? const Center(child: Text('暂无已发布的作业', style: TextStyle(color: AppColors.textMuted)))
              : ListView.separated(
                  padding: const EdgeInsets.all(AppSpacing.lg),
                  itemCount: _homeworks.length,
                  itemBuilder: (_, i) => _homeworkCard(_homeworks[i]),
                  separatorBuilder: (_, _) => const SizedBox(height: 10),
                ),
        ),
      ],
    );
  }

  Widget _homeworkCard(Map<String, dynamic> hw) {
    final status = '${hw['status']}';
    final label = {
      'todo': '待完成',
      'submitted': '已提交',
      'reviewed': '已批阅',
      'need_fix': '待订正',
    }[status] ?? status;
    final color = {
      'todo': AppColors.brand,
      'submitted': AppColors.textMuted,
      'reviewed': AppColors.success,
      'need_fix': Colors.redAccent,
    }[status] ?? AppColors.textMuted;
    return InkWell(
      onTap: () => _openHomework(hw),
      borderRadius: BorderRadius.circular(AppRadius.card),
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: AppColors.cardBg,
          borderRadius: BorderRadius.circular(AppRadius.card),
          border: Border.all(color: AppColors.border),
          boxShadow: AppShadows.card,
        ),
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('${hw['name']}', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: AppColors.textTitle)),
                  const SizedBox(height: 6),
                  Text('共 ${hw['questionCount'] ?? 0} 题${hw['totalScore'] != null ? ' · 得分 ${hw['totalScore']}' : ''}',
                      style: const TextStyle(fontSize: 13, color: AppColors.textMuted)),
                ],
              ),
            ),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
              decoration: BoxDecoration(color: color.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(AppRadius.chip)),
              child: Text(label, style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: color)),
            ),
            const SizedBox(width: 8),
            const Icon(Icons.chevron_right_rounded, color: AppColors.textHint),
          ],
        ),
      ),
    );
  }

  Widget _answerView() {
    if (_questions.isEmpty) return const Center(child: Text('该作业暂无题目'));
    final q = _questions[_index];
    final no = q['no'] as int;
    final type = '${q['type']}';
    final stem = '${q['stem'] ?? ''}';
    final score = q['score'];
    final submitting = _stage == _Stage.submitting;
    final options = _optionsOf(q, type);

    return Column(
      children: [
        _topBar('${_detail?['name'] ?? '作业'}', '第 ${_index + 1}/${_questions.length} 题'),
        Expanded(
          child: Padding(
            padding: const EdgeInsets.all(AppSpacing.lg),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(color: AppColors.brandTint, borderRadius: BorderRadius.circular(AppRadius.button)),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('$type${score != null ? '  ·  $score 分' : ''}',
                          style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: AppColors.brand)),
                      const SizedBox(height: 6),
                      Text(stem, style: const TextStyle(fontSize: 15, color: AppColors.textBody, height: 1.5)),
                    ],
                  ),
                ),
                const SizedBox(height: 12),
                if (type == '填空题')
                  TextField(
                    controller: _fillFor(no),
                    decoration: const InputDecoration(labelText: '在此填写答案', border: OutlineInputBorder()),
                  )
                else if (options.isNotEmpty)
                  Wrap(
                    spacing: 10,
                    runSpacing: 10,
                    children: options.map((o) {
                      final active = _choice[no] == o.id;
                      return ChoiceChip(
                        selected: active,
                        label: Text('${o.id}. ${o.text}'),
                        onSelected: (_) => setState(() => _choice[no] = o.id),
                      );
                    }).toList(),
                  ),
                if (!_isObjective(type)) ...[
                  Row(
                    children: [
                      const Text('手写作答区（AI 识别批阅）',
                          style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: AppColors.textTitle)),
                      const Spacer(),
                      TextButton.icon(
                        onPressed: () => _ctrlFor(no).clear(),
                        icon: const Icon(Icons.cleaning_services_outlined, size: 16),
                        label: const Text('清空'),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Expanded(
                    child: RepaintBoundary(
                      key: _canvasKey,
                      child: HandwritingCanvas(
                        controller: _ctrlFor(no),
                        background: Colors.white,
                        showGrid: true,
                        borderRadius: BorderRadius.circular(AppRadius.button),
                      ),
                    ),
                  ),
                ] else
                  const Spacer(),
                if (_error.isNotEmpty)
                  Padding(
                    padding: const EdgeInsets.only(top: 8),
                    child: Text(_error, style: const TextStyle(color: Colors.red, fontSize: 12)),
                  ),
              ],
            ),
          ),
        ),
        _answerBottomBar(submitting),
      ],
    );
  }

  Widget _answerBottomBar(bool submitting) {
    final isLast = _index >= _questions.length - 1;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.lg, vertical: 10),
      decoration: const BoxDecoration(color: AppColors.cardBg, border: Border(top: BorderSide(color: AppColors.border))),
      child: Row(
        children: [
          OutlinedButton(
            onPressed: _index > 0 ? () => _goTo(_index - 1) : null,
            child: const Text('上一题'),
          ),
          const Spacer(),
          if (!isLast)
            FilledButton(onPressed: () => _goTo(_index + 1), child: const Text('下一题'))
          else
            FilledButton.icon(
              onPressed: submitting ? null : _submit,
              icon: submitting
                  ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                  : const Icon(Icons.send_rounded, size: 18),
              label: Text(submitting ? 'AI 批阅中…' : '提交作业'),
            ),
        ],
      ),
    );
  }

  Widget _resultView() {
    final r = _result ?? const {};
    final details = (r['details'] as List?)?.whereType<Map>().map((e) => e.cast<String, dynamic>()).toList() ?? const [];
    return Column(
      children: [
        _topBar('${r['name'] ?? '批阅结果'}', '得分 ${r['totalScore'] ?? '-'} / ${r['maxScore'] ?? '-'}'),
        Expanded(
          child: ListView.separated(
            padding: const EdgeInsets.all(AppSpacing.lg),
            itemCount: details.length,
            separatorBuilder: (_, _) => const SizedBox(height: 10),
            itemBuilder: (_, i) {
              final d = details[i];
              final ok = d['isCorrect'] == true;
              final wrong = d['isCorrect'] == false;
              final color = ok ? AppColors.success : (wrong ? Colors.redAccent : AppColors.textMuted);
              return Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: AppColors.cardBg,
                  borderRadius: BorderRadius.circular(AppRadius.card),
                  border: Border.all(color: AppColors.border),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Text('第 ${d['questionNo']} 题 · ${d['type'] ?? ''}',
                            style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: AppColors.textTitle)),
                        const Spacer(),
                        Icon(ok ? Icons.check_circle : (wrong ? Icons.cancel : Icons.help_outline), size: 18, color: color),
                        const SizedBox(width: 4),
                        Text('${d['score'] ?? '-'} / ${d['maxScore'] ?? '-'}',
                            style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: color)),
                      ],
                    ),
                    if ('${d['stem'] ?? ''}'.isNotEmpty) ...[
                      const SizedBox(height: 6),
                      Text('${d['stem']}', style: const TextStyle(fontSize: 13.5, color: AppColors.textBody)),
                    ],
                    if ('${d['feedback'] ?? ''}'.isNotEmpty) ...[
                      const SizedBox(height: 8),
                      Container(
                        width: double.infinity,
                        padding: const EdgeInsets.all(10),
                        decoration: BoxDecoration(color: AppColors.brandTint, borderRadius: BorderRadius.circular(AppRadius.button)),
                        child: Text('AI 点评：${d['feedback']}', style: const TextStyle(fontSize: 13, color: AppColors.textBody)),
                      ),
                    ],
                  ],
                ),
              );
            },
          ),
        ),
        Padding(
          padding: const EdgeInsets.all(AppSpacing.lg),
          child: SizedBox(
            width: double.infinity,
            child: FilledButton(onPressed: _loadList, child: const Text('返回作业列表')),
          ),
        ),
      ],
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

  Widget _topBar(String title, String? subtitle) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
      decoration: const BoxDecoration(color: AppColors.cardBg, border: Border(bottom: BorderSide(color: AppColors.border))),
      child: Row(
        children: [
          if (_stage != _Stage.list)
            IconButton(onPressed: _loadList, icon: const Icon(Icons.arrow_back_rounded), color: AppColors.textBody),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: AppColors.textTitle)),
              if (subtitle != null) Text(subtitle, style: const TextStyle(fontSize: 12, color: AppColors.textMuted)),
            ],
          ),
        ],
      ),
    );
  }

  List<_Opt> _optionsOf(Map<String, dynamic> q, String type) {
    if (type == '判断题') {
      return const [_Opt('对', '正确'), _Opt('错', '错误')];
    }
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
}

class _Opt {
  const _Opt(this.id, this.text);
  final String id;
  final String text;
}
