import 'package:flutter/material.dart';

import '../../app/tokens.dart';
import '../../core/api/api_config.dart';
import '../../data/learning_store.dart';
import '../../data/mock_quiz_data.dart';
import '../../data/models/question.dart';
import '../_shared/answer_top_bar.dart';
import '../_shared/countdown_timer.dart';
import '../_shared/handwriting/handwriting_canvas.dart';
import '../_shared/handwriting/handwriting_controller.dart';
import '../_shared/handwriting/stroke.dart';
import 'classroom_overlay.dart';

/// S06/02 随堂练强制作答页。
///
/// 白板推送后强制进入，提交前不能退出（PopScope 拦截）。
/// 双栏：作答区 + 草稿区；左浮手写工具栏；右侧题号导航。
class ClassroomQuizPage extends StatefulWidget {
  final List<Question> questions;
  final String title;
  final String sessionId;

  const ClassroomQuizPage({
    super.key,
    this.questions = MockQuiz.classroomQuizQuestions,
    this.title = MockQuiz.classroomQuizTitle,
    this.sessionId = 'mock-classroom-practice',
  });

  @override
  State<ClassroomQuizPage> createState() => _ClassroomQuizPageState();
}

class _ClassroomQuizPageState extends State<ClassroomQuizPage> {
  int _index = 0;
  final Map<int, HandwritingController> _answerCtrls = {};
  final HandwritingController _draftCtrl = HandwritingController(
    color: AppColors.textTitle,
  );

  Question get _q => widget.questions[_index];
  HandwritingController get _ansCtrl =>
      _answerCtrls.putIfAbsent(_index, () => HandwritingController());

  @override
  void dispose() {
    for (final c in _answerCtrls.values) {
      c.dispose();
    }
    _draftCtrl.dispose();
    super.dispose();
  }

