import 'package:flutter/material.dart';

import '../../app/tokens.dart';
import '../../core/api/api_config.dart';
import '../../core/api/api_mappers.dart';
import '../../core/student_session.dart';
import '../../core/widgets/status_chip.dart';
import '../../data/learning_store.dart';
import '../../data/models/homework.dart';
import '../../data/models/question.dart';

class _ResultItem {
  final int no;
  final String type;
  final String stem;
  final bool correct;
  final String? wrongNote;
  final double score;
  final double maxScore;

  const _ResultItem({
    required this.no,
    required this.type,
    required this.stem,
    required this.correct,
    this.wrongNote,
    this.score = 0,
    this.maxScore = 0,
  });
}

/// S07/09 作业结果（批改完成）。
class ResultPage extends StatefulWidget {
  final Homework homework;
  final Map<String, dynamic>? initialResult;
  final List<Question>? initialQuestions;
  const ResultPage({
    super.key,
    required this.homework,
    this.initialResult,
    this.initialQuestions,
  });

  @override
  State<ResultPage> createState() => _ResultPageState();
}

class _ResultPageState extends State<ResultPage> {
  int _selected = 0;
  bool _loading = false;
  String? _loadError;
  Map<String, dynamic>? _result;
  List<_ResultItem> _items = const [];
  List<Question> _questions = const [];

  bool get _useRealData =>
      ApiConfig.useApi || StudentSession.instance.isLoggedIn;

  @override
  void initState() {
    super.initState();
    if (_useRealData) {
      _loading = true;
      _hydrateFromApi();
    } else if (widget.initialResult != null) {
      _questions = widget.initialQuestions ?? widget.homework.questions;
      final merged = ApiMappers.mergeHomeworkResult(widget.initialResult, _questions);
      _applyResult(merged ?? widget.initialResult!);
    }
  }

  Future<void> _hydrateFromApi() async {
    final bundle = await LearningStore.instance.loadHomeworkResultBundle(widget.homework.id);
    final questions = LearningStore.instance.questionsForHomework(widget.homework.id);
    if (!mounted) return;
    setState(() {
      _loading = false;
      _questions = questions;
      if (bundle != null) {
        _applyResult(bundle);
      } else {
        _result = null;
        _items = const [];
        _loadError = LearningStore.instance.homeworkLoadError ?? '加载失败';
      }
    });
  }

  Question? _questionByNo(int no) {
    for (final q in _questions) {
      if (q.number == no) return q;
    }
    if (no > 0 && no <= _questions.length) return _questions[no - 1];
    return null;
  }

  int _normalizeQuestionNo(dynamic raw) {
    if (raw is num) return raw.toInt();
    return int.tryParse('$raw') ?? 0;
  }

  void _enrichItemsFromQuestions() {
    if (_questions.isEmpty || _items.isEmpty) return;
    _items = _items.map((item) {
      final q = _questionByNo(item.no);
      if (q == null) return item;
      return _ResultItem(
        no: item.no,
        type: item.type == '题目' ? q.type.label : item.type,
        stem: item.stem.isEmpty ? q.stem : item.stem,
        correct: item.correct,
        wrongNote: item.wrongNote,
        score: item.score,
        maxScore: item.maxScore > 0 ? item.maxScore : q.score.toDouble(),
      );
    }).toList();
  }

  String _questionTypeLabel(String? raw) {
    if (raw == null || raw.isEmpty) return '题目';
    if (raw.contains('选择')) return '选择题';
    if (raw.contains('填空')) return '填空题';
    if (raw.contains('应用') || raw.contains('解答') || raw.contains('解决')) return '应用题';
    if (raw.contains('手写')) return '手写题';
    if (raw.contains('口头')) return '口头说明题';
    return raw;
  }

