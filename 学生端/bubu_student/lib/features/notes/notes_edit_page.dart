import 'package:flutter/material.dart';

import '../../app/tokens.dart';
import '../_shared/handwriting/handwriting_canvas.dart';
import '../_shared/handwriting/handwriting_controller.dart';
import '../_shared/handwriting/stroke.dart';

/// S04 课堂笔记 · 上课自动创建编辑（手写）。
///
/// 1:1 复刻 `S04_课堂笔记_上课自动创建编辑.png`：
///   - 顶栏：返回 + 课时下拉 + 已自动创建 + 云同步中 + 打开课本
///   - 左：本节课笔记（页面缩略图 第1/2页）+ 下课后自动归档信息
///   - 工具栏：钢笔/荧光笔/橡皮/套索/文本/图片 + 撤销/重做 + 颜色 + 粗细
///   - 画布：网格 + 自动创建的数学手写内容（底层）+ 可手写绘制（上层）
///   - 底部：自动保存 + 页码导航
///
/// 手写画布复用 `_shared/handwriting`（笔/荧光笔/橡皮/撤销重做/压感）。
/// 套索/文本/图片为本轮范围外（同 OCR），点击提示即将上线。
class NotesEditPage extends StatefulWidget {
  final String title;
  final VoidCallback? onBack;

  const NotesEditPage({
    super.key,
    this.title = '8.2 一元一次不等式',
    this.onBack,
  });

  @override
  State<NotesEditPage> createState() => _NotesEditPageState();
}

class _NotesEditPageState extends State<NotesEditPage> {
  // 编辑器配色 / 粗细（对齐设计稿：黑/红/蓝/黄/绿 + 5 档粗细）。
  static const _palette = [
    Color(0xFF1F2540),
    Color(0xFFE54D42),
    Color(0xFF2C6BFF),
    Color(0xFFF5B73A),
    Color(0xFF23C06B),
  ];
  static const _widths = [1.5, 2.5, 4.0, 6.0, 9.0];

  // 每页一个手写控制器（共 2 页，对齐设计稿）。
  final List<HandwritingController> _pages = [
    HandwritingController(color: _palette[0], width: _widths[3]),
    HandwritingController(color: _palette[0], width: _widths[3]),
  ];
  int _page = 0;

  HandwritingController get _c => _pages[_page];

  @override
  void dispose() {
    for (final c in _pages) {
      c.dispose();
    }
    super.dispose();
  }

  void _switchPage(int i) {
    if (i < 0 || i >= _pages.length || i == _page) return;
    // 切页时把当前工具/颜色/粗细同步到目标页，体验一致。
    final tool = _c.tool;
    final color = _c.color;
    final width = _c.width;
    setState(() => _page = i);
    _c
      ..setTool(tool)
      ..setColor(color)
      ..setWidth(width);
  }