  void _submit() {
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('提交答案'),
        content: const Text('确认提交本次随堂练？提交后等待老师讲评。'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('再想想'),
          ),
          FilledButton(
            onPressed: () async {
              Navigator.pop(ctx);
              if (ApiConfig.useApi) {
                final answers = <String, dynamic>{
                  'questionCount': widget.questions.length,
                  'sessionId': widget.sessionId,
                };
                final ok = await LearningStore.instance.submitPractice(
                  widget.sessionId,
                  answers,
                );
                if (!mounted) return;
                if (!ok) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(content: Text('随堂练提交失败')),
                  );
                  return;
                }
              }
              if (!mounted) return;
              // 提交后：作答入口缩小为光点 → 学生端悬浮球
              ClassroomOverlay.showDot(
                context,
                questions: widget.questions,
                title: widget.title,
              );
              Navigator.of(context).maybePop();
            },
            child: const Text('确认提交'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      child: Material(
        color: AppColors.pageBg,
        child: Column(
          children: [
            AnswerTopBar(
              title: '随堂练习',
              subtitle: '${widget.title} · ${widget.sessionId}',
              backEnabled: false,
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
                    Expanded(flex: 3, child: _answerArea()),
                    const SizedBox(width: AppSpacing.md),
                    Expanded(flex: 2, child: _draftArea()),
                    const SizedBox(width: AppSpacing.sm),
                    _questionNav(),
                  ],
                ),
              ),
            ),
            _bottomBar(),
          ],
        ),
      ),
    );
  }

  Widget _answerArea() {
    return Container(
      decoration: BoxDecoration(
        color: AppColors.cardBg,
        borderRadius: BorderRadius.circular(AppRadius.card),
        border: Border.all(color: AppColors.border),
        boxShadow: AppShadows.card,
      ),
      child: Column(
        children: [
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 10),
            child: Text(
              '作答区',
              style: TextStyle(
                fontSize: 14,
                fontWeight: FontWeight.w700,
                color: AppColors.brand,
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Container(
              width: double.infinity,
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: AppColors.brandTint,
                borderRadius: BorderRadius.circular(AppRadius.button),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '第 ${_index + 1} / ${widget.questions.length} 题  ·  ${_q.score}分',
                    style: const TextStyle(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w700,
                      color: AppColors.brand,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    _q.stem,
                    style: const TextStyle(
                      fontSize: 15,
                      color: AppColors.textBody,
                      height: 1.5,
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 10),
          Expanded(
            child: Stack(
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                  child: HandwritingCanvas(
                    controller: _ansCtrl,
                    background: Colors.white,
                    borderRadius: BorderRadius.circular(AppRadius.button),
                  ),
                ),
                Positioned(left: 22, top: 8, child: _floatingToolbar(_ansCtrl)),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _draftArea() {
    return Container(
      decoration: BoxDecoration(
        color: AppColors.cardBg,
        borderRadius: BorderRadius.circular(AppRadius.card),
        border: Border.all(color: AppColors.border),
        boxShadow: AppShadows.card,
      ),
      child: Column(
        children: [
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 10),
            child: Text(
              '草稿区',
              style: TextStyle(
                fontSize: 14,
                fontWeight: FontWeight.w700,
                color: AppColors.textMuted,
              ),
            ),
          ),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
              child: HandwritingCanvas(
                controller: _draftCtrl,
                background: const Color(0xFFFCFCFE),
                showGrid: true,
                borderRadius: BorderRadius.circular(AppRadius.button),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _floatingToolbar(HandwritingController c) {
    return AnimatedBuilder(
      animation: c,
      builder: (context, _) {
        Widget btn(IconData icon, bool active, VoidCallback onTap) => InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(10),
          child: Container(
            margin: const EdgeInsets.symmetric(vertical: 3),
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: active ? AppColors.brandTint : Colors.transparent,
              borderRadius: BorderRadius.circular(10),
            ),
            child: Icon(
              icon,
              size: 20,
              color: active ? AppColors.brand : AppColors.textBody,
            ),
          ),
        );
        return Container(
          padding: const EdgeInsets.symmetric(vertical: 6, horizontal: 4),
          decoration: BoxDecoration(
            color: AppColors.cardBg,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: AppColors.border),
            boxShadow: AppShadows.float,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              btn(
                Icons.edit_outlined,
                c.tool == StrokeTool.pen,
                () => c.setTool(StrokeTool.pen),
              ),
              btn(
                Icons.brush_outlined,
                c.tool == StrokeTool.highlighter,
                () => c.setTool(StrokeTool.highlighter),
              ),
              btn(
                Icons.cleaning_services_outlined,
                c.tool == StrokeTool.eraser,
                () => c.setTool(StrokeTool.eraser),
              ),
              btn(Icons.crop_free_rounded, false, () {}),
              Container(
                height: 1,
                width: 22,
                color: AppColors.border,
                margin: const EdgeInsets.symmetric(vertical: 4),
              ),
              btn(Icons.undo_rounded, false, c.undo),
              btn(Icons.redo_rounded, false, c.redo),
              btn(Icons.more_horiz_rounded, false, () {}),
            ],
          ),
        );
      },
    );
  }

  Widget _questionNav() {
    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        _navArrow(
          Icons.keyboard_arrow_up_rounded,
          _index > 0,
          () => setState(() => _index--),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(vertical: 8),
          child: Column(
            children: [
              Text(
                '${_index + 1}',
                style: const TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w800,
                  color: AppColors.brand,
                ),
              ),
              Container(
                width: 16,
                height: 1,
                color: AppColors.borderStrong,
                margin: const EdgeInsets.symmetric(vertical: 2),
              ),
              Text(
                '${widget.questions.length}',
                style: const TextStyle(
                  fontSize: 14,
                  color: AppColors.textMuted,
                ),
              ),
            ],
          ),
        ),
        _navArrow(
          Icons.keyboard_arrow_down_rounded,
          _index < widget.questions.length - 1,
          () => setState(() => _index++),
        ),
      ],
    );
  }

  Widget _navArrow(IconData icon, bool enabled, VoidCallback onTap) {
    return InkWell(
      onTap: enabled ? onTap : null,
      borderRadius: BorderRadius.circular(20),
      child: Container(
        width: 36,
        height: 36,
        decoration: BoxDecoration(
          color: AppColors.cardBg,
          shape: BoxShape.circle,
          border: Border.all(color: AppColors.border),
          boxShadow: AppShadows.control,
        ),
        child: Icon(
          icon,
          size: 22,
          color: enabled ? AppColors.textBody : AppColors.textHint,
        ),
      ),
    );
  }

  Widget _bottomBar() {
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: AppSpacing.xl,
        vertical: 10,
      ),
      decoration: const BoxDecoration(
        color: AppColors.cardBg,
        border: Border(top: BorderSide(color: AppColors.border)),
      ),
      child: Row(
        children: [
          const Spacer(),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
            decoration: BoxDecoration(
              color: AppColors.chromeBg,
              borderRadius: BorderRadius.circular(AppRadius.chip),
              border: Border.all(color: AppColors.border),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: const [
                Icon(
                  Icons.pan_tool_outlined,
                  size: 15,
                  color: AppColors.textMuted,
                ),
                SizedBox(width: 6),
                Text(
                  '82% · 可拖动画布',
                  style: TextStyle(fontSize: 13, color: AppColors.textMuted),
                ),
                SizedBox(width: 4),
                Icon(
                  Icons.keyboard_arrow_down_rounded,
                  size: 16,
                  color: AppColors.textMuted,
                ),
              ],
            ),
          ),
          const Spacer(),
          Row(
            mainAxisSize: MainAxisSize.min,
            children: const [
              Icon(
                Icons.cloud_done_outlined,
                size: 15,
                color: AppColors.success,
              ),
              SizedBox(width: 6),
              Text(
                '云端已暂存 09:57',
                style: TextStyle(fontSize: 13, color: AppColors.textMuted),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