  _ResultItem _itemFromDetail(Map<String, dynamic> map) {
    final no = _normalizeQuestionNo(map['questionNo']);
    final correct = map['isCorrect'] == true;
    final type = _questionTypeLabel(map['type']?.toString());
    final stem = map['stem']?.toString() ?? '';
    final score = map['score'] is num ? (map['score'] as num).toDouble() : 0.0;
    final maxScore = map['maxScore'] is num ? (map['maxScore'] as num).toDouble() : 0.0;
    final feedback = map['feedback']?.toString();
    return _ResultItem(
      no: no,
      type: type,
      stem: stem,
      correct: correct,
      wrongNote: correct
          ? null
          : (feedback != null && feedback.isNotEmpty ? feedback : '作答有误'),
      score: score,
      maxScore: maxScore,
    );
  }

  Map<String, dynamic>? _detailFor(int questionNo) {
    final details = _result?['details'];
    if (details is! List) return null;
    for (final raw in details) {
      if (raw is Map && _normalizeQuestionNo(raw['questionNo']) == questionNo) {
        return Map<String, dynamic>.from(raw);
      }
    }
    return null;
  }

  void _applyResult(Map<String, dynamic> data) {
    final details = data['details'];
    final items = <_ResultItem>[];
    if (details is List) {
      for (final raw in details) {
        if (raw is Map) {
          items.add(_itemFromDetail(Map<String, dynamic>.from(raw)));
        }
      }
      items.sort((a, b) => a.no.compareTo(b.no));
    }
    _result = data;
    _items = items;
    _enrichItemsFromQuestions();
    _loadError = items.isEmpty ? '暂无批改明细' : null;
    _selected = items.indexWhere((item) => !item.correct);
    if (_selected < 0) _selected = 0;
  }

  Future<void> _loadResult() async {
    setState(() {
      _loading = true;
      _loadError = null;
    });
    await _hydrateFromApi();
  }

  int get _totalScore =>
      _result?['totalScore'] is num ? (_result!['totalScore'] as num).round() : (widget.homework.score ?? 0);

  int get _correctCount => _items.where((item) => item.correct).length;
  int get _wrongCount => _items.where((item) => !item.correct).length;

  int get _maxScore {
    if (_result?['maxScore'] is num) return (_result!['maxScore'] as num).round();
    final sum = _items.fold<double>(0, (acc, item) => acc + item.maxScore);
    if (sum > 0) return sum.round();
    return widget.homework.total * 5;
  }

  String get _resultStatus => _result?['status']?.toString() ?? '';

  (String label, Color color, IconData icon) get _statusBadge {
    switch (_resultStatus) {
      case 'reviewed':
        return ('批改完成', AppColors.success, Icons.check_circle_rounded);
      case 'needs_review':
        return ('待老师批阅', AppColors.warning, Icons.hourglass_top_rounded);
      default:
        return ('已提交', AppColors.brand, Icons.upload_rounded);
    }
  }

