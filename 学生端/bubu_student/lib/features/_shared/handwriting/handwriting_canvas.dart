import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';

import 'handwriting_controller.dart';
import 'stroke.dart';

/// 通用单画布手写组件：笔 / 荧光笔 / 橡皮 + 压感绘制 + 撤销重做（经控制器）。
///
/// 复用电子课本阅读器的压感笔迹算法（归一化坐标 + 按压宽度），
/// 供随堂练过程题、作业手写题、草稿区共用。工具/颜色/粗细由外部
/// [HandwritingController] 驱动，方便配合左侧浮动工具栏。
class HandwritingCanvas extends StatefulWidget {
  final HandwritingController controller;
  final Color background;
  final bool showGrid;
  final BorderRadius? borderRadius;

  /// 传入后可用 [captureHandwritingPng] 导出位图（提交时存笔迹图）。
  final GlobalKey? repaintKey;

  const HandwritingCanvas({
    super.key,
    required this.controller,
    this.background = Colors.white,
    this.showGrid = false,
    this.borderRadius,
    this.repaintKey,
  });

  @override
  State<HandwritingCanvas> createState() => _HandwritingCanvasState();
}

class _HandwritingCanvasState extends State<HandwritingCanvas> {
  List<StrokePoint> _current = [];
  Size _size = Size.zero;

  HandwritingController get _c => widget.controller;

  StrokePoint _normalize(Offset local) {
    if (_size.width <= 0 || _size.height <= 0) {
      return const StrokePoint(0, 0);
    }
    return StrokePoint(
      (local.dx / _size.width).clamp(0.0, 1.0),
      (local.dy / _size.height).clamp(0.0, 1.0),
    );
  }

  void _onStart(Offset local) {
    final point = _normalize(local);
    if (_c.eraserMode) {
      _c.eraseAt(point, _size);
      return;
    }
    setState(() => _current = [point]);
  }

  void _onUpdate(Offset local) {
    final point = _normalize(local);
    if (_c.eraserMode) {
      _c.eraseAt(point, _size);
      return;
    }
    setState(() => _current.add(point));
  }

  void _onEnd() {
    if (_c.eraserMode || _current.isEmpty) {
      _current = [];
      return;
    }
    _c.commitStroke(
      Stroke(
        points: List.of(_current),
        color: _c.color,
        width: _c.width,
        tool: _c.tool,
      ),
    );
    setState(() => _current = []);
  }

  @override
  Widget build(BuildContext context) {
    final canvas = LayoutBuilder(
      builder: (context, constraints) {
        _size = Size(constraints.maxWidth, constraints.maxHeight);
        return GestureDetector(
          behavior: HitTestBehavior.opaque,
          onPanStart: (d) => _onStart(d.localPosition),
          onPanUpdate: (d) => _onUpdate(d.localPosition),
          onPanEnd: (_) => _onEnd(),
          child: AnimatedBuilder(
            animation: _c,
            builder: (context, _) {
              return CustomPaint(
                size: Size.infinite,
                painter: _StrokePainter(
                  strokes: _c.strokes,
                  current: _current,
                  currentColor: _c.color,
                  currentWidth: _c.width,
                  currentTool: _c.tool,
                  background: widget.background,
                  showGrid: widget.showGrid,
                ),
              );
            },
          ),
        );
      },
    );

    final clipped = ClipRRect(
      borderRadius: widget.borderRadius ?? BorderRadius.zero,
      child: canvas,
    );

    if (widget.repaintKey != null) {
      return RepaintBoundary(key: widget.repaintKey, child: clipped);
    }
    return clipped;
  }
}

/// 导出画布为 PNG 字节（提交手写题时调用）。
Future<ui.Image?> captureHandwritingImage(GlobalKey key) async {
  final boundary =
      key.currentContext?.findRenderObject() as RenderRepaintBoundary?;
  if (boundary == null) return null;
  return boundary.toImage(pixelRatio: 2.0);
}

class _StrokePainter extends CustomPainter {
  final List<Stroke> strokes;
  final List<StrokePoint> current;
  final Color currentColor;
  final double currentWidth;
  final StrokeTool currentTool;
  final Color background;
  final bool showGrid;

  _StrokePainter({
    required this.strokes,
    required this.current,
    required this.currentColor,
    required this.currentWidth,
    required this.currentTool,
    required this.background,
    required this.showGrid,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final bgPaint = Paint()..color = background;
    canvas.drawRect(Offset.zero & size, bgPaint);
    if (showGrid) _paintGrid(canvas, size);

    for (final s in strokes) {
      _drawStroke(canvas, size, s.points, s.effectiveColor, s.effectiveWidth);
    }
    if (current.isNotEmpty) {
      final isHl = currentTool == StrokeTool.highlighter;
      _drawStroke(
        canvas,
        size,
        current,
        isHl ? currentColor.withValues(alpha: 0.32) : currentColor,
        isHl ? currentWidth * 3 : currentWidth,
      );
    }
  }

  void _paintGrid(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = const Color(0xFFE9EDF4)
      ..strokeWidth = 1;
    const step = 28.0;
    for (double x = step; x < size.width; x += step) {
      canvas.drawLine(Offset(x, 0), Offset(x, size.height), paint);
    }
    for (double y = step; y < size.height; y += step) {
      canvas.drawLine(Offset(0, y), Offset(size.width, y), paint);
    }
  }

  void _drawStroke(
    Canvas canvas,
    Size size,
    List<StrokePoint> points,
    Color color,
    double width,
  ) {
    if (points.isEmpty) return;
    final baseWidth =
        width * (size.shortestSide / 720).clamp(0.75, 1.6).toDouble();
    final paint = Paint()
      ..color = color
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round
      ..style = PaintingStyle.stroke;
    if (points.length == 1) {
      paint.style = PaintingStyle.fill;
      canvas.drawCircle(points.first.toOffset(size), baseWidth / 2, paint);
      return;
    }
    for (var i = 0; i < points.length - 1; i++) {
      final a = points[i];
      final b = points[i + 1];
      paint.strokeWidth =
          baseWidth * (0.55 + ((a.pressure + b.pressure) / 2).clamp(0.0, 1.0) * 0.65);
      canvas.drawLine(a.toOffset(size), b.toOffset(size), paint);
    }
  }

  @override
  bool shouldRepaint(covariant _StrokePainter old) => true;
}
