import 'package:flutter/material.dart';

import '../../../app/tokens.dart';
import '../../../data/models/answer.dart';
import '../../../data/models/question.dart';
import '../../../core/widgets/tablet_frame.dart';
import '../../_shared/handwriting/handwriting_canvas.dart';
import '../../_shared/handwriting/handwriting_controller.dart';
import '../../_shared/handwriting/stroke.dart';
import '../answer_photo_page.dart';
import '../answer_record_page.dart';

/// 作答区主体：按「当前作答方式 + 题型」渲染对应的作答控件。
class AnswerMethodBody extends StatelessWidget {
  final Question question;
  final QuestionAnswer answer;
  final HandwritingController hwController;
  final VoidCallback onChanged;

  const AnswerMethodBody({
    super.key,
    required this.question,
    required this.answer,
    required this.hwController,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    switch (answer.method) {
      case AnswerMethod.select:
        return _selectBody();
      case AnswerMethod.handwrite:
        return _handwriteBody();
      case AnswerMethod.photo:
        return _photoBody(context);
      case AnswerMethod.audioVideo:
        return _avBody(context);
    }
  }

  // —— 直接选择：选择/多选/判断/填空 ——
  Widget _selectBody() {
    switch (question.type) {
      case QuestionType.choice:
      case QuestionType.multiChoice:
        return _options(multi: question.type == QuestionType.multiChoice);
      case QuestionType.judge:
        return _judge();
      case QuestionType.fill:
        return _fill();
      default:
        return _options();
    }
  }

  Widget _options({bool multi = false}) {
    return Column(
      children: [
        const SizedBox(height: 4),
        for (final opt in question.options) _optionCard(opt, multi),
      ],
    );
  }

  Widget _optionCard(QuestionOption opt, bool multi) {
    final selected = answer.selectedOptions.contains(opt.id);
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.card - 4),
        onTap: () {
          if (multi) {
            selected
                ? answer.selectedOptions.remove(opt.id)
                : answer.selectedOptions.add(opt.id);
          } else {
            answer.selectedOptions
              ..clear()
              ..add(opt.id);
          }
          onChanged();
        },
        child: AnimatedContainer(
          duration: AppMotion.fast,
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
          decoration: BoxDecoration(
            color: selected ? AppColors.brandTint : AppColors.cardBg,
            borderRadius: BorderRadius.circular(AppRadius.card - 4),
            border: Border.all(
              color: selected ? AppColors.brand : AppColors.border,
              width: selected ? 1.6 : 1,
            ),
          ),
          child: Row(
            children: [
              Container(
                width: 30,
                height: 30,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: selected ? AppColors.brand : AppColors.chromeBg,
                  shape: BoxShape.circle,
                  border: Border.all(
                    color: selected ? AppColors.brand : AppColors.borderStrong,
                  ),
                ),
                child: Text(
                  opt.id,
                  style: TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                    color: selected ? Colors.white : AppColors.textMuted,
                  ),
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Text(
                  opt.text,
                  style: const TextStyle(
                    fontSize: 16,
                    color: AppColors.textBody,
                  ),
                ),
              ),
              if (selected)
                const Icon(
                  Icons.check_circle_rounded,
                  size: 22,
                  color: AppColors.brand,
                )
              else
                const Icon(
                  Icons.circle_outlined,
                  size: 22,
                  color: AppColors.borderStrong,
                ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _judge() {
    Widget btn(String id, String label, IconData icon, Color color) {
      final selected = answer.selectedOptions.contains(id);
      return Expanded(
        child: InkWell(
          borderRadius: BorderRadius.circular(AppRadius.card - 4),
          onTap: () {
            answer.selectedOptions
              ..clear()
              ..add(id);
            onChanged();
          },
          child: Container(
            padding: const EdgeInsets.symmetric(vertical: 22),
            decoration: BoxDecoration(
              color: selected ? color.withValues(alpha: 0.1) : AppColors.cardBg,
              borderRadius: BorderRadius.circular(AppRadius.card - 4),
              border: Border.all(
                color: selected ? color : AppColors.border,
                width: selected ? 1.6 : 1,
              ),
            ),
            child: Column(
              children: [
                Icon(
                  icon,
                  size: 34,
                  color: selected ? color : AppColors.textMuted,
                ),
                const SizedBox(height: 8),
                Text(
                  label,
                  style: TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w600,
                    color: selected ? color : AppColors.textBody,
                  ),
                ),
              ],
            ),
          ),
        ),
      );
    }

    return Padding(
      padding: const EdgeInsets.only(top: 8),
      child: Row(
        children: [
          btn('T', '正确', Icons.check_rounded, AppColors.success),
          const SizedBox(width: 16),
          btn('F', '错误', Icons.close_rounded, AppColors.danger),
        ],
      ),
    );
  }

  Widget _fill() {
    final n = question.blanks <= 0 ? 1 : question.blanks;
    while (answer.filledBlanks.length < n) {
      answer.filledBlanks.add('');
    }
    return Padding(
      padding: const EdgeInsets.only(top: 8),
      child: Column(
        children: [
          for (var i = 0; i < n; i++)
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Row(
                children: [
                  if (n > 1)
                    Padding(
                      padding: const EdgeInsets.only(right: 10),
                      child: Text(
                        '空 ${i + 1}',
                        style: const TextStyle(
                          fontSize: 14,
                          color: AppColors.textMuted,
                        ),
                      ),
                    ),
                  Expanded(
                    child: TextField(
                      controller:
                          TextEditingController(text: answer.filledBlanks[i])
                            ..selection = TextSelection.collapsed(
                              offset: answer.filledBlanks[i].length,
                            ),
                      onChanged: (v) {
                        answer.filledBlanks[i] = v;
                        onChanged();
                      },
                      decoration: InputDecoration(
                        hintText: '在此输入答案',
                        filled: true,
                        fillColor: AppColors.chromeBg,
                        contentPadding: const EdgeInsets.symmetric(
                          horizontal: 14,
                          vertical: 14,
                        ),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(AppRadius.button),
                          borderSide: const BorderSide(color: AppColors.border),
                        ),
                        enabledBorder: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(AppRadius.button),
                          borderSide: const BorderSide(color: AppColors.border),
                        ),
                        focusedBorder: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(AppRadius.button),
                          borderSide: const BorderSide(
                            color: AppColors.brand,
                            width: 1.6,
                          ),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
        ],
      ),
    );
  }

  // —— 手写补充 ——
  Widget _handwriteBody() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const SizedBox(height: 4),
        _hwToolbar(),
        const SizedBox(height: 10),
        Container(
          height: 300,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(AppRadius.card - 4),
            border: Border.all(color: AppColors.border),
          ),
          child: HandwritingCanvas(
            controller: hwController,
            background: Colors.white,
            showGrid: true,
            borderRadius: BorderRadius.circular(AppRadius.card - 4),
          ),
        ),
      ],
    );
  }

  Widget _hwToolbar() {
    return AnimatedBuilder(
      animation: hwController,
      builder: (context, _) {
        Widget toolBtn(IconData icon, bool active, VoidCallback onTap) =>
            InkWell(
              onTap: onTap,
              borderRadius: BorderRadius.circular(10),
              child: Container(
                padding: const EdgeInsets.all(9),
                decoration: BoxDecoration(
                  color: active ? AppColors.brandTint : AppColors.chromeBg,
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(
                    color: active ? AppColors.brand : AppColors.border,
                  ),
                ),
                child: Icon(
                  icon,
                  size: 19,
                  color: active ? AppColors.brand : AppColors.textBody,
                ),
              ),
            );
        return Row(
          children: [
            toolBtn(
              Icons.edit_outlined,
              hwController.tool == StrokeTool.pen,
              () => hwController.setTool(StrokeTool.pen),
            ),
            const SizedBox(width: 8),
            toolBtn(
              Icons.brush_outlined,
              hwController.tool == StrokeTool.highlighter,
              () => hwController.setTool(StrokeTool.highlighter),
            ),
            const SizedBox(width: 8),
            toolBtn(
              Icons.cleaning_services_outlined,
              hwController.tool == StrokeTool.eraser,
              () => hwController.setTool(StrokeTool.eraser),
            ),
            const SizedBox(width: 16),
            for (final c in HandwritingController.palette.take(5))
              Padding(
                padding: const EdgeInsets.only(right: 8),
                child: InkWell(
                  onTap: () => hwController.setColor(c),
                  borderRadius: BorderRadius.circular(20),
                  child: Container(
                    width: 24,
                    height: 24,
                    decoration: BoxDecoration(
                      color: c,
                      shape: BoxShape.circle,
                      border: Border.all(
                        color:
                            hwController.color == c &&
                                hwController.tool != StrokeTool.eraser
                            ? AppColors.textTitle
                            : Colors.white,
                        width: 2,
                      ),
                    ),
                  ),
                ),
              ),
            const Spacer(),
            toolBtn(Icons.undo_rounded, false, hwController.undo),
            const SizedBox(width: 8),
            toolBtn(Icons.redo_rounded, false, hwController.redo),
            const SizedBox(width: 8),
            toolBtn(Icons.delete_outline_rounded, false, hwController.clear),
          ],
        );
      },
    );
  }

  // —— 拍照上传 ——
  Widget _photoBody(BuildContext context) {
    return _placeholderBody(
      context: context,
      icon: Icons.add_a_photo_outlined,
      title: '拍照上传作答',
      desc: '拍摄或从相册选择你的手写作答照片',
      actions: const ['拍照', '从相册选择'],
      onOpen: (index) async {
        final submitted = await Navigator.of(context).push<bool>(
          MaterialPageRoute(
            builder: (_) => TabletFrame(
              child: AnswerPhotoPage(
                initialAction: index == 0
                    ? PhotoInitialAction.camera
                    : PhotoInitialAction.gallery,
              ),
            ),
          ),
        );
        if (submitted == true) {
          answer.photoRefs.add('photo-submitted');
          onChanged();
        }
      },
    );
  }

  // —— 录制提交 ——
  Widget _avBody(BuildContext context) {
    return _placeholderBody(
      context: context,
      icon: Icons.mic_none_rounded,
      title: '录制提交',
      desc: '录音或录像完成本题作答',
      actions: const ['开始录音', '开始录像'],
      onOpen: (index) async {
        final submitted = await Navigator.of(context).push<bool>(
          MaterialPageRoute(
            builder: (_) => TabletFrame(
              child: AnswerRecordPage(initialVideoMode: index == 1),
            ),
          ),
        );
        if (submitted == true) {
          answer.photoRefs.add('record-submitted');
          onChanged();
        }
      },
    );
  }

  Widget _placeholderBody({
    required BuildContext context,
    required IconData icon,
    required String title,
    required String desc,
    required List<String> actions,
    required Future<void> Function(int index) onOpen,
  }) {
    return Container(
      margin: const EdgeInsets.only(top: 8),
      padding: const EdgeInsets.symmetric(vertical: 36),
      decoration: BoxDecoration(
        color: AppColors.chromeBg,
        borderRadius: BorderRadius.circular(AppRadius.card - 4),
        border: Border.all(color: AppColors.border, style: BorderStyle.solid),
      ),
      child: Column(
        children: [
          Icon(icon, size: 48, color: AppColors.brandSoft),
          const SizedBox(height: 12),
          Text(
            title,
            style: const TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.w600,
              color: AppColors.textTitle,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            desc,
            style: const TextStyle(fontSize: 13, color: AppColors.textMuted),
          ),
          const SizedBox(height: 18),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              for (var i = 0; i < actions.length; i++) ...[
                if (i == 0)
                  FilledButton(
                    onPressed: () => onOpen(i),
                    style: FilledButton.styleFrom(
                      backgroundColor: AppColors.brand,
                      padding: const EdgeInsets.symmetric(
                        horizontal: 22,
                        vertical: 12,
                      ),
                    ),
                    child: Text(actions[i]),
                  )
                else
                  OutlinedButton(
                    onPressed: () => onOpen(i),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: AppColors.brand,
                      side: const BorderSide(color: AppColors.brand),
                      padding: const EdgeInsets.symmetric(
                        horizontal: 22,
                        vertical: 12,
                      ),
                    ),
                    child: Text(actions[i]),
                  ),
                const SizedBox(width: 12),
              ],
            ],
          ),
        ],
      ),
    );
  }
}
