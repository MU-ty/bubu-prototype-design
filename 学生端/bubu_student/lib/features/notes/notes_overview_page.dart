import 'package:flutter/material.dart';

import '../../app/tokens.dart';
import '../../core/widgets/status_chip.dart';
import 'notes_data.dart';

/// S04 课堂笔记 · 课后学科总览。
///
/// 1:1 复刻 `S04_课堂笔记_课后学科总览.png`：
///   - 顶栏：返回 + 「课堂笔记」+ 副标题「按学科整理 · 自动关联每节课」+ 状态胶囊 + 课表
///   - 左侧「我的学科笔记」：数学/语文 + 英语/科学 两行 2 列 + 道德与法治整宽卡
///   - 右侧「最近课堂笔记」：手写缩略图 + 学科标签 + 标题 + 共N页 + 打开；底部「全部笔记」
class NotesOverviewPage extends StatelessWidget {
  final VoidCallback? onBack;
  final void Function(SubjectNotes subject)? onOpenSubject;
  final void Function(LessonNote note)? onOpenNote;

  const NotesOverviewPage({
    super.key,
    this.onBack,
    this.onOpenSubject,
    this.onOpenNote,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.pageBg,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(
          AppSpacing.page,
          AppSpacing.lg,
          AppSpacing.page,
          AppSpacing.lg,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            _header(context),
            const SizedBox(height: AppSpacing.lg),
            Expanded(
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(child: _leftPanel()),
                  const SizedBox(width: AppSpacing.lg),
                  SizedBox(width: 320, child: _rightPanel()),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  // ── 顶栏 ──────────────────────────────────────────────
  Widget _header(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        InkWell(
          onTap: onBack ?? () => Navigator.of(context).maybePop(),
          borderRadius: BorderRadius.circular(AppRadius.button),
          child: const Padding(
            padding: EdgeInsets.all(6),
            child: Icon(
              Icons.arrow_back_rounded,
              size: 26,
              color: AppColors.textTitle,
            ),
          ),
        ),
        const SizedBox(width: AppSpacing.md),
        const Text(
          '课堂笔记',
          style: TextStyle(
            fontSize: 26,
            fontWeight: FontWeight.w800,
            color: AppColors.textTitle,
            height: 1.1,
          ),
        ),
        const SizedBox(width: 12),
        const Text(
          '按学科整理 · 自动关联每节课',
          style: TextStyle(fontSize: 14, color: AppColors.textMuted),
        ),
        const Spacer(),
        const StatusGroupChip(
          padding: EdgeInsets.symmetric(horizontal: 14, vertical: 9),
          items: [
            StatusItem(
              icon: Icons.tablet_mac_rounded,
              label: '平板已连接',
              iconColor: AppColors.brand,
            ),
            StatusItem(
              icon: Icons.cloud_done_outlined,
              label: '云同步完成',
              iconColor: AppColors.brandSoft,
            ),
          ],
        ),
        const SizedBox(width: AppSpacing.md),
        _timetableButton(),
      ],
    );
  }

  Widget _timetableButton() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 11),
      decoration: BoxDecoration(
        color: AppColors.cardBg,
        borderRadius: BorderRadius.circular(AppRadius.button + 2),
        border: Border.all(color: AppColors.brand, width: 1.4),
      ),
      child: const Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.calendar_today_rounded, size: 18, color: AppColors.brand),
          SizedBox(width: 6),
          Text(
            '课表',
            style: TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w600,
              color: AppColors.brand,
            ),
          ),
        ],
      ),
    );
  }

  // ── 左：我的学科笔记 ──────────────────────────────────
  Widget _leftPanel() {
    final subjects = NotesRepository.subjects;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _sectionTitle('我的学科笔记', Icons.menu_book_rounded),
        const SizedBox(height: 14),
        Expanded(
          child: SingleChildScrollView(
            child: Column(
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(child: _subjectCard(subjects[0])),
                    const SizedBox(width: AppSpacing.lg),
                    Expanded(child: _subjectCard(subjects[1])),
                  ],
                ),
                const SizedBox(height: AppSpacing.lg),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(child: _subjectCard(subjects[2])),
                    const SizedBox(width: AppSpacing.lg),
                    Expanded(child: _subjectCard(subjects[3])),
                  ],
                ),
                const SizedBox(height: AppSpacing.lg),
                _subjectCard(subjects[4], wide: true),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _sectionTitle(String text, IconData icon) {
    return Row(
      children: [
        Container(
          width: 24,
          height: 24,
          decoration: BoxDecoration(
            color: AppColors.brandSurface,
            borderRadius: BorderRadius.circular(7),
          ),
          child: const Icon(
            Icons.menu_book_rounded,
            size: 15,
            color: AppColors.brand,
          ),
        ),
        const SizedBox(width: 8),
        Text(
          text,
          style: const TextStyle(
            fontSize: 17,
            fontWeight: FontWeight.w700,
            color: AppColors.textTitle,
          ),
        ),
      ],
    );
  }

  Widget _subjectCard(SubjectNotes s, {bool wide = false}) {
    final subject = s.subject;
    final header = Row(
      children: [
        Container(
          width: 52,
          height: 52,
          decoration: BoxDecoration(color: subject.color, shape: BoxShape.circle),
          child: Icon(subject.icon, size: 27, color: Colors.white),
        ),
        const SizedBox(width: 14),
        Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.baseline,
              textBaseline: TextBaseline.alphabetic,
              children: [
                Text(
                  subject.name,
                  style: const TextStyle(
                    fontSize: 19,
                    fontWeight: FontWeight.w800,
                    color: AppColors.textTitle,
                  ),
                ),
                const SizedBox(width: 8),
                Text(
                  '${s.lessonCount} 节课',
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                    color: subject.color,
                  ),
                ),
              ],
            ),
          ],
        ),
      ],
    );

    return InkWell(
      onTap: () => onOpenSubject?.call(s),
      borderRadius: BorderRadius.circular(AppRadius.card),
      child: Container(
        padding: const EdgeInsets.all(AppSpacing.lg),
        decoration: BoxDecoration(
          color: subject.bg,
          borderRadius: BorderRadius.circular(AppRadius.card),
          border: Border.all(color: subject.color.withValues(alpha: 0.18)),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            header,
            const SizedBox(height: 12),
            Text(
              '最近：${s.recentTitle}',
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                fontSize: 13.5,
                color: AppColors.textBody,
                height: 1.2,
              ),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                const Icon(
                  Icons.schedule_rounded,
                  size: 14,
                  color: AppColors.textHint,
                ),
                const SizedBox(width: 4),
                Text(
                  s.recentDate,
                  style: const TextStyle(fontSize: 12, color: AppColors.textHint),
                ),
                const Spacer(),
                const Icon(
                  Icons.chevron_right_rounded,
                  size: 20,
                  color: AppColors.textHint,
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  // ── 右：最近课堂笔记 ──────────────────────────────────
  Widget _rightPanel() {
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
          Row(
            children: [
              const Icon(
                Icons.history_rounded,
                size: 17,
                color: AppColors.textBody,
              ),
              const SizedBox(width: 6),
              const Text(
                '最近课堂笔记',
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w700,
                  color: AppColors.textTitle,
                ),
              ),
              const Spacer(),
              const Text(
                '更多',
                style: TextStyle(
                  fontSize: 13,
                  color: AppColors.brand,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          Expanded(
            child: ListView(
              padding: EdgeInsets.zero,
              children: [
                for (final n in NotesRepository.recent) _recentCard(n),
              ],
            ),
          ),
          const SizedBox(height: 4),
          _allNotesButton(),
        ],
      ),
    );
  }

  Widget _recentCard(LessonNote n) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Container(
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(
          color: AppColors.cardBg,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: AppColors.border),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _NoteThumb(color: n.subject.color),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _subjectPill(n.subject),
                  const SizedBox(height: 6),
                  Text(
                    n.title,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w600,
                      color: AppColors.textTitle,
                      height: 1.25,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Text(
                        '共 ${n.pageCount} 页',
                        style: const TextStyle(
                          fontSize: 12,
                          color: AppColors.textMuted,
                        ),
                      ),
                      const Spacer(),
                      _openButton(() => onOpenNote?.call(n)),
                      const SizedBox(width: 2),
                      const Icon(
                        Icons.chevron_right_rounded,
                        size: 18,
                        color: AppColors.textHint,
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _subjectPill(NoteSubject s) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: s.bg,
        borderRadius: BorderRadius.circular(6),
      ),
      child: Text(
        s.name,
        style: TextStyle(
          fontSize: 11.5,
          fontWeight: FontWeight.w600,
          color: s.color,
        ),
      ),
    );
  }

  Widget _openButton(VoidCallback onTap) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(8),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
        decoration: BoxDecoration(
          color: AppColors.brandSurface,
          borderRadius: BorderRadius.circular(8),
        ),
        child: const Text(
          '打开',
          style: TextStyle(
            fontSize: 12.5,
            fontWeight: FontWeight.w600,
            color: AppColors.brand,
          ),
        ),
      ),
    );
  }

  Widget _allNotesButton() {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 12),
      decoration: BoxDecoration(
        color: AppColors.chromeBg,
        borderRadius: BorderRadius.circular(AppRadius.button),
        border: Border.all(color: AppColors.border),
      ),
      child: const Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(Icons.notes_rounded, size: 17, color: AppColors.textBody),
          SizedBox(width: 8),
          Text(
            '全部笔记',
            style: TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w600,
              color: AppColors.textBody,
            ),
          ),
          SizedBox(width: 6),
          Icon(Icons.chevron_right_rounded, size: 18, color: AppColors.textHint),
        ],
      ),
    );
  }
}