  void _comingSoon(String name) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text('$name 即将上线'), duration: const Duration(seconds: 1)),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.pageBg,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _header(context),
          Expanded(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                SizedBox(width: 196, child: _leftPanel()),
                Expanded(child: _editorArea()),
              ],
            ),
          ),
        ],
      ),
    );
  }

  // ── 顶栏 ──────────────────────────────────────────────
  Widget _header(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.lg, vertical: 12),
      decoration: const BoxDecoration(
        color: AppColors.chromeBg,
        border: Border(bottom: BorderSide(color: AppColors.border)),
      ),
      child: Row(
        children: [
          InkWell(
            onTap: widget.onBack ?? () => Navigator.of(context).maybePop(),
            borderRadius: BorderRadius.circular(AppRadius.button),
            child: const Padding(
              padding: EdgeInsets.all(4),
              child: Icon(Icons.arrow_back_rounded, size: 24, color: AppColors.textTitle),
            ),
          ),
          const SizedBox(width: 8),
          const Text(
            '课堂笔记',
            style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: AppColors.textTitle),
          ),
          const SizedBox(width: 14),
          _lessonDropdown(),
          const SizedBox(width: 12),
          _statusPill('已自动创建', Icons.check_circle_outline, AppColors.success),
          const SizedBox(width: 10),
          _statusPill('云同步中', Icons.cloud_sync_outlined, AppColors.brandSoft),
          const Spacer(),
          _openBookButton(),
        ],
      ),
    );
  }

  Widget _lessonDropdown() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
      decoration: BoxDecoration(
        color: AppColors.cardBg,
        borderRadius: BorderRadius.circular(AppRadius.button),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            '数学 · ${widget.title} · 第1课时',
            style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: AppColors.textBody),
          ),
          const SizedBox(width: 6),
          const Icon(Icons.expand_more_rounded, size: 18, color: AppColors.textMuted),
        ],
      ),
    );
  }

  Widget _statusPill(String text, IconData icon, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 7),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: color.withValues(alpha: 0.3)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14, color: color),
          const SizedBox(width: 5),
          Text(text, style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: color)),
        ],
      ),
    );
  }

  Widget _openBookButton() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 9),
      decoration: BoxDecoration(
        color: AppColors.cardBg,
        borderRadius: BorderRadius.circular(AppRadius.button),
        border: Border.all(color: AppColors.brand, width: 1.4),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: const [
          Icon(Icons.menu_book_rounded, size: 17, color: AppColors.brand),
          SizedBox(width: 6),
          Text('打开课本', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: AppColors.brand)),
        ],
      ),
    );
  }

  // ── 左栏：页面缩略 + 归档信息 ─────────────────────────
  Widget _leftPanel() {
    return Container(
      padding: const EdgeInsets.all(AppSpacing.lg),
      decoration: const BoxDecoration(
        color: AppColors.chromeBg,
        border: Border(right: BorderSide(color: AppColors.border)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: const [
              Text('本节课笔记', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: AppColors.textTitle)),
              Spacer(),
              Icon(Icons.list_rounded, size: 18, color: AppColors.textMuted),
            ],
          ),
          const SizedBox(height: 14),
          Expanded(
            child: SingleChildScrollView(
              child: Column(
                children: [
                  for (var i = 0; i < _pages.length; i++) ...[
                    _pageThumb(i),
                    const SizedBox(height: 12),
                  ],
                  _archiveInfo(),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _pageThumb(int i) {
    final selected = i == _page;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        InkWell(
          onTap: () => _switchPage(i),
          borderRadius: BorderRadius.circular(10),
          child: Container(
            height: 120,
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(10),
              border: Border.all(
                color: selected ? AppColors.brand : AppColors.border,
                width: selected ? 2 : 1,
              ),
            ),
            clipBehavior: Clip.antiAlias,
            child: CustomPaint(
              painter: i == 0 ? _NoteContentPainter(mini: true) : _MiniLinesPainter(),
              child: const SizedBox.expand(),
            ),
          ),
        ),
        const SizedBox(height: 4),
        Text(
          '第${i + 1}页',
          style: TextStyle(
            fontSize: 12.5,
            fontWeight: FontWeight.w600,
            color: selected ? AppColors.brand : AppColors.textMuted,
          ),
        ),
      ],
    );
  }

  Widget _archiveInfo() {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.cardBg,
        borderRadius: BorderRadius.circular(AppRadius.button),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: const [
              Icon(Icons.folder_outlined, size: 15, color: AppColors.textMuted),
              SizedBox(width: 6),
              Expanded(
                child: Text('下课后自动归档到：', style: TextStyle(fontSize: 12.5, color: AppColors.textMuted)),
              ),
            ],
          ),
          const SizedBox(height: 8),
          const Text('数学', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: AppColors.textBody)),
          const SizedBox(height: 2),
          Text(widget.title, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: AppColors.textBody)),
          const SizedBox(height: 2),
          const Text('第1课时', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: AppColors.textBody)),
        ],
      ),
    );
  }

  // ── 编辑区：工具栏 + 画布 + 底部 ──────────────────────
  Widget _editorArea() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _toolbar(),
        Expanded(child: _canvas()),
        _bottomBar(),
      ],
    );
  }

  Widget _toolbar() {
    return AnimatedBuilder(
      animation: _c,
      builder: (context, _) {
        return Container(
          padding: const EdgeInsets.symmetric(horizontal: AppSpacing.lg, vertical: 10),
          decoration: const BoxDecoration(
            color: AppColors.cardBg,
            border: Border(bottom: BorderSide(color: AppColors.border)),
          ),
          child: Column(
            children: [
              Row(
                children: [
                  _toolBtn(Icons.edit_rounded, '钢笔', _c.tool == StrokeTool.pen, () => _c.setTool(StrokeTool.pen)),
                  _toolBtn(Icons.brush_rounded, '荧光笔', _c.tool == StrokeTool.highlighter, () => _c.setTool(StrokeTool.highlighter)),
                  _toolBtn(Icons.auto_fix_normal_rounded, '橡皮', _c.tool == StrokeTool.eraser, () => _c.setTool(StrokeTool.eraser)),
                  _toolBtn(Icons.gesture_rounded, '套索', false, () => _comingSoon('套索')),
                  _toolBtn(Icons.text_fields_rounded, '文本', false, () => _comingSoon('文本')),
                  _toolBtn(Icons.image_outlined, '图片', false, () => _comingSoon('图片')),
                  const Spacer(),
                  _toolBtn(Icons.undo_rounded, '撤销', false, _c.canUndo ? _c.undo : null),
                  _toolBtn(Icons.redo_rounded, '重做', false, _c.canRedo ? _c.redo : null),
                ],
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  for (final color in _palette) ...[
                    _colorDot(color),
                    const SizedBox(width: 10),
                  ],
                  const SizedBox(width: 8),
                  Container(width: 1, height: 22, color: AppColors.border),
                  const SizedBox(width: 16),
                  for (final w in _widths) ...[
                    _widthDot(w),
                    const SizedBox(width: 12),
                  ],
                ],
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _toolBtn(IconData icon, String label, bool active, VoidCallback? onTap) {
    final disabled = onTap == null;
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(10),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          decoration: BoxDecoration(
            color: active ? AppColors.brandSurface : Colors.transparent,
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: active ? AppColors.brand : AppColors.border),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                icon,
                size: 17,
                color: disabled
                    ? AppColors.textHint
                    : active
                        ? AppColors.brand
                        : AppColors.textBody,
              ),
              const SizedBox(width: 5),
              Text(
                label,
                style: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                  color: disabled
                      ? AppColors.textHint
                      : active
                          ? AppColors.brand
                          : AppColors.textBody,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _colorDot(Color color) {
    final selected = _c.color == color && _c.tool != StrokeTool.eraser;
    return InkWell(
      onTap: () => _c.setColor(color),
      borderRadius: BorderRadius.circular(20),
      child: Container(
        width: 28,
        height: 28,
        decoration: BoxDecoration(
          color: color,
          shape: BoxShape.circle,
          border: Border.all(
            color: selected ? AppColors.brand : Colors.white,
            width: selected ? 2.5 : 2,
          ),
          boxShadow: selected
              ? [BoxShadow(color: color.withValues(alpha: 0.4), blurRadius: 6)]
              : null,
        ),
      ),
    );
  }

  Widget _widthDot(double w) {
    final selected = _c.width == w && _c.tool != StrokeTool.eraser;
    final size = 6.0 + w * 1.6;
    return InkWell(
      onTap: () => _c.setWidth(w),
      borderRadius: BorderRadius.circular(20),
      child: Container(
        width: 30,
        height: 30,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          border: Border.all(
            color: selected ? AppColors.brand : Colors.transparent,
            width: 2,
          ),
        ),
        child: Container(
          width: size,
          height: size,
          decoration: const BoxDecoration(
            color: AppColors.textTitle,
            shape: BoxShape.circle,
          ),
        ),
      ),
    );
  }

  Widget _canvas() {
    return Container(
      color: const Color(0xFFFCFCFE),
      child: Stack(
        children: [
          // 底层：网格 + 自动创建的数学内容（仅第1页有内容）
          Positioned.fill(child: CustomPaint(painter: _GridPainter())),
          if (_page == 0)
            Positioned.fill(
              child: CustomPaint(painter: _NoteContentPainter(mini: false)),
            ),
          // 「第N页」角标
          Positioned(
            left: 16,
            top: 12,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              decoration: BoxDecoration(
                color: AppColors.brandSurface,
                borderRadius: BorderRadius.circular(8),
              ),
              child: Text(
                '第${_page + 1}页',
                style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: AppColors.brand),
              ),
            ),
          ),
          // 上层：可手写绘制（背景透明，露出底层内容）
          Positioned.fill(
            child: HandwritingCanvas(
              key: ValueKey(_page),
              controller: _c,
              background: Colors.transparent,
            ),
          ),
        ],
      ),
    );
  }

  Widget _bottomBar() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: AppSpacing.lg, vertical: 10),
      decoration: const BoxDecoration(
        color: AppColors.chromeBg,
        border: Border(top: BorderSide(color: AppColors.border)),
      ),
      child: Row(
        children: [
          const Spacer(),
          Row(
            mainAxisSize: MainAxisSize.min,
            children: const [
              Icon(Icons.check_circle_outline, size: 16, color: AppColors.success),
              SizedBox(width: 5),
              Text('自动保存 09:54', style: TextStyle(fontSize: 13, color: AppColors.success, fontWeight: FontWeight.w600)),
            ],
          ),
          const SizedBox(width: 16),
          _pageNav(),
        ],
      ),
    );
  }

  Widget _pageNav() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: AppColors.cardBg,
        borderRadius: BorderRadius.circular(AppRadius.button),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          InkWell(
            onTap: () => _switchPage(_page - 1),
            child: Icon(Icons.chevron_left_rounded, size: 22, color: _page > 0 ? AppColors.textBody : AppColors.textHint),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 10),
            child: Text('${_page + 1} / ${_pages.length}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: AppColors.textBody)),
          ),
          InkWell(
            onTap: () => _switchPage(_page + 1),
            child: Icon(Icons.chevron_right_rounded, size: 22, color: _page < _pages.length - 1 ? AppColors.textBody : AppColors.textHint),
          ),
        ],
      ),
    );
  }
}

