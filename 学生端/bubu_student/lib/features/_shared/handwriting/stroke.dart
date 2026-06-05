import 'package:flutter/material.dart';

/// 笔种类。复用自电子课本阅读器的笔迹引擎，扩展荧光笔。
enum StrokeTool { pen, highlighter, eraser }

/// 归一化笔迹点：x/y 为 0~1 相对画布尺寸的比例，pressure 为压感（0~1）。
/// 归一化保证画布缩放/不同尺寸下笔迹位置一致。
class StrokePoint {
  final double x;
  final double y;
  final double pressure;

  const StrokePoint(this.x, this.y, {this.pressure = 1.0});

  Offset toOffset(Size size) => Offset(x * size.width, y * size.height);
}

/// 一笔（一次落笔到抬笔之间的连续轨迹）。
class Stroke {
  final List<StrokePoint> points;
  final Color color;
  final double width;
  final StrokeTool tool;

  const Stroke({
    required this.points,
    required this.color,
    required this.width,
    this.tool = StrokeTool.pen,
  });

  /// 荧光笔半透明、加粗。
  double get effectiveWidth => tool == StrokeTool.highlighter ? width * 3 : width;
  Color get effectiveColor =>
      tool == StrokeTool.highlighter ? color.withValues(alpha: 0.32) : color;

  Stroke copyWith({List<StrokePoint>? points}) => Stroke(
    points: points ?? this.points,
    color: color,
    width: width,
    tool: tool,
  );
}