/// 手写笔记缩略图占位：白底 + 几条灰色「手写」线，模拟笔记预览（无真实图）。
class _NoteThumb extends StatelessWidget {
  final Color color;
  const _NoteThumb({required this.color});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 60,
      height: 78,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: AppColors.border),
      ),
      child: CustomPaint(
        painter: _ThumbPainter(color: color),
        size: const Size(60, 78),
      ),
    );
  }
}

class _ThumbPainter extends CustomPainter {
  final Color color;
  _ThumbPainter({required this.color});

  @override
  void paint(Canvas canvas, Size size) {
    final line = Paint()
      ..color = AppColors.textHint.withValues(alpha: 0.45)
      ..strokeWidth = 2
      ..strokeCap = StrokeCap.round;
    const padX = 9.0;
    final ys = [16.0, 27.0, 38.0, 49.0, 60.0];
    for (var i = 0; i < ys.length; i++) {
      final w = (i.isEven) ? size.width - padX * 2 : size.width - padX * 2 - 12;
      canvas.drawLine(Offset(padX, ys[i]), Offset(padX + w, ys[i]), line);
    }
    // 一抹学科色的「重点」涂画
    final accent = Paint()
      ..color = color.withValues(alpha: 0.55)
      ..strokeWidth = 3
      ..strokeCap = StrokeCap.round
      ..style = PaintingStyle.stroke;
    final p = Path()
      ..moveTo(padX, 70)
      ..relativeCubicTo(8, -5, 16, 5, 24, -2);
    canvas.drawPath(p, accent);
  }

  @override
  bool shouldRepaint(covariant _ThumbPainter old) => old.color != color;
}