/// 画布网格背景。
class _GridPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = const Color(0xFFEDF1F7)
      ..strokeWidth = 1;
    const step = 28.0;
    for (double x = step; x < size.width; x += step) {
      canvas.drawLine(Offset(x, 0), Offset(x, size.height), paint);
    }
    for (double y = step; y < size.height; y += step) {
      canvas.drawLine(Offset(0, y), Offset(size.width, y), paint);
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter old) => false;
}

/// 自动创建的数学笔记内容（解不等式 + 数轴 + 解集），作为画布底层。
/// 用排版文字近似手写内容（无法真实复刻手写笔迹）。
class _NoteContentPainter extends CustomPainter {
  final bool mini;
  _NoteContentPainter({required this.mini});

  void _text(Canvas canvas, String s, Offset at, double fontSize, Color color, {FontWeight weight = FontWeight.w500}) {
    final tp = TextPainter(
      text: TextSpan(
        text: s,
        style: TextStyle(fontSize: fontSize, color: color, fontWeight: weight, height: 1.2),
      ),
      textDirection: TextDirection.ltr,
    )..layout();
    tp.paint(canvas, at);
  }

  @override
  void paint(Canvas canvas, Size size) {
    if (mini) {
      _paintMini(canvas, size);
      return;
    }
    const cx = 80.0;
    double y = 70;
    _text(canvas, '解：2 ( x - 3 ) ≥ x + 5', Offset(cx, y), 26, AppColors.textTitle, weight: FontWeight.w600);
    y += 52;
    _text(canvas, '2x - 6 ≥ x + 5', Offset(cx + 70, y), 24, AppColors.textTitle, weight: FontWeight.w600);
    y += 52;
    _text(canvas, '移项', Offset(cx, y), 22, AppColors.danger, weight: FontWeight.w600);
    _text(canvas, '2x - x ≥ 5 + 6', Offset(cx + 70, y), 24, AppColors.textTitle, weight: FontWeight.w600);
    y += 52;
    _text(canvas, '合并', Offset(cx, y), 22, AppColors.danger, weight: FontWeight.w600);
    _text(canvas, 'x ≥ 11', Offset(cx + 70, y), 24, AppColors.textTitle, weight: FontWeight.w600);
    y += 56;
    _text(canvas, '数轴表示', Offset(cx, y), 22, AppColors.danger, weight: FontWeight.w600);
    y += 44;
    _paintNumberLine(canvas, Offset(cx, y), size.width - cx - 60);
    y += 60;
    // 解集红框
    final boxRect = Rect.fromLTWH(cx + 40, y, 280, 56);
    final boxPaint = Paint()
      ..color = AppColors.danger
      ..strokeWidth = 2
      ..style = PaintingStyle.stroke;
    canvas.drawRRect(RRect.fromRectAndRadius(boxRect, const Radius.circular(8)), boxPaint);
    _text(canvas, '解集： x ≥ 11', Offset(cx + 60, y + 14), 24, AppColors.textTitle, weight: FontWeight.w700);
  }

