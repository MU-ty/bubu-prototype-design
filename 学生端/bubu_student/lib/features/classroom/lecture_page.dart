import 'package:flutter/material.dart';

import '../../app/tokens.dart';
import '../../core/widgets/status_chip.dart';
import '../../data/models/question.dart';
import 'classroom_overlay.dart';

/// 随堂练讲解页：老师讲解 + 举手/疑惑/懂了 反馈；结束讲解后错题自动入错题本。
class LecturePage extends StatefulWidget {
  final List<Question> questions;
  final String title;
  const LecturePage({super.key, required this.questions, required this.title});

  @override
  State<LecturePage> createState() => _LecturePageState();
}

class _LecturePageState extends State<LecturePage> {
  int _index = 0;
  String? _feedback;

  Question get _q => widget.questions[_index];

  void _sendFeedback(String type) {
    setState(() => _feedback = type);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('已向老师发送：$type'), duration: const Duration(seconds: 1)),
    );
  }

  void _finish() {
    addClassroomWrongToBook(widget.questions, widget.title);
    ClassroomOverlay.remove();
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('讲解结束'),
        content: const Text('本次讲解中的错题已自动加入错题本，可在「作业 › 错题本」中复习。'),
        actions: [
          FilledButton(
            onPressed: () {
              Navigator.pop(ctx);
              Navigator.of(context).maybePop();
            },
            child: const Text('好的'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.pageBg,
      child: Column(
        children: [
          _header(),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.all(AppSpacing.lg),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  SizedBox(width: 220, child: _questionList()),
                  const SizedBox(width: AppSpacing.lg),
                  Expanded(child: _lectureDetail()),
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
    return Container(
      height: 60,
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.xl),
      decoration: const BoxDecoration(color: AppColors.chromeBg, border: Border(bottom: BorderSide(color: AppColors.border))),
      child: Row(
        children: [
          InkWell(onTap: () => Navigator.of(context).maybePop(), borderRadius: BorderRadius.circular(8), child: const Padding(padding: EdgeInsets.all(6), child: Icon(Icons.arrow_back_rounded, size: 24, color: AppColors.textTitle))),
          const SizedBox(width: 10),
          const Text('随堂讲评', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800, color: AppColors.textTitle)),
          const SizedBox(width: 12),
          Container(width: 1, height: 18, color: AppColors.border),
          const SizedBox(width: 12),
          Flexible(child: Text(widget.title, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 14, color: AppColors.textMuted))),
          const Spacer(),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            decoration: BoxDecoration(color: AppColors.warning.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(8)),
            child: Row(mainAxisSize: MainAxisSize.min, children: const [
              Icon(Icons.record_voice_over_rounded, size: 15, color: AppColors.warning),
              SizedBox(width: 5),
              Text('老师讲解中', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: AppColors.warning)),
            ]),
          ),
          const SizedBox(width: 12),
          const StatusGroupChip(padding: EdgeInsets.symmetric(horizontal: 14, vertical: 8), items: [
            StatusItem(icon: Icons.tablet_mac_rounded, label: '平板已连接', iconColor: AppColors.brand),
            StatusItem(icon: Icons.cast_connected_rounded, label: '同步白板', iconColor: AppColors.brandSoft),
          ]),
        ],
      ),
    );
  }

  Widget _questionList() {
    return Container(
      decoration: BoxDecoration(color: AppColors.cardBg, borderRadius: BorderRadius.circular(AppRadius.card), border: Border.all(color: AppColors.border), boxShadow: AppShadows.card),
      child: Column(
        children: [
          const Padding(padding: EdgeInsets.all(16), child: Align(alignment: Alignment.centerLeft, child: Text('题目', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: AppColors.textTitle)))),
          const Divider(height: 1, color: AppColors.border),
          Expanded(
            child: ListView.builder(
              padding: const EdgeInsets.symmetric(vertical: 8),
              itemCount: widget.questions.length,
              itemBuilder: (context, i) {
                final sel = i == _index;
                return InkWell(
                  onTap: () => setState(() => _index = i),
                  child: Container(
                    margin: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
                    decoration: BoxDecoration(
                      color: sel ? AppColors.brandTint : Colors.transparent,
                      borderRadius: BorderRadius.circular(AppRadius.button),
                      border: Border.all(color: sel ? AppColors.brand : Colors.transparent, width: 1.3),
                    ),
                    child: Row(children: [
                      Text('${i + 1}', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: sel ? AppColors.brand : AppColors.textTitle)),
                      const SizedBox(width: 10),
                      Expanded(child: Text(widget.questions[i].type.label, style: const TextStyle(fontSize: 13, color: AppColors.textMuted))),
                    ]),
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  Widget _lectureDetail() {
    return Container(
      decoration: BoxDecoration(color: AppColors.cardBg, borderRadius: BorderRadius.circular(AppRadius.card), border: Border.all(color: AppColors.border), boxShadow: AppShadows.card),
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('第 ${_index + 1} 题 · ${_q.type.label}（${_q.score}分）', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: AppColors.textTitle)),
            const SizedBox(height: 10),
            Text(_q.stem, style: const TextStyle(fontSize: 15, color: AppColors.textBody, height: 1.5)),
            const SizedBox(height: 18),
            _block('正确答案', _q.referenceAnswer ?? (_q.correctOptions.isNotEmpty ? _q.correctOptions.join('、') : '—'), AppColors.success.withValues(alpha: 0.08), AppColors.success),
            const SizedBox(height: 12),
            if (_q.explanation != null)
              _block('解析', _q.explanation!, AppColors.brandTint, AppColors.brand),
            if (_q.knowledge == '一元一次不等式') ...[
              const SizedBox(height: 14),
              const Text('数轴表示', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600, color: AppColors.textMuted)),
              const SizedBox(height: 8),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 18),
                decoration: BoxDecoration(color: AppColors.chromeBg, borderRadius: BorderRadius.circular(AppRadius.button), border: Border.all(color: AppColors.border)),
                child: const SizedBox(height: 56, width: double.infinity, child: CustomPaint(painter: _NumberLinePainter())),
              ),
            ],
            const SizedBox(height: 18),
            Row(children: [
              const Icon(Icons.groups_rounded, size: 18, color: AppColors.textMuted),
              const SizedBox(width: 8),
              const Text('全班正确率', style: TextStyle(fontSize: 13.5, color: AppColors.textMuted)),
              const SizedBox(width: 12),
              Expanded(child: ClipRRect(borderRadius: BorderRadius.circular(4), child: const LinearProgressIndicator(value: 0.72, minHeight: 8, backgroundColor: AppColors.border, valueColor: AlwaysStoppedAnimation(AppColors.brand)))),
              const SizedBox(width: 10),
              const Text('72%', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600, color: AppColors.textBody)),
            ]),
          ],
        ),
      ),
    );
  }

  Widget _block(String title, String body, Color bg, Color accent) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(AppRadius.button)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title, style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: accent)),
          const SizedBox(height: 6),
          Text(body, style: const TextStyle(fontSize: 14, color: AppColors.textBody, height: 1.4)),
        ],
      ),
    );
  }

  Widget _bottomBar() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.xl, vertical: 14),
      decoration: const BoxDecoration(color: AppColors.cardBg, border: Border(top: BorderSide(color: AppColors.border))),
      child: Row(
        children: [
          const Text('课堂反馈：', style: TextStyle(fontSize: 14, color: AppColors.textMuted)),
          const SizedBox(width: 12),
          _fb('举手', Icons.back_hand_outlined, AppColors.warning),
          const SizedBox(width: 10),
          _fb('疑惑', Icons.help_outline_rounded, AppColors.danger),
          const SizedBox(width: 10),
          _fb('懂了', Icons.thumb_up_off_alt_rounded, AppColors.success),
          const Spacer(),
          FilledButton.icon(
            onPressed: _finish,
            style: FilledButton.styleFrom(backgroundColor: AppColors.brand, padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 13), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadius.button))),
            icon: const Icon(Icons.check_rounded, size: 18),
            label: const Text('结束讲解', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
          ),
        ],
      ),
    );
  }

  Widget _fb(String label, IconData icon, Color color) {
    final active = _feedback == label;
    return InkWell(
      onTap: () => _sendFeedback(label),
      borderRadius: BorderRadius.circular(AppRadius.button),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
        decoration: BoxDecoration(
          color: active ? color.withValues(alpha: 0.14) : AppColors.chromeBg,
          borderRadius: BorderRadius.circular(AppRadius.button),
          border: Border.all(color: active ? color : AppColors.border, width: active ? 1.4 : 1),
        ),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          Icon(icon, size: 18, color: active ? color : AppColors.textMuted),
          const SizedBox(width: 7),
          Text(label, style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: active ? color : AppColors.textBody)),
        ]),
      ),
    );
  }
}

