import 'package:flutter/material.dart';

import '../../app/tokens.dart';
import '../../data/models/homework.dart';
import 'widgets/homework_widgets.dart';

class _HistoryEntry {
  final Subject subject;
  final String title;
  final String submitTime;
  final int? score; // null = 已完成（无分）
  final bool hasFix;
  const _HistoryEntry(this.subject, this.title, this.submitTime, {this.score, this.hasFix = false});
}

class _DayGroup {
  final String label;
  final List<_HistoryEntry> entries;
  const _DayGroup(this.label, this.entries);
}

/// S07/04 历史作业页：日期分组列表 + 右侧历史概览（趋势折线 + 学科表现）。
class HomeworkHistoryPage extends StatefulWidget {
  const HomeworkHistoryPage({super.key});

  @override
  State<HomeworkHistoryPage> createState() => _HomeworkHistoryPageState();
}

class _HomeworkHistoryPageState extends State<HomeworkHistoryPage> {
  int _range = 0; // 本周/上周/本月/选择日期
  int _subject = 0; // 全部/数学/语文/英语

  static const _dateFilters = ['本周', '上周', '本月'];
  static const _subjectFilters = ['全部', '数学', '语文', '英语'];

  final List<_DayGroup> _groups = [
    _DayGroup('5月15日 周四', [
      _HistoryEntry(Subject.math, '数学作业 · 因数与倍数', '05-15 20:15', score: 86, hasFix: true),
      _HistoryEntry(Subject.english, '英语朗读 · Unit 2', '05-15 18:05', score: 92),
      _HistoryEntry(Subject.chinese, '语文背诵 · 古诗二首', '05-15 17:30'),
    ]),
    _DayGroup('5月14日 周三', [
      _HistoryEntry(Subject.math, '数学作业 · 分数的意义', '05-14 20:22', score: 88),
      _HistoryEntry(Subject.english, '英语朗读 · Unit 1', '05-14 18:10', score: 95, hasFix: true),
      _HistoryEntry(Subject.chinese, '语文默写 · 第一单元词语', '05-14 17:25'),
    ]),
    _DayGroup('5月13日 周二', [
      _HistoryEntry(Subject.math, '数学作业 · 小数的加减法', '05-13 20:18', score: 85),
      _HistoryEntry(Subject.english, '英语朗读 · Starter Unit', '05-13 18:02', score: 90),
    ]),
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
              title: '历史作业',
              subtitle: '以前的作业记录',
              onBack: () => Navigator.of(context).maybePop(),
            ),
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

  Widget _leftPanel() {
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
          _filterRow(),
          const SizedBox(height: AppSpacing.md),
          const Divider(height: 1, color: AppColors.border),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.only(top: AppSpacing.md),
              children: [
                for (final g in _groups) ..._buildGroup(g),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _filterRow() {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        children: [
          for (var i = 0; i < _dateFilters.length; i++) ...[
            _pill(_dateFilters[i], _range == i, () => setState(() => _range = i)),
            const SizedBox(width: 8),
          ],
          _pill('选择日期', _range == 3, () => setState(() => _range = 3), icon: Icons.calendar_today_outlined),
          const SizedBox(width: 16),
          Container(width: 1, height: 22, color: AppColors.border),
          const SizedBox(width: 16),
          for (var i = 0; i < _subjectFilters.length; i++) ...[
            _pill(_subjectFilters[i], _subject == i, () => setState(() => _subject = i), tone: AppColors.brand),
            const SizedBox(width: 8),
          ],
        ],
      ),
    );
  }

