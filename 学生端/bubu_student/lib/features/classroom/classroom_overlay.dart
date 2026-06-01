import 'package:flutter/material.dart';

import '../../app/tokens.dart';
import '../../core/widgets/tablet_frame.dart';
import '../../data/learning_store.dart';
import '../../data/models/question.dart';
import '../../data/models/wrong_item.dart';
import 'lecture_page.dart';

/// 随堂练提交后的「光点 + 学生端悬浮球」浮层（对齐 xlsx「平板·提交后入口」）。
///
/// 提交后作答入口缩小为光点；点击展开悬浮球，可回作答页或查看讲解页。
class ClassroomOverlay {
  static OverlayEntry? _entry;

  static void showDot(BuildContext context, {required List<Question> questions, required String title}) {
    remove();
    final overlay = Overlay.of(context, rootOverlay: true);
    _entry = OverlayEntry(
      builder: (_) => _ClassroomDot(questions: questions, title: title),
    );
    overlay.insert(_entry!);
  }

  static void remove() {
    _entry?.remove();
    _entry = null;
  }
}

class _ClassroomDot extends StatefulWidget {
  final List<Question> questions;
  final String title;
  const _ClassroomDot({required this.questions, required this.title});

  @override
  State<_ClassroomDot> createState() => _ClassroomDotState();
}

class _ClassroomDotState extends State<_ClassroomDot> {
  Offset _pos = const Offset(900, 560);
  bool _expanded = false;

  @override
  Widget build(BuildContext context) {
    return Positioned(
      left: _pos.dx,
      top: _pos.dy,
      child: Material(
        color: Colors.transparent,
        child: GestureDetector(
          onPanUpdate: (d) => setState(() => _pos += d.delta),
          child: _expanded ? _menu() : _dot(),
        ),
      ),
    );
  }

  Widget _dot() {
    return GestureDetector(
      onTap: () => setState(() => _expanded = true),
      child: Container(
        width: 54,
        height: 54,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          gradient: const LinearGradient(colors: [AppColors.brand, AppColors.brandSoft]),
          boxShadow: [BoxShadow(color: AppColors.brand.withValues(alpha: 0.45), blurRadius: 16, spreadRadius: 2)],
        ),
        child: const Icon(Icons.edit_note_rounded, color: Colors.white, size: 28),
      ),
    );
  }

  Widget _menu() {
    return Container(
      width: 184,
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: AppColors.cardBg,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.border),
        boxShadow: AppShadows.float,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Container(width: 30, height: 30, decoration: const BoxDecoration(color: AppColors.brandTint, shape: BoxShape.circle), child: const Icon(Icons.check_rounded, size: 18, color: AppColors.brand)),
              const SizedBox(width: 8),
              const Expanded(child: Text('已提交', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: AppColors.textTitle))),
              InkWell(onTap: () => setState(() => _expanded = false), child: const Icon(Icons.close_rounded, size: 18, color: AppColors.textMuted)),
            ],
          ),
          const SizedBox(height: 10),
          _item(Icons.menu_book_rounded, '查看讲解', AppColors.brand, () {
            setState(() => _expanded = false);
            Navigator.of(context).push(
              MaterialPageRoute(builder: (_) => TabletFrame(child: LecturePage(questions: widget.questions, title: widget.title))),
            );
          }),
          const SizedBox(height: 8),
          _item(Icons.edit_outlined, '回到作答页', AppColors.textBody, () {
            setState(() => _expanded = false);
            ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('已提交，等待老师讲评'), duration: Duration(seconds: 1)));
          }),
        ],
      ),
    );
  }

  Widget _item(IconData icon, String label, Color color, VoidCallback onTap) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(10),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
        decoration: BoxDecoration(color: AppColors.chromeBg, borderRadius: BorderRadius.circular(10), border: Border.all(color: AppColors.border)),
        child: Row(children: [
          Icon(icon, size: 18, color: color),
          const SizedBox(width: 10),
          Text(label, style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: color)),
        ]),
      ),
    );
  }
}

/// 把随堂练错题加入错题本（讲解结束触发）。
void addClassroomWrongToBook(List<Question> questions, String sourceTitle) {
  final store = LearningStore.instance;
  // MVP：把含标准答案的客观题作为「易错题」收录（mock 判错）。
  for (final q in questions) {
    if (q.type == QuestionType.choice && q.correctOptions.isNotEmpty) {
      store.addWrong(WrongItem(
        id: 'cw-${q.id}',
        question: q,
        source: WrongSource.classroom,
        sourceTitle: sourceTitle,
        addedAt: DateTime.now(),
        myAnswerText: '作答有误',
        errorTags: const ['乘除负数未变号'],
      ));
    }
  }
}