/// 数轴：黑色双向轴 + 中点「2」空心圆 + 左橙右绿箭头 + x<2 / x=2 / x>2 标签。
/// 对齐白板端讲解参考图的分类讨论数轴。
class _NumberLinePainter extends CustomPainter {
  const _NumberLinePainter();

  @override
  void paint(Canvas canvas, Size size) {
    final cy = size.height * 0.42;
    final cx = size.width / 2;
    final axis = Paint()
      ..color = AppColors.textTitle
      ..strokeWidth = 1.6
      ..strokeCap = StrokeCap.round;

    // 主轴
    canvas.drawLine(Offset(8, cy), Offset(size.width - 8, cy), axis);
    // 两端箭头
    _arrow(canvas, axis, Offset(8, cy), left: true);
    _arrow(canvas, axis, Offset(size.width - 8, cy), left: false);

    // 左橙 / 右绿 区段箭头（略高于主轴）
    final segY = cy - 12;
    final orange = Paint()
      ..color = AppColors.warning
      ..strokeWidth = 2.4
      ..strokeCap = StrokeCap.round;
    final green = Paint()
      ..color = AppColors.success
      ..strokeWidth = 2.4
      ..strokeCap = StrokeCap.round;
    canvas.drawLine(Offset(cx - 6, segY), Offset(40, segY), orange);
    _arrow(canvas, orange, Offset(40, segY), left: true, len: 7);
    canvas.drawLine(Offset(cx + 6, segY), Offset(size.width - 40, segY), green);
    _arrow(canvas, green, Offset(size.width - 40, segY), left: false, len: 7);

    // 中点空心圆 + 标签 2
    final hollow = Paint()
      ..color = Colors.white
      ..style = PaintingStyle.fill;
    final ring = Paint()
      ..color = AppColors.textTitle
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.8;
    canvas.drawCircle(Offset(cx, cy), 5, hollow);
    canvas.drawCircle(Offset(cx, cy), 5, ring);
    _text(canvas, '2', Offset(cx, cy + 10), 13, AppColors.textTitle, bold: true);

    // x<2 / x>2 标签
    _text(canvas, 'x < 2', Offset(size.width * 0.22, cy + 10), 12.5, AppColors.warning);
    _text(canvas, 'x > 2', Offset(size.width * 0.78, cy + 10), 12.5, AppColors.success);
  }

  void _arrow(Canvas canvas, Paint p, Offset tip, {required bool left, double len = 8}) {
    final dir = left ? 1.0 : -1.0;
    canvas.drawLine(tip, Offset(tip.dx + dir * len, tip.dy - len * 0.7), p);
    canvas.drawLine(tip, Offset(tip.dx + dir * len, tip.dy + len * 0.7), p);
  }

  void _text(Canvas canvas, String s, Offset center, double size, Color color, {bool bold = false}) {
    final tp = TextPainter(
      text: TextSpan(text: s, style: TextStyle(fontSize: size, color: color, fontWeight: bold ? FontWeight.w700 : FontWeight.w500)),
      textDirection: TextDirection.ltr,
    )..layout();
    tp.paint(canvas, Offset(center.dx - tp.width / 2, center.dy));
  }

  @override
  bool shouldRepaint(covariant _NumberLinePainter oldDelegate) => false;
}
