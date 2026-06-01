import 'package:flutter/material.dart';

import 'stroke.dart';

/// 手写画布控制器：持有笔迹、当前工具/颜色/粗细、撤销重做栈。
///
/// 设计参考电子课本阅读器既有笔迹引擎（按页存储 + 撤销栈 + 阈值擦除），
/// 这里简化为「单画布」版本，供随堂练 / 作业手写题 / 草稿区复用。
class HandwritingController extends ChangeNotifier {
  HandwritingController({
    this.color = const Color(0xFF2C6BFF),
    this.width = 3.0,
    this.tool = StrokeTool.pen,
  });

  final List<Stroke> _strokes = [];
  final List<Stroke> _redoStack = [];

  StrokeTool tool;
  Color color;
  double width;

  /// 可选颜色 / 粗细（与电子课本保持一致）。
  static const List<Color> palette = [
    Color(0xFF2C6BFF),
    Color(0xFFE54D42),
    Color(0xFF23C06B),
    Color(0xFFF5943A),
    Color(0xFF9D5AF5),
    Color(0xFF1F2540),
  ];
  static const List<double> widthOptions = [2.0, 4.0, 8.0];

  List<Stroke> get strokes => List.unmodifiable(_strokes);
  bool get canUndo => _strokes.isNotEmpty;
  bool get canRedo => _redoStack.isNotEmpty;
  bool get isEmpty => _strokes.isEmpty;
  bool get eraserMode => tool == StrokeTool.eraser;

  void setTool(StrokeTool value) {
    if (tool == value) return;
    tool = value;
    notifyListeners();
  }

  void setColor(Color value) {
    color = value;
    if (tool == StrokeTool.eraser) tool = StrokeTool.pen;
    notifyListeners();
  }

  void setWidth(double value) {
    width = value;
    notifyListeners();
  }

  /// 提交一笔（画布在抬笔时调用）。
  void commitStroke(Stroke stroke) {
    if (stroke.points.isEmpty) return;
    _strokes.add(stroke);
    _redoStack.clear();
    notifyListeners();
  }

  /// 橡皮：移除触点附近 threshold 内的整笔。
  bool eraseAt(StrokePoint point, Size size, {double threshold = 22}) {
    if (_strokes.isEmpty) return false;
    final target = point.toOffset(size);
    bool removed = false;
    for (int i = _strokes.length - 1; i >= 0; i--) {
      for (final p in _strokes[i].points) {
        if ((p.toOffset(size) - target).distance < threshold) {
          _redoStack.add(_strokes.removeAt(i));
          removed = true;
          break;
        }
      }
    }
    if (removed) notifyListeners();
    return removed;
  }

  void undo() {
    if (_strokes.isEmpty) return;
    _redoStack.add(_strokes.removeLast());
    notifyListeners();
  }

  void redo() {
    if (_redoStack.isEmpty) return;
    _strokes.add(_redoStack.removeLast());
    notifyListeners();
  }

  void clear() {
    if (_strokes.isEmpty) return;
    _strokes.clear();
    _redoStack.clear();
    notifyListeners();
  }

  /// 载入既有笔迹（从草稿/暂存恢复）。
  void load(List<Stroke> strokes) {
    _strokes
      ..clear()
      ..addAll(strokes);
    _redoStack.clear();
    notifyListeners();
  }
}