  (int stars, String grade) get _scoreGrade {
    if (_maxScore <= 0) return (0, '—');
    final ratio = _totalScore / _maxScore;
    if (ratio >= 0.9) return (5, '优秀');
    if (ratio >= 0.8) return (4, '良好');
    if (ratio >= 0.6) return (3, '及格');
    if (ratio >= 0.4) return (2, '需努力');
    return (1, '加油');
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return const Material(
        color: AppColors.pageBg,
        child: Center(child: CircularProgressIndicator()),
      );
    }
    if (_useRealData && _items.isEmpty) {
      return Material(
        color: AppColors.pageBg,
        child: Column(
          children: [
            _header(),
            Expanded(
              child: Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.assignment_outlined, size: 48, color: AppColors.textHint),
                    const SizedBox(height: 12),
                    Text(
                      _loadError ?? '暂无批改结果',
                      style: const TextStyle(fontSize: 15, color: AppColors.textMuted),
                    ),
                    const SizedBox(height: 16),
                    FilledButton(onPressed: _loadResult, child: const Text('重新加载')),
                  ],
                ),
              ),
            ),
          ],
        ),
      );
    }
    return Material(
      color: AppColors.pageBg,
      child: Column(
        children: [
          _header(),
          _scoreSummary(),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(AppSpacing.lg, 0, AppSpacing.lg, AppSpacing.md),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  SizedBox(width: 260, child: _itemList()),
                  const SizedBox(width: AppSpacing.md),
                  Expanded(child: _detail()),
                  const SizedBox(width: AppSpacing.md),
                  SizedBox(width: 268, child: _rightPanel()),
                ],
              ),
            ),
          ),
          _bottomBar(),
        ],
      ),
    );
  }

  Widget _header() {
    final badge = _statusBadge;
    return Container(
      height: 60,
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.xl),
      decoration: const BoxDecoration(color: AppColors.chromeBg, border: Border(bottom: BorderSide(color: AppColors.border))),
      child: Row(
        children: [
          InkWell(onTap: () => Navigator.of(context).maybePop(), borderRadius: BorderRadius.circular(8), child: const Padding(padding: EdgeInsets.all(6), child: Icon(Icons.arrow_back_rounded, size: 24, color: AppColors.textTitle))),
          const SizedBox(width: 10),
          const Text('作业结果', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800, color: AppColors.textTitle)),
          const SizedBox(width: 12),
          Container(width: 1, height: 18, color: AppColors.border),
          const SizedBox(width: 12),
          Flexible(child: Text('${widget.homework.subject.name}作业 · ${widget.homework.title}', overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 14, color: AppColors.textMuted))),
          const SizedBox(width: 12),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            decoration: BoxDecoration(color: badge.$2.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(8)),
            child: Row(mainAxisSize: MainAxisSize.min, children: [
              Icon(badge.$3, size: 15, color: badge.$2),
              const SizedBox(width: 5),
              Text(badge.$1, style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: badge.$2)),
            ]),
          ),
          const Spacer(),
          const StatusGroupChip(padding: EdgeInsets.symmetric(horizontal: 14, vertical: 8), items: [
            StatusItem(icon: Icons.tablet_mac_rounded, label: '平板已连接', iconColor: AppColors.brand),
            StatusItem(icon: Icons.cloud_done_outlined, label: '云同步完成', iconColor: AppColors.brandSoft),
          ]),
        ],
      ),
    );
  }

  Widget _scoreSummary() {
    final grade = _scoreGrade;
    return Container(
      margin: const EdgeInsets.all(AppSpacing.lg),
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.xl, vertical: AppSpacing.lg),
      decoration: BoxDecoration(color: AppColors.cardBg, borderRadius: BorderRadius.circular(AppRadius.card), border: Border.all(color: AppColors.border), boxShadow: AppShadows.card),
      child: Row(
        children: [
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('得分', style: TextStyle(fontSize: 13, color: AppColors.textMuted)),
              const SizedBox(height: 4),
              Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
                Text('$_totalScore', style: const TextStyle(fontSize: 40, fontWeight: FontWeight.w800, color: AppColors.brand, height: 1)),
                Padding(
                  padding: const EdgeInsets.only(bottom: 6, left: 4),
                  child: Text('/ $_maxScore 分', style: const TextStyle(fontSize: 16, color: AppColors.textMuted)),
                ),
              ]),
              const SizedBox(height: 6),
              Row(children: [
                for (var i = 0; i < 5; i++)
                  Icon(i < grade.$1 ? Icons.star_rounded : Icons.star_border_rounded, size: 18, color: AppColors.warning),
                const SizedBox(width: 8),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                  decoration: BoxDecoration(color: AppColors.brandSurface, borderRadius: BorderRadius.circular(6)),
                  child: Text(grade.$2, style: const TextStyle(fontSize: 12, color: AppColors.brand, fontWeight: FontWeight.w600)),
                ),
              ]),
            ],
          ),
          _vline(),
          _summaryStat(Icons.check_circle_rounded, AppColors.success, '正确', '$_correctCount', '题', _items.isEmpty ? '' : '占比 ${(100 * _correctCount / _items.length).toStringAsFixed(1)}%'),
          _vline(),
          _summaryStat(Icons.cancel_rounded, AppColors.danger, '错误', '$_wrongCount', '题', _items.isEmpty ? '' : '占比 ${(100 * _wrongCount / _items.length).toStringAsFixed(1)}%'),
          _vline(),
          _summaryStat(Icons.edit_note_rounded, AppColors.warning, '待订正', '$_wrongCount', '题', _wrongCount > 0 ? '需要巩固' : '全部正确'),
          _vline(),
          _summaryStat(Icons.schedule_rounded, AppColors.brand, '满分', '$_maxScore', '分', widget.homework.submittedAt != null ? '已提交' : '批改完成'),
        ],
      ),
    );
  }

  Widget _vline() => Container(width: 1, height: 56, color: AppColors.border, margin: const EdgeInsets.symmetric(horizontal: 22));

  Widget _summaryStat(IconData icon, Color color, String label, String value, String unit, String sub) {
    return Expanded(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(children: [Icon(icon, size: 17, color: color), const SizedBox(width: 6), Text(label, style: const TextStyle(fontSize: 14, color: AppColors.textBody, fontWeight: FontWeight.w500))]),
          const SizedBox(height: 6),
          Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
            Text(value, style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w800, color: AppColors.textTitle, height: 1)),
            Padding(padding: const EdgeInsets.only(bottom: 3, left: 3), child: Text(unit, style: const TextStyle(fontSize: 13, color: AppColors.textMuted))),
          ]),
          const SizedBox(height: 4),
          Text(sub, style: const TextStyle(fontSize: 11.5, color: AppColors.textMuted)),
        ],
      ),
    );
  }

  Widget _itemList() {
    return Container(
      decoration: BoxDecoration(color: AppColors.cardBg, borderRadius: BorderRadius.circular(AppRadius.card), border: Border.all(color: AppColors.border), boxShadow: AppShadows.card),
      child: Column(
        children: [
          const Padding(padding: EdgeInsets.fromLTRB(16, 16, 16, 12), child: Align(alignment: Alignment.centerLeft, child: Text('题目结果', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: AppColors.textTitle)))),
          const Divider(height: 1, color: AppColors.border),
          Expanded(
            child: ListView.builder(
              padding: const EdgeInsets.symmetric(vertical: 8),
              itemCount: _items.length,
              itemBuilder: (context, i) => _itemRow(_items[i], i),
            ),
          ),
          const Divider(height: 1, color: AppColors.border),
          Padding(
            padding: const EdgeInsets.all(12),
            child: Row(mainAxisAlignment: MainAxisAlignment.spaceAround, children: const [
              _Legend(color: AppColors.success, label: '正确'),
              _Legend(color: AppColors.danger, label: '错误'),
              _Legend(color: AppColors.warning, label: '待订正'),
            ]),
          ),
        ],
      ),
    );
  }

  Widget _itemRow(_ResultItem it, int i) {
    final sel = i == _selected;
    return InkWell(
      onTap: () => setState(() => _selected = i),
      child: Container(
        margin: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
        decoration: BoxDecoration(
          color: !it.correct ? AppColors.subjectRedBg.withValues(alpha: sel ? 1 : 0.5) : (sel ? AppColors.brandTint : Colors.transparent),
          borderRadius: BorderRadius.circular(AppRadius.button),
          border: Border.all(color: sel ? (it.correct ? AppColors.brand : AppColors.danger) : Colors.transparent, width: 1.3),
        ),
        child: Row(
          children: [
            Icon(it.correct ? Icons.check_circle_rounded : Icons.cancel_rounded, size: 20, color: it.correct ? AppColors.success : AppColors.danger),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('${it.no}  ${it.type}', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: AppColors.textTitle)),
                  if (it.wrongNote != null) ...[
                    const SizedBox(height: 2),
                    Text(it.wrongNote!, style: const TextStyle(fontSize: 11.5, color: AppColors.danger)),
                  ],
                ],
              ),
            ),
            if (it.maxScore > 0)
              Padding(
                padding: const EdgeInsets.only(right: 6),
                child: Text('${it.score.round()}/${it.maxScore.round()}', style: const TextStyle(fontSize: 11.5, color: AppColors.textMuted)),
              ),
            Text(it.correct ? '正确' : '错误', style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: it.correct ? AppColors.success : AppColors.danger)),
            const SizedBox(width: 4),
            const Icon(Icons.chevron_right_rounded, size: 16, color: AppColors.textHint),
          ],
        ),
      ),
    );
  }

  Widget _detail() {
    if (_items.isEmpty) {
      return Container(
        alignment: Alignment.center,
        decoration: BoxDecoration(color: AppColors.cardBg, borderRadius: BorderRadius.circular(AppRadius.card), border: Border.all(color: AppColors.border), boxShadow: AppShadows.card),
        child: const Text('暂无题目详情', style: TextStyle(color: AppColors.textMuted)),
      );
    }
    final item = _items[_selected];
    final detail = _detailFor(item.no);
    final question = _questionByNo(item.no);
    final answer = detail?['answer']?.toString() ?? '';
    final feedback = detail?['feedback']?.toString() ?? item.wrongNote ?? '';
    final stem = item.stem.isNotEmpty
        ? item.stem
        : (detail?['stem']?.toString() ?? question?.stem ?? '');
    return Container(
      decoration: BoxDecoration(color: AppColors.cardBg, borderRadius: BorderRadius.circular(AppRadius.card), border: Border.all(color: AppColors.border), boxShadow: AppShadows.card),
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(children: [
              Expanded(
                child: Text(
                  '第 ${item.no} 题 · ${item.type}${item.maxScore > 0 ? '（${item.maxScore.round()}分）' : ''}',
                  style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: AppColors.textTitle),
                ),
              ),
              Row(mainAxisSize: MainAxisSize.min, children: [
                Icon(item.correct ? Icons.check_circle_rounded : Icons.cancel_rounded, size: 16, color: item.correct ? AppColors.success : AppColors.danger),
                const SizedBox(width: 4),
                Text(item.correct ? '答对' : '答错', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600, color: item.correct ? AppColors.success : AppColors.danger)),
              ]),
            ]),
            if (stem.isEmpty && question == null && _useRealData)
              const Padding(
                padding: EdgeInsets.only(top: 16),
                child: Text('题目加载中…', style: TextStyle(fontSize: 14, color: AppColors.textMuted)),
              )
            else if (stem.isNotEmpty) ...[
              const SizedBox(height: 16),
              const Text('题目', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600, color: AppColors.textMuted)),
              const SizedBox(height: 8),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(color: AppColors.chromeBg, borderRadius: BorderRadius.circular(AppRadius.button), border: Border.all(color: AppColors.border)),
                child: Text(stem, style: const TextStyle(fontSize: 14, color: AppColors.textBody, height: 1.5)),
              ),
            ],
            if (question != null && question.options.isNotEmpty) ...[
              const SizedBox(height: 12),
              ...question.options.map((opt) {
                final selected = answer.toUpperCase().split(RegExp(r'[,，\s]+')).contains(opt.id.toUpperCase());
                return Container(
                  width: double.infinity,
                  margin: const EdgeInsets.only(bottom: 8),
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                  decoration: BoxDecoration(
                    color: selected ? (item.correct ? AppColors.brandTint : AppColors.subjectRedBg) : AppColors.cardBg,
                    borderRadius: BorderRadius.circular(AppRadius.button),
                    border: Border.all(color: selected ? (item.correct ? AppColors.brand : AppColors.danger) : AppColors.border),
                  ),
                  child: Text('${opt.id}. ${opt.text}', style: const TextStyle(fontSize: 14, color: AppColors.textBody)),
                );
              }),
            ],
            if (answer.isNotEmpty) ...[
              const SizedBox(height: 16),
              const Text('你的作答', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600, color: AppColors.textMuted)),
              const SizedBox(height: 8),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(color: AppColors.chromeBg, borderRadius: BorderRadius.circular(AppRadius.button), border: Border.all(color: AppColors.border)),
                child: Text(answer, style: const TextStyle(fontSize: 14, color: AppColors.textBody)),
              ),
            ],
            if (feedback.isNotEmpty) ...[
              const SizedBox(height: 16),
              _commentBlock('批改反馈', feedback, item.correct ? AppColors.brandTint : AppColors.subjectRedBg),
            ],
          ],
        ),
      ),
    );
  }

  Widget _commentBlock(String title, String body, Color bg) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(AppRadius.button)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600, color: AppColors.textBody)),
          const SizedBox(height: 6),
          Text(body, style: const TextStyle(fontSize: 14, color: AppColors.textBody, height: 1.4)),
        ],
      ),
    );
  }

  Widget _rightPanel() {
    final wrongItems = _items.where((e) => !e.correct).toList();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          padding: const EdgeInsets.all(AppSpacing.lg),
          decoration: BoxDecoration(color: AppColors.cardBg, borderRadius: BorderRadius.circular(AppRadius.card), border: Border.all(color: AppColors.border), boxShadow: AppShadows.card),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('错题摘要', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: AppColors.textTitle)),
              const SizedBox(height: 12),
              if (wrongItems.isEmpty)
                const Text('全部答对，继续保持！', style: TextStyle(fontSize: 13.5, color: AppColors.success))
              else
                ...wrongItems.map((item) => Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: _cause(
                        Icons.cancel_rounded,
                        AppColors.danger,
                        '第 ${item.no} 题 · ${item.type}',
                        item.wrongNote ?? '作答有误',
                      ),
                    )),
            ],
          ),
        ),
        const SizedBox(height: AppSpacing.md),
        Container(
          padding: const EdgeInsets.all(AppSpacing.lg),
          decoration: BoxDecoration(color: AppColors.cardBg, borderRadius: BorderRadius.circular(AppRadius.card), border: Border.all(color: AppColors.border), boxShadow: AppShadows.card),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('本次统计', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: AppColors.textTitle)),
              const SizedBox(height: 12),
              Text('正确 $_correctCount 题 · 错误 $_wrongCount 题', style: const TextStyle(fontSize: 13, color: AppColors.textBody)),
              const SizedBox(height: 8),
              if (_maxScore > 0) ...[
                ClipRRect(
                  borderRadius: BorderRadius.circular(4),
                  child: LinearProgressIndicator(
                    value: _totalScore / _maxScore,
                    minHeight: 7,
                    backgroundColor: AppColors.border,
                    valueColor: const AlwaysStoppedAnimation(AppColors.brand),
                  ),
                ),
                const SizedBox(height: 8),
                Text('得分率 ${(100 * _totalScore / _maxScore).toStringAsFixed(1)}%', style: const TextStyle(fontSize: 12.5, color: AppColors.textMuted)),
              ],
            ],
          ),
        ),
      ],
    );
  }

  Widget _cause(IconData icon, Color color, String title, String desc) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
      decoration: BoxDecoration(color: color.withValues(alpha: 0.08), borderRadius: BorderRadius.circular(AppRadius.button), border: Border.all(color: color.withValues(alpha: 0.3))),
      child: Row(
        children: [
          Icon(icon, size: 20, color: color),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: color)),
                const SizedBox(height: 2),
                Text(desc, style: const TextStyle(fontSize: 12, color: AppColors.textMuted)),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _bottomBar() {
    final fixLabel = _wrongCount > 0 ? '去订正 $_wrongCount 题' : '无需订正';
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.xl, vertical: 14),
      decoration: const BoxDecoration(color: AppColors.cardBg, border: Border(top: BorderSide(color: AppColors.border))),
      child: Row(
        children: [
          Expanded(
            child: OutlinedButton.icon(
              onPressed: () => Navigator.of(context).maybePop(),
              icon: const Icon(Icons.arrow_back_rounded, size: 18),
              style: OutlinedButton.styleFrom(foregroundColor: AppColors.brand, side: const BorderSide(color: AppColors.brand), padding: const EdgeInsets.symmetric(vertical: 14), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadius.button))),
              label: const Text('返回作业列表', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: FilledButton.icon(
              onPressed: _wrongCount > 0 ? () {} : null,
              icon: const Icon(Icons.edit_rounded, size: 18),
              style: FilledButton.styleFrom(backgroundColor: AppColors.brand, padding: const EdgeInsets.symmetric(vertical: 14), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadius.button))),
              label: Text(fixLabel, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
            ),
          ),
        ],
      ),
    );
  }
}

class _Legend extends StatelessWidget {
  final Color color;
  final String label;
  const _Legend({required this.color, required this.label});
  @override
  Widget build(BuildContext context) {
    return Row(mainAxisSize: MainAxisSize.min, children: [
      Icon(Icons.circle, size: 10, color: color),
      const SizedBox(width: 5),
      Text(label, style: const TextStyle(fontSize: 12.5, color: AppColors.textMuted)),
    ]);
  }
}