  Widget _pill(String label, bool selected, VoidCallback onTap, {IconData? icon, Color tone = AppColors.brand}) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(AppRadius.button),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
        decoration: BoxDecoration(
          color: selected ? tone : AppColors.chromeBg,
          borderRadius: BorderRadius.circular(AppRadius.button),
          border: Border.all(color: selected ? tone : AppColors.border),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (icon != null) ...[
              Icon(icon, size: 15, color: selected ? Colors.white : AppColors.textMuted),
              const SizedBox(width: 5),
            ],
            Text(label, style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: selected ? Colors.white : AppColors.textBody)),
          ],
        ),
      ),
    );
  }

  List<Widget> _buildGroup(_DayGroup g) {
    return [
      Padding(
        padding: const EdgeInsets.only(top: 8, bottom: 8),
        child: Text(g.label, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: AppColors.textMuted)),
      ),
      for (final e in g.entries) _entryRow(e),
    ];
  }

  Widget _entryRow(_HistoryEntry e) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        children: [
          SubjectBadge(subject: e.subject, size: 38),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(e.title, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600, color: AppColors.textTitle)),
                const SizedBox(height: 3),
                Text('提交时间：${e.submitTime}', style: const TextStyle(fontSize: 12.5, color: AppColors.textMuted)),
              ],
            ),
          ),
          if (e.score != null)
            Text('${e.score}分', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: AppColors.success))
          else
            const Text('已完成', style: TextStyle(fontSize: 14, color: AppColors.textMuted)),
          const SizedBox(width: 14),
          if (e.hasFix) ...[
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
              decoration: BoxDecoration(color: AppColors.subjectRedBg, borderRadius: BorderRadius.circular(7)),
              child: const Text('有订正记录', style: TextStyle(fontSize: 12, color: AppColors.danger, fontWeight: FontWeight.w600)),
            ),
            const SizedBox(width: 10),
          ],
          OutlinedButton(
            onPressed: () {},
            style: OutlinedButton.styleFrom(
              foregroundColor: AppColors.brand,
              side: const BorderSide(color: AppColors.brand),
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
              minimumSize: Size.zero,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadius.button)),
            ),
            child: Text(e.hasFix ? '查看订正' : '查看结果', style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600)),
          ),
          const SizedBox(width: 6),
          const Icon(Icons.chevron_right_rounded, size: 20, color: AppColors.textHint),
        ],
      ),
    );
  }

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
              const Text('历史概览', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: AppColors.textTitle)),
              const SizedBox(width: 6),
              const Icon(Icons.info_outline_rounded, size: 15, color: AppColors.textHint),
              const Spacer(),
              Text('近7天 ▾', style: TextStyle(fontSize: 13, color: AppColors.textMuted)),
            ],
          ),
          const SizedBox(height: AppSpacing.md),
          Row(
            children: [
              _ovStat(Icons.check_circle_outline, AppColors.success, '完成率', '96%'),
              _ovStat(Icons.star_outline_rounded, AppColors.brand, '平均得分', '88'),
              _ovStat(Icons.event_note_outlined, AppColors.subjectPurple, '近7天作业', '12'),
            ],
          ),
          const SizedBox(height: AppSpacing.lg),
          const Text('得分趋势（近7天）', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: AppColors.textBody)),
          const SizedBox(height: 10),
          SizedBox(
            height: 130,
            child: CustomPaint(
              painter: _TrendChartPainter(
                values: const [78, 82, 87, 83, 90, 89, 91],
                labels: const ['5/10', '5/11', '5/12', '5/13', '5/14', '5/15', '5/16'],
              ),
              child: const SizedBox.expand(),
            ),
          ),
          const SizedBox(height: AppSpacing.lg),
          const Text('学科表现', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: AppColors.textBody)),
          const SizedBox(height: 12),
          _subjectPerf(Subject.math, 5, 86),
          const SizedBox(height: 12),
          _subjectPerf(Subject.english, 5, 92),
          const SizedBox(height: 12),
          _subjectPerf(Subject.chinese, 4, 83),
          const SizedBox(height: AppSpacing.md),
          const Divider(height: 1, color: AppColors.border),
          const SizedBox(height: 8),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: const [
              Text('查看详细统计', style: TextStyle(fontSize: 14, color: AppColors.textBody, fontWeight: FontWeight.w500)),
              Icon(Icons.chevron_right_rounded, size: 20, color: AppColors.textHint),
            ],
          ),
        ],
      ),
    );
  }

  Widget _ovStat(IconData icon, Color color, String label, String value) {
    return Expanded(
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon, size: 15, color: color),
              const SizedBox(width: 4),
              Text(label, style: const TextStyle(fontSize: 12, color: AppColors.textMuted)),
            ],
          ),
          const SizedBox(height: 6),
          Text(value, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800, color: AppColors.textTitle)),
        ],
      ),
    );
  }

  Widget _subjectPerf(Subject s, int done, int avg) {
    final ratio = (avg / 100).clamp(0.0, 1.0);
    return Row(
      children: [
        SubjectBadge(subject: s, size: 30),
        const SizedBox(width: 10),
        SizedBox(width: 34, child: Text(s.name, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600, color: AppColors.textBody))),
        const SizedBox(width: 8),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(4),
                child: LinearProgressIndicator(
                  value: ratio,
                  minHeight: 7,
                  backgroundColor: AppColors.border,
                  valueColor: AlwaysStoppedAnimation(s.color),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(width: 10),
        Text('完成 $done', style: const TextStyle(fontSize: 12, color: AppColors.textMuted)),
        const SizedBox(width: 8),
        Text('平均分 $avg', style: const TextStyle(fontSize: 12, color: AppColors.textMuted)),
      ],
    );
  }
}

