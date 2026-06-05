import 'package:flutter/material.dart';

import '../../app/tokens.dart';
import '../../core/api/api_config.dart';
import '../../core/widgets/motion.dart';
import '../../core/widgets/tablet_frame.dart';
import '../../data/learning_store.dart';
import '../../data/models/answer.dart';
import '../../data/models/homework.dart';
import '../../data/models/question.dart';
import '../_shared/answer_top_bar.dart';
import '../_shared/countdown_timer.dart';
import '../_shared/handwriting/handwriting_controller.dart';
import 'result_page.dart';
import 'widgets/answer_method_body.dart';

/// S07/05·06 作业作答页：题目列表 + 作答区(多题型 + 作答方式切换) + 提交检查。
class AnswerPage extends StatefulWidget {
  final Homework homework;
  final bool forceMode; // 随堂练强制态（S6 复用）
  final String title;

  const AnswerPage({
    super.key,
    required this.homework,
    this.forceMode = false,
    this.title = '',
  });

  @override
  State<AnswerPage> createState() => _AnswerPageState();
}

class _AnswerPageState extends State<AnswerPage> {
  int _index = 0;
  bool _listCollapsed = false;

  /// 每题一个手写控制器（保留笔迹）。
  final Map<String, HandwritingController> _hwControllers = {};

  LearningStore get _store => LearningStore.instance;
  String get _scope => widget.homework.id;
  List<Question> get _questions => widget.homework.questions;
  Question get _q => _questions[_index];

  HandwritingController _hw(Question q) =>
      _hwControllers.putIfAbsent(q.id, () => HandwritingController());

  @override
  void dispose() {
    for (final c in _hwControllers.values) {
      c.dispose();
    }
    super.dispose();
  }

  QuestionAnswer _answer(Question q) => _store.answerFor(_scope, q);

  void _refreshStatus(Question q) {
    final a = _answer(q);
    a.status = a.hasContent ? AnswerStatus.answered : AnswerStatus.doing;
    _store.commit();
    setState(() {});
  }