  void _paintMini(Canvas canvas, Size size) {
    final line = Paint()
      ..color = AppColors.textHint.withValues(alpha: 0.5)
      ..strokeWidth = 1.4
      ..strokeCap = StrokeCap.round;
    final padX = size.width * 0.12;
    final ys = [
      size.height * 0.22,
      size.height * 0.34,
      size.height * 0.46,
      size.height * 0.58,
    ];
    for (var i = 0; i < ys.length; i++) {
      final w = size.width - padX * 2 - (i.isOdd ? 18 : 0);
      canvas.drawLine(Offset(padX, ys[i]), Offset(padX + w, ys[i]), line);
    }
    // 迷你数轴
    final axisY = size.height * 0.72;
    final axis = Paint()
      ..color = AppColors.textBody
      ..strokeWidth = 1.4;
    canvas.drawLine(Offset(padX, axisY), Offset(size.width - padX, axisY), axis);
    canvas.drawCircle(Offset(size.width * 0.62, axisY), 2.6, Paint()..color = AppColors.brand);
    // 红框解集
    final box = Rect.fromLTWH(padX, size.height * 0.82, size.width * 0.6, size.height * 0.12);
    canvas.drawRRect(
      RRect.fromRectAndRadius(box, const Radius.circular(3)),
      Paint()
        ..color = AppColors.danger
        ..strokeWidth = 1.2
        ..style = PaintingStyle.stroke,
    );
  }