class _TrendChartPainter extends CustomPainter {
  final List<int> values;
  final List<String> labels;
  _TrendChartPainter({required this.values, required this.labels});

  @override
  void paint(Canvas canvas, Size size) {
    const minV = 60.0, maxV = 100.0;
    const leftPad = 26.0, bottomPad = 20.0, topPad = 6.0;
    final chartW = size.width - leftPad;
    final chartH = size.height - bottomPad - topPad;

    final axisPaint = Paint()
      ..color = AppColors.border
      ..strokeWidth = 1;
    final textStyle = const TextStyle(fontSize: 9, color: AppColors.textHint);

    // y 轴刻度 60/80/100
    for (final v in [60, 80, 100]) {
      final y = topPad + chartH * (1 - (v - minV) / (maxV - minV));
      canvas.drawLine(Offset(leftPad, y), Offset(size.width, y), axisPaint);
      final tp = TextPainter(
        text: TextSpan(text: '$v', style: textStyle),
        textDirection: TextDirection.ltr,
      )..layout();
      tp.paint(canvas, Offset(0, y - 6));
    }

    Offset pointAt(int i) {
      final x = leftPad + chartW * (values.length == 1 ? 0.5 : i / (values.length - 1));
      final y = topPad + chartH * (1 - (values[i] - minV) / (maxV - minV));
      return Offset(x, y);
    }

    // 折线 + 渐变填充
    final linePaint = Paint()
      ..color = AppColors.brand
      ..strokeWidth = 2.4
      ..style = PaintingStyle.stroke
      ..strokeJoin = StrokeJoin.round;
    final path = Path();
    for (var i = 0; i < values.length; i++) {
      final p = pointAt(i);
      if (i == 0) {
        path.moveTo(p.dx, p.dy);
      } else {
        path.lineTo(p.dx, p.dy);
      }
    }
    final fill = Path.from(path)
      ..lineTo(pointAt(values.length - 1).dx, topPad + chartH)
      ..lineTo(pointAt(0).dx, topPad + chartH)
      ..close();
    canvas.drawPath(
      fill,
      Paint()..color = AppColors.brand.withValues(alpha: 0.08),
    );
    canvas.drawPath(path, linePaint);

    // 点 + x 标签
    final dotFill = Paint()..color = Colors.white;
    final dotStroke = Paint()
      ..color = AppColors.brand
      ..strokeWidth = 2
      ..style = PaintingStyle.stroke;
    for (var i = 0; i < values.length; i++) {
      final p = pointAt(i);
      canvas.drawCircle(p, 3.5, dotFill);
      canvas.drawCircle(p, 3.5, dotStroke);
      final tp = TextPainter(
        text: TextSpan(text: labels[i], style: textStyle),
        textDirection: TextDirection.ltr,
      )..layout();
      tp.paint(canvas, Offset(p.dx - tp.width / 2, size.height - bottomPad + 4));
    }
  }

  @override
  bool shouldRepaint(covariant _TrendChartPainter old) => old.values != values;
}
