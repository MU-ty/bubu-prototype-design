import 'package:flutter/material.dart';

import '../../app/tokens.dart';
import '../../core/widgets/motion.dart';
import '../../core/widgets/tablet_frame.dart';
import '../../data/models/homework.dart';
import 'widgets/homework_widgets.dart';
import 'wrong_book_detail_page.dart';

class _SubjectWrong {
  final Subject subject;
  final int count;
  final int fixed;
  final int toReinforce;
  final int? mastery; // null = 暂无
  final List<String> weakPoints;
  const _SubjectWrong(this.subject, this.count, this.fixed, this.toReinforce, this.mastery, this.weakPoints);
}

/// S07/12 错题本学科总览（作业区子页）。
class WrongBookPage extends StatelessWidget {
  final VoidCallback? onBack;
  const WrongBookPage({super.key, this.onBack});

  static const _subjects = [
    _SubjectWrong(Subject.math, 8, 1, 2, 78, ['移项符号', '数轴表示', '质数定义']),
    _SubjectWrong(Subject.english, 2, 0, 1, null, ['细节理解', '关键词定位']),
    _SubjectWrong(Subject.chinese, 1, 0, 0, null, ['句子衔接']),
  ];

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.pageBg,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(AppSpacing.page, AppSpacing.lg, AppSpacing.page, AppSpacing.lg),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            StudentHeaderBar(
              title: '错题本',
              subtitle: '按学科整理已订正错题',
              showGradeChip: false,
              onBack: onBack ?? () => Navigator.of(context).maybePop(),
            ),
            const SizedBox(height: AppSpacing.lg),
            Expanded(
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(child: _subjectGrid(context)),
                  const SizedBox(width: AppSpacing.lg),
                  SizedBox(width: 300, child: _rightColumn()),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _subjectGrid(BuildContext context) {
    return GridView.count(
      crossAxisCount: 2,
      mainAxisSpacing: AppSpacing.lg,
      crossAxisSpacing: AppSpacing.lg,
      childAspectRatio: 1.32,
      children: [
        for (final s in _subjects) _subjectCard(context, s),
        _emptyCard(const Subject(name: '科学', badge: '科', color: AppColors.subjectPurple, bg: AppColors.subjectPurpleBg)),
        _emptyCard(const Subject(name: '道法', badge: '道', color: AppColors.danger, bg: AppColors.subjectRedBg)),
      ],
    );
  }

  Widget _subjectCard(BuildContext context, _SubjectWrong s) {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.lg),
      decoration: BoxDecoration(
        color: AppColors.cardBg,
        borderRadius: BorderRadius.circular(AppRadius.card),
        border: Border.all(color: AppColors.border),
        boxShadow: AppShadows.card,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              SubjectBadge(subject: s.subject, size: 42),
              const SizedBox(width: 12),
              Text('${s.subject.name}错题本', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: AppColors.textTitle)),
            ],
          ),
          const SizedBox(height: 14),
          Row(
            children: [
              _stat('${s.count}', '道错题', AppColors.textTitle),
              _stat('${s.fixed}', '待订正', AppColors.textTitle),
              _stat('${s.toReinforce}', '待巩固', AppColors.textTitle),
              _stat(s.mastery == null ? '—' : '${s.mastery}%', '掌握率', AppColors.brand),
            ],
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              const Text('薄弱点', style: TextStyle(fontSize: 12.5, color: AppColors.textMuted)),
              const SizedBox(width: 8),
              Expanded(
                child: Wrap(
                  spacing: 6,
                  runSpacing: 4,
                  children: [
                    for (final w in s.weakPoints)
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                        decoration: BoxDecoration(color: AppColors.chromeBg, borderRadius: BorderRadius.circular(6), border: Border.all(color: AppColors.border)),
                        child: Text(w, style: const TextStyle(fontSize: 11.5, color: AppColors.textBody)),
                      ),
                  ],
                ),
              ),
            ],
          ),
          const Spacer(),
          _enterBtn(context, s.subject),
        ],
      ),
    );
  }

  Widget _stat(String value, String label, Color color) {
    return Expanded(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(value, style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: color)),
          const SizedBox(height: 2),
          Text(label, style: const TextStyle(fontSize: 11.5, color: AppColors.textMuted)),
        ],
      ),
    );
  }

  Widget _enterBtn(BuildContext context, Subject s) {
    return SizedBox(
      width: double.infinity,
      child: FilledButton(
        onPressed: () => Navigator.of(context).push(
          bubuPageRoute(builder: (_) => TabletFrame(child: WrongBookDetailPage(subject: s))),
        ),
        style: FilledButton.styleFrom(
          backgroundColor: AppColors.brand,
          padding: const EdgeInsets.symmetric(vertical: 12),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadius.button)),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text('进入${s.name}错题本', style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600)),
            const SizedBox(width: 4),
            const Icon(Icons.chevron_right_rounded, size: 18),
          ],
        ),
      ),
    );
  }

  Widget _emptyCard(Subject s) {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.lg),
      decoration: BoxDecoration(
        color: AppColors.cardBg,
        borderRadius: BorderRadius.circular(AppRadius.card),
        border: Border.all(color: AppColors.border),
        boxShadow: AppShadows.card,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              SubjectBadge(subject: s, size: 42),
              const SizedBox(width: 12),
              Text('${s.name}错题本', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: AppColors.textTitle)),
            ],
          ),
          const Spacer(),
          const Center(child: Icon(Icons.assignment_outlined, size: 36, color: AppColors.textHint)),
          const SizedBox(height: 6),
          const Center(child: Text('暂无错题', style: TextStyle(fontSize: 13, color: AppColors.textMuted))),
          const Spacer(),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(vertical: 11),
            alignment: Alignment.center,
            decoration: BoxDecoration(color: AppColors.pageBg, borderRadius: BorderRadius.circular(AppRadius.button), border: Border.all(color: AppColors.border)),
            child: const Text('暂无错题', style: TextStyle(fontSize: 14, color: AppColors.textHint)),
          ),
        ],
      ),
    );
  }

  Widget _rightColumn() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          padding: const EdgeInsets.all(AppSpacing.lg),
          decoration: BoxDecoration(color: AppColors.cardBg, borderRadius: BorderRadius.circular(AppRadius.card), border: Border.all(color: AppColors.border), boxShadow: AppShadows.card),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text('今日提醒', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: AppColors.textTitle)),
              const SizedBox(height: 14),
              _reminder(Icons.adjust_rounded, AppColors.danger, '今日优先处理：', '数学 1 题待订正'),
              const SizedBox(height: 12),
              _reminder(Icons.event_note_outlined, AppColors.brand, '本周新增：', '5 题'),
              const SizedBox(height: 12),
              _reminder(Icons.lightbulb_outline_rounded, AppColors.warning, '建议练习：', '数学「一元一次不等式」'),
            ],
          ),
        ),
        const SizedBox(height: AppSpacing.lg),
        Container(
          padding: const EdgeInsets.all(AppSpacing.lg),
          decoration: BoxDecoration(color: AppColors.cardBg, borderRadius: BorderRadius.circular(AppRadius.card), border: Border.all(color: AppColors.border), boxShadow: AppShadows.card),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('整体掌握率', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: AppColors.textTitle)),
              const SizedBox(height: 12),
              Row(
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: const [
                      Text('78%', style: TextStyle(fontSize: 30, fontWeight: FontWeight.w800, color: AppColors.brand)),
                      SizedBox(height: 2),
                      Text('较上周 +6%', style: TextStyle(fontSize: 12.5, color: AppColors.success)),
                    ],
                  ),
                  const Spacer(),
                  SizedBox(
                    width: 70,
                    height: 70,
                    child: CustomPaint(painter: _RingPainter(0.78)),
                  ),
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _reminder(IconData icon, Color color, String label, String value) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
      decoration: BoxDecoration(color: AppColors.chromeBg, borderRadius: BorderRadius.circular(AppRadius.button), border: Border.all(color: AppColors.border)),
      child: Row(
        children: [
          Container(
            width: 34, height: 34,
            decoration: BoxDecoration(color: color.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(9)),
            child: Icon(icon, size: 18, color: color),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(label, style: const TextStyle(fontSize: 12, color: AppColors.textMuted)),
                const SizedBox(height: 2),
                Text(value, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: AppColors.textTitle)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _RingPainter extends CustomPainter {
  final double value;
  _RingPainter(this.value);
  @override
  void paint(Canvas canvas, Size size) {
    final center = size.center(Offset.zero);
    final radius = size.width / 2 - 5;
    final bg = Paint()..style = PaintingStyle.stroke..strokeWidth = 9..color = AppColors.border;
    final fg = Paint()..style = PaintingStyle.stroke..strokeWidth = 9..strokeCap = StrokeCap.round..color = AppColors.brand;
    canvas.drawCircle(center, radius, bg);
    canvas.drawArc(Rect.fromCircle(center: center, radius: radius), -1.5708, 6.2832 * value, false, fg);
  }

  @override
  bool shouldRepaint(covariant _RingPainter old) => old.value != value;
}