  void _submit() {
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('提交作业'),
        content: Text('确认提交「${widget.homework.title}」？提交后等待老师批改。'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('再检查一下')),
          FilledButton(
            onPressed: () async {
              Navigator.pop(ctx);
              if (ApiConfig.useApi) {
                final updated = await _store.submitHomework(widget.homework.id);
                if (!mounted) return;
                if (updated == null) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text(_store.homeworkLoadError ?? '提交失败'),
                      duration: const Duration(seconds: 2),
                    ),
                  );
                  return;
                }
                if (!mounted) return;
                Navigator.of(context).pushReplacement(
                  bubuPageRoute(
                    builder: (_) => TabletFrame(
                      child: ResultPage(homework: updated),
                    ),
                  ),
                );
                return;
              }
              if (!mounted) return;
              Navigator.of(context).maybePop();
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('已提交，等待老师批改'), duration: Duration(seconds: 1)),
              );
            },
            child: const Text('确认提交'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final hw = widget.homework;
    final title = widget.title.isNotEmpty
        ? widget.title
        : '${hw.subject.name}${hw.recordOriented ? '朗读' : '作业'}';

    Widget body = Column(
      children: [
        AnswerTopBar(
          title: title,
          subtitle: hw.title,
          backEnabled: !widget.forceMode,
          onBack: widget.forceMode ? null : () => Navigator.of(context).maybePop(),
          center: CountdownTimer(
            duration: const Duration(minutes: 6, seconds: 24),
            onElapsed: _submit,
          ),
          onSubmit: _submit,
        ),
        Expanded(
          child: Padding(
            padding: const EdgeInsets.all(AppSpacing.lg),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (!_listCollapsed) ...[
                  SizedBox(width: 232, child: _questionListPanel()),
                  const SizedBox(width: AppSpacing.lg),
                ],
                Expanded(child: _answerArea()),
                const SizedBox(width: AppSpacing.lg),
                SizedBox(width: 240, child: _submitCheckPanel()),
              ],
            ),
          ),
        ),
        _bottomBar(),
      ],
    );

    body = Material(color: AppColors.pageBg, child: body);
    if (widget.forceMode) {
      return PopScope(canPop: false, child: body);
    }
    return body;
  }

  // ============ 题目列表 ============
  Widget _questionListPanel() {
    final done = _store.answeredCount(_scope, _questions);
    return Container(
      decoration: BoxDecoration(
        color: AppColors.cardBg,
        borderRadius: BorderRadius.circular(AppRadius.card),
        border: Border.all(color: AppColors.border),
        boxShadow: AppShadows.card,
      ),
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 12),
            child: Row(
              children: [
                const Text('题目列表', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: AppColors.textTitle)),
                const Spacer(),
                Text('$done / ${_questions.length} 已完成', style: const TextStyle(fontSize: 12.5, color: AppColors.brand, fontWeight: FontWeight.w600)),
              ],
            ),
          ),
          const Divider(height: 1, color: AppColors.border),
          Expanded(
            child: ListView.builder(
              padding: const EdgeInsets.symmetric(vertical: 8),
              itemCount: _questions.length,
              itemBuilder: (context, i) => _questionListItem(i),
            ),
          ),
          const Divider(height: 1, color: AppColors.border),
          InkWell(
            onTap: () => setState(() => _listCollapsed = true),
            child: const Padding(
              padding: EdgeInsets.symmetric(vertical: 13),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(Icons.keyboard_arrow_up_rounded, size: 18, color: AppColors.textMuted),
                  SizedBox(width: 4),
                  Text('收起列表', style: TextStyle(fontSize: 13.5, color: AppColors.textMuted)),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _questionListItem(int i) {
    final q = _questions[i];
    final a = _answer(q);
    final selected = i == _index;
    final status = a.hasContent ? AnswerStatus.answered : (selected ? AnswerStatus.doing : AnswerStatus.untouched);
    return InkWell(
      onTap: () => setState(() => _index = i),
      child: Container(
        margin: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        decoration: BoxDecoration(
          color: selected ? AppColors.brandTint : Colors.transparent,
          borderRadius: BorderRadius.circular(AppRadius.button),
          border: Border.all(color: selected ? AppColors.brand : Colors.transparent, width: 1.4),
        ),
        child: Row(
          children: [
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('${i + 1}  题目 ${i + 1}', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: selected ? AppColors.brand : AppColors.textTitle)),
                const SizedBox(height: 3),
                Text('${q.type.label}（${q.score}分）', style: const TextStyle(fontSize: 12, color: AppColors.textMuted)),
              ],
            ),
            const Spacer(),
            _statusDot(status),
          ],
        ),
      ),
    );
  }

  Widget _statusDot(AnswerStatus status) {
    if (status == AnswerStatus.answered) {
      return const Icon(Icons.check_circle_rounded, size: 20, color: AppColors.success);
    }
    if (status == AnswerStatus.doing) {
      return Container(width: 16, height: 16, decoration: const BoxDecoration(color: AppColors.brand, shape: BoxShape.circle));
    }
    return Container(
      width: 16,
      height: 16,
      decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: AppColors.borderStrong, width: 1.6)),
    );
  }

  // ============ 作答区 ============
  Widget _answerArea() {
    final q = _q;
    final a = _answer(q);
    return Container(
      decoration: BoxDecoration(
        color: AppColors.cardBg,
        borderRadius: BorderRadius.circular(AppRadius.card),
        border: Border.all(color: AppColors.border),
        boxShadow: AppShadows.card,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (_listCollapsed)
            Align(
              alignment: Alignment.centerLeft,
              child: TextButton.icon(
                onPressed: () => setState(() => _listCollapsed = false),
                icon: const Icon(Icons.keyboard_arrow_down_rounded, size: 18),
                label: const Text('展开题目列表'),
              ),
            ),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 18, 20, 8),
            child: Row(
              children: [
                Text('第 ${_index + 1} 题 · ${q.type.label}', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: AppColors.textTitle)),
                const SizedBox(width: 8),
                Text('（${q.score}分）', style: const TextStyle(fontSize: 14, color: AppColors.textMuted)),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20),
            child: Text(q.stem, style: const TextStyle(fontSize: 16, color: AppColors.textBody, height: 1.5)),
          ),
          const SizedBox(height: 16),
          Expanded(
            child: SingleChildScrollView(
              padding: const EdgeInsets.symmetric(horizontal: 20),
              child: AnswerMethodBody(
                question: q,
                answer: a,
                hwController: _hw(q),
                onChanged: () => _refreshStatus(q),
              ),
            ),
          ),
          _methodSwitcher(q, a),
        ],
      ),
    );
  }

  Widget _methodSwitcher(Question q, QuestionAnswer a) {
    final methods = q.type.methods;
    if (methods.length <= 1) return const SizedBox(height: 16);
    return Container(
      padding: const EdgeInsets.fromLTRB(20, 12, 20, 16),
      decoration: const BoxDecoration(
        border: Border(top: BorderSide(color: AppColors.border)),
      ),
      child: Row(
        children: [
          const Text('本题作答方式', style: TextStyle(fontSize: 13.5, color: AppColors.textMuted)),
          const SizedBox(width: 16),
          Expanded(
            child: Wrap(
              spacing: 12,
              runSpacing: 8,
              children: methods.map((m) {
                final selected = a.method == m;
                return InkWell(
                  onTap: () => setState(() => a.method = m),
                  borderRadius: BorderRadius.circular(AppRadius.button),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 9),
                    decoration: BoxDecoration(
                      color: selected ? AppColors.brandTint : AppColors.chromeBg,
                      borderRadius: BorderRadius.circular(AppRadius.button),
                      border: Border.all(color: selected ? AppColors.brand : AppColors.border, width: selected ? 1.4 : 1),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(m.icon, size: 16, color: selected ? AppColors.brand : AppColors.textMuted),
                        const SizedBox(width: 6),
                        Text(m.label, style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600, color: selected ? AppColors.brand : AppColors.textBody)),
                      ],
                    ),
                  ),
                );
              }).toList(),
            ),
          ),
        ],
      ),
    );
  }

  // ============ 提交检查 ============
  Widget _submitCheckPanel() {
    int objectiveDone = 0, objectiveTotal = 0, handwritePending = 0, photoPending = 0, avPending = 0;
    for (final q in _questions) {
      final a = _answer(q);
      if (q.type.isObjective) {
        objectiveTotal++;
        if (a.hasContent) objectiveDone++;
      } else if (q.type == QuestionType.handwrite || q.type == QuestionType.apply) {
        if (!a.hasContent) handwritePending++;
      } else if (q.type == QuestionType.photo) {
        if (!a.hasContent) photoPending++;
      } else if (q.type == QuestionType.audioVideo) {
        if (!a.hasContent) avPending++;
      }
    }
    return Container(
      padding: const EdgeInsets.all(AppSpacing.lg),
      decoration: BoxDecoration(
        color: AppColors.cardBg,
        borderRadius: BorderRadius.circular(AppRadius.card),
        border: Border.all(color: AppColors.border),
        boxShadow: AppShadows.card,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Text('提交检查', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: AppColors.textTitle)),
          const SizedBox(height: AppSpacing.md),
          _checkRow(Icons.check_circle_outline, AppColors.success, '客观题已完成', '$objectiveDone / $objectiveTotal'),
          _checkRow(Icons.schedule_rounded, AppColors.warning, '手写题待提交', '$handwritePending'),
          _checkRow(Icons.photo_camera_outlined, AppColors.danger, '照片待上传', '$photoPending'),
          _checkRow(Icons.videocam_outlined, AppColors.textMuted, '音视频待提交', '$avPending'),
        ],
      ),
    );
  }

  Widget _checkRow(IconData icon, Color color, String label, String value) {
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
      decoration: BoxDecoration(
        color: AppColors.chromeBg,
        borderRadius: BorderRadius.circular(AppRadius.button),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        children: [
          Icon(icon, size: 19, color: color),
          const SizedBox(width: 10),
          Expanded(child: Text(label, style: const TextStyle(fontSize: 13.5, color: AppColors.textBody))),
          Text(value, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: AppColors.textTitle)),
          const SizedBox(width: 4),
          const Icon(Icons.chevron_right_rounded, size: 16, color: AppColors.textHint),
        ],
      ),
    );
  }

  // ============ 底部栏 ============
  Widget _bottomBar() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.xl, vertical: 14),
      decoration: const BoxDecoration(
        color: AppColors.cardBg,
        border: Border(top: BorderSide(color: AppColors.border)),
      ),
      child: Row(
        children: [
          _navBtn('上一题', Icons.arrow_back_rounded, _index > 0, () => setState(() => _index--)),
          const SizedBox(width: 12),
          _navBtn('下一题', Icons.arrow_forward_rounded, _index < _questions.length - 1, () => setState(() => _index++), trailingIcon: true),
          const Spacer(),
          OutlinedButton.icon(
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('草稿已保存'), duration: Duration(seconds: 1)));
            },
            icon: const Icon(Icons.save_outlined, size: 18),
            style: OutlinedButton.styleFrom(
              foregroundColor: AppColors.textBody,
              side: const BorderSide(color: AppColors.borderStrong),
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 13),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadius.button)),
            ),
            label: const Text('保存草稿', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
          ),
          const SizedBox(width: 12),
          FilledButton.icon(
            onPressed: _submit,
            style: FilledButton.styleFrom(
              backgroundColor: AppColors.brand,
              padding: const EdgeInsets.symmetric(horizontal: 28, vertical: 13),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadius.button)),
            ),
            icon: const Icon(Icons.send_rounded, size: 18),
            label: const Text('提交作业', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
          ),
        ],
      ),
    );
  }

  Widget _navBtn(String label, IconData icon, bool enabled, VoidCallback onTap, {bool trailingIcon = false}) {
    return OutlinedButton(
      onPressed: enabled ? onTap : null,
      style: OutlinedButton.styleFrom(
        foregroundColor: AppColors.textBody,
        side: const BorderSide(color: AppColors.borderStrong),
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 13),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadius.button)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (!trailingIcon) Icon(icon, size: 17),
          if (!trailingIcon) const SizedBox(width: 6),
          Text(label, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
          if (trailingIcon) const SizedBox(width: 6),
          if (trailingIcon) Icon(icon, size: 17),
        ],
      ),
    );
  }
}