  void _paintNumberLine(Canvas canvas, Offset origin, double width) {
    final axis = Paint()
      ..color = AppColors.textBody
      ..strokeWidth = 2
      ..strokeCap = StrokeCap.round;
    final y = origin.dy;
    final x0 = origin.dx;
    final x1 = origin.dx + width;
    canvas.drawLine(Offset(x0, y), Offset(x1, y), axis);
    canvas.drawLine(Offset(x1, y), Offset(x1 - 10, y - 6), axis);
    canvas.drawLine(Offset(x1, y), Offset(x1 - 10, y + 6), axis);
    const minV = -5, maxV = 15;
    final n = maxV - minV;
    double px(int v) => x0 + (width - 16) * (v - minV) / n;
    final tickStyle = const TextStyle(fontSize: 12, color: AppColors.textMuted);
    for (var v = minV; v <= maxV; v++) {
      final x = px(v);
      canvas.drawLine(Offset(x, y - 4), Offset(x, y + 4), axis);
      final tp = TextPainter(
        text: TextSpan(text: '$v', style: tickStyle),
        textDirection: TextDirection.ltr,
      )..layout();
      tp.paint(canvas, Offset(x - tp.width / 2, y + 8));
    }
    // x ≥ 11：实心点 + 向右带折角的粗线（对齐设计的「┌→」样式）
    final hi = Paint()
      ..color = AppColors.textTitle
      ..strokeWidth = 2.6
      ..strokeCap = StrokeCap.round
      ..style = PaintingStyle.stroke;
    final startX = px(11);
    canvas.drawCircle(Offset(startX, y), 5, Paint()..color = AppColors.textTitle);
    final path = Path()
      ..moveTo(startX, y)
      ..lineTo(startX, y - 22)
      ..lineTo(x1 - 4, y - 22);
    canvas.drawPath(path, hi);
    canvas.drawLine(Offset(x1 - 4, y - 22), Offset(x1 - 14, y - 28), hi);
    canvas.drawLine(Offset(x1 - 4, y - 22), Offset(x1 - 14, y - 16), hi);
  }

  @override
  bool shouldRepaint(covariant CustomPainter old) => false;
}

/// 第2页缩略：空白横线。
class _MiniLinesPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final line = Paint()
      ..color = AppColors.textHint.withValues(alpha: 0.35)
      ..strokeWidth = 1.4
      ..strokeCap = StrokeCap.round;
    final padX = size.width * 0.12;
    for (var i = 1; i <= 5; i++) {
      final y = size.height * (0.16 + i * 0.13);
      canvas.drawLine(Offset(padX, y), Offset(size.width - padX, y), line);
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter old) => false;
}
