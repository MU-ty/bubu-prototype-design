import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../app/tokens.dart';
import '../_shared/handwriting/handwriting_canvas.dart';
import '../_shared/handwriting/handwriting_controller.dart';
import '../_shared/handwriting/stroke.dart';

class NotesEditPage extends StatefulWidget {
  final String title;
  final VoidCallback? onBack;

  const NotesEditPage({super.key, this.title = '无标题的笔记本', this.onBack});

  @override
  State<NotesEditPage> createState() => _NotesEditPageState();
}

class _NotesEditPageState extends State<NotesEditPage> {
  static const _topBar = AppColors.brand;
  static const _topBarDark = Color(0xFF2456D8);
  static const _workspace = AppColors.pageBg;
  static const _paper = Color(0xFFFFFEFC);
  static const _dot = Color(0xFFD5D9E2);
  static const _selectedSurface = AppColors.brandSurface;
  static const _paperAspect = 1.32;
  static const _palette = [
    Color(0xFF1F2540),
    Color(0xFF2C6BFF),
    Color(0xFFE54D42),
    Color(0xFFF5EA55),
    Color(0xFF22C36C),
    Color(0xFF14B8A6),
  ];
  static const _widths = [2.2, 4.0, 6.8];

  late String _title = widget.title;
  final List<HandwritingController> _pages = [
    HandwritingController(color: _palette[0], width: _widths[1]),
  ];
  final List<List<_CanvasObject>> _objects = [[]];
  final Set<int> _bookmarks = {};
  final List<_AudioClip> _audioClips = [];
  final TextEditingController _searchController = TextEditingController();

  int _page = 0;
  _SidebarMode _sidebarMode = _SidebarMode.pages;
  _EditorTool _tool = _EditorTool.pen;
  _PaperStyle _paperStyle = _PaperStyle.dotted;
  bool _sidebarOpen = false;
  bool _searchOpen = false;
  bool _recording = false;
  bool _zoomWindowOpen = false;
  Duration _recordingElapsed = Duration.zero;
  Timer? _recordingTimer;
  int? _selectedObject;
  Offset? _laserPoint;
  Rect? _selectionRect;

  HandwritingController get _controller => _pages[_page];
  List<_CanvasObject> get _pageObjects => _objects[_page];

  bool get _objectToolActive {
    return switch (_tool) {
      _EditorTool.shape ||
      _EditorTool.lasso ||
      _EditorTool.element ||
      _EditorTool.image ||
      _EditorTool.keyboard ||
      _EditorTool.text ||
      _EditorTool.laser => true,
      _ => false,
    };
  }

  @override
  void dispose() {
    _recordingTimer?.cancel();
    _searchController.dispose();
    for (final controller in _pages) {
      controller.dispose();
    }
    super.dispose();
  }

  void _goBack(BuildContext context) {
    final onBack = widget.onBack;
    if (onBack != null) {
      onBack();
      return;
    }
    Navigator.of(context).maybePop();
  }

  void _selectTool(_EditorTool tool) {
    setState(() {
      _tool = tool;
      _selectedObject = null;
      if (tool != _EditorTool.lasso) _selectionRect = null;
      if (tool != _EditorTool.zoom) _zoomWindowOpen = false;
    });

    switch (tool) {
      case _EditorTool.pen:
        _controller.setTool(StrokeTool.pen);
      case _EditorTool.eraser:
        _controller.setTool(StrokeTool.eraser);
      case _EditorTool.highlighter:
        _controller
          ..setTool(StrokeTool.highlighter)
          ..setColor(const Color(0xFFF5EA55));
      case _EditorTool.zoom:
        setState(() => _zoomWindowOpen = true);
      case _EditorTool.shape:
      case _EditorTool.lasso:
      case _EditorTool.element:
      case _EditorTool.image:
      case _EditorTool.keyboard:
      case _EditorTool.text:
      case _EditorTool.laser:
        break;
    }
  }

  void _switchPage(int index) {
    if (index < 0 || index >= _pages.length || index == _page) return;
    final tool = _controller.tool;
    final color = _controller.color;
    final width = _controller.width;
    setState(() {
      _page = index;
      _selectedObject = null;
      _selectionRect = null;
      _laserPoint = null;
    });
    _controller
      ..setTool(tool)
      ..setColor(color)
      ..setWidth(width);
  }

  void _addPage() {
    setState(() {
      _pages.add(
        HandwritingController(
          color: _controller.color,
          width: _controller.width,
          tool: _controller.tool,
        ),
      );
      _objects.add([]);
      _page = _pages.length - 1;
      _selectedObject = null;
      _selectionRect = null;
    });
  }

  void _duplicatePage() {
    final sourceObjects = _pageObjects.map((item) => item.copy()).toList();
    setState(() {
      _pages.insert(
        _page + 1,
        HandwritingController(
          color: _controller.color,
          width: _controller.width,
          tool: _controller.tool,
        ),
      );
      _objects.insert(_page + 1, sourceObjects);
      _page += 1;
      _selectedObject = null;
    });
  }

  void _clearPage() {
    setState(() {
      _pageObjects.clear();
      _selectedObject = null;
      _selectionRect = null;
      _laserPoint = null;
    });
    _controller.clear();
  }

  void _toggleBookmark() {
    setState(() {
      if (_bookmarks.contains(_page)) {
        _bookmarks.remove(_page);
      } else {
        _bookmarks.add(_page);
      }
    });
  }

  void _toggleRecording() {
    if (_recording) {
      final elapsed = _recordingElapsed;
      _recordingTimer?.cancel();
      setState(() {
        _recording = false;
        _recordingElapsed = Duration.zero;
        _audioClips.add(
          _AudioClip(
            page: _page,
            duration: elapsed == Duration.zero
                ? const Duration(seconds: 1)
                : elapsed,
            createdAt: '刚刚',
          ),
        );
      });
      return;
    }

    _recordingTimer?.cancel();
    setState(() {
      _recording = true;
      _recordingElapsed = Duration.zero;
      _sidebarOpen = true;
      _sidebarMode = _SidebarMode.audio;
    });
    _recordingTimer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (!mounted) return;
      setState(() => _recordingElapsed += const Duration(seconds: 1));
    });
  }

  void _openSearch() {
    setState(() {
      _searchOpen = true;
      _sidebarOpen = false;
    });
  }

  void _renameNotebook() {
    final controller = TextEditingController(text: _title);
    showDialog<void>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('重命名笔记本'),
        content: TextField(
          controller: controller,
          autofocus: true,
          decoration: const InputDecoration(hintText: '笔记本名称'),
          textInputAction: TextInputAction.done,
          onSubmitted: (_) {
            final value = controller.text.trim();
            if (value.isNotEmpty) {
              setState(() => _title = value);
            }
            Navigator.of(context).pop();
          },
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(),
            child: const Text('取消'),
          ),
          FilledButton(
            onPressed: () {
              final value = controller.text.trim();
              if (value.isNotEmpty) {
                setState(() => _title = value);
              }
              Navigator.of(context).pop();
            },
            child: const Text('保存'),
          ),
        ],
      ),
    );
  }

  void _showNotebookMenu() {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      backgroundColor: Colors.white,
      builder: (context) => Padding(
        padding: const EdgeInsets.fromLTRB(18, 4, 18, 22),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            _sheetAction(Icons.drive_file_rename_outline_rounded, '重命名笔记本', () {
              Navigator.of(context).pop();
              _renameNotebook();
            }),
            _sheetAction(Icons.style_outlined, '切换纸张样式', () {
              Navigator.of(context).pop();
              _showPaperStyleSheet();
            }),
            _sheetAction(Icons.content_copy_rounded, '复制当前页面', () {
              Navigator.of(context).pop();
              _duplicatePage();
            }),
          ],
        ),
      ),
    );
  }

  void _showShareSheet() {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      backgroundColor: Colors.white,
      builder: (context) => Padding(
        padding: const EdgeInsets.fromLTRB(18, 4, 18, 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Align(
              alignment: Alignment.centerLeft,
              child: Text(
                '分享与导出',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900),
              ),
            ),
            const SizedBox(height: 12),
            _sheetAction(Icons.picture_as_pdf_rounded, '导出 PDF', () {
              Navigator.of(context).pop();
              _toast('已生成 PDF 导出任务');
            }),
            _sheetAction(Icons.image_outlined, '导出当前页图片', () {
              Navigator.of(context).pop();
              _toast('已生成当前页图片');
            }),
            _sheetAction(Icons.link_rounded, '复制分享链接', () {
              Navigator.of(context).pop();
              _toast('分享链接已复制');
            }),
          ],
        ),
      ),
    );
  }

  void _showAiSheet() {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      backgroundColor: Colors.white,
      builder: (context) => Padding(
        padding: const EdgeInsets.fromLTRB(18, 4, 18, 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Align(
              alignment: Alignment.centerLeft,
              child: Text(
                '智能工具',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900),
              ),
            ),
            const SizedBox(height: 12),
            _sheetAction(Icons.auto_fix_high_rounded, '整理当前页面', () {
              Navigator.of(context).pop();
              _addObject(
                _CanvasObject(
                  kind: _CanvasObjectKind.element,
                  position: const Offset(0.08, 0.08),
                  label: '已整理',
                  color: AppColors.brand,
                ),
              );
            }),
            _sheetAction(Icons.summarize_outlined, '生成本页摘要', () {
              Navigator.of(context).pop();
              _addObject(
                _CanvasObject(
                  kind: _CanvasObjectKind.text,
                  position: const Offset(0.10, 0.18),
                  label: '摘要：本页笔记已生成待完善。',
                  color: AppColors.brand,
                ),
              );
            }),
            _sheetAction(Icons.text_snippet_outlined, '手写转文本', () {
              Navigator.of(context).pop();
              _toast('已进入手写转文本模式');
            }),
          ],
        ),
      ),
    );
  }

  void _showMoreSheet() {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      backgroundColor: Colors.white,
      builder: (context) => Padding(
        padding: const EdgeInsets.fromLTRB(18, 4, 18, 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Align(
              alignment: Alignment.centerLeft,
              child: Text(
                '更多操作',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900),
              ),
            ),
            const SizedBox(height: 12),
            _sheetAction(Icons.style_outlined, '纸张样式', () {
              Navigator.of(context).pop();
              _showPaperStyleSheet();
            }),
            _sheetAction(Icons.content_copy_rounded, '复制当前页', () {
              Navigator.of(context).pop();
              _duplicatePage();
            }),
            _sheetAction(Icons.delete_outline_rounded, '清空当前页', () {
              Navigator.of(context).pop();
              _clearPage();
            }, danger: true),
          ],
        ),
      ),
    );
  }

  void _showPaperStyleSheet() {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      backgroundColor: Colors.white,
      builder: (context) => Padding(
        padding: const EdgeInsets.fromLTRB(18, 4, 18, 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            _styleAction(_PaperStyle.dotted, '点阵纸'),
            _styleAction(_PaperStyle.grid, '方格纸'),
            _styleAction(_PaperStyle.blank, '空白纸'),
          ],
        ),
      ),
    );
  }

  Widget _styleAction(_PaperStyle style, String label) {
    final selected = _paperStyle == style;
    return ListTile(
      onTap: () {
        setState(() => _paperStyle = style);
        Navigator.of(context).pop();
      },
      leading: Icon(
        selected
            ? Icons.radio_button_checked_rounded
            : Icons.radio_button_off_rounded,
        color: selected ? AppColors.brand : AppColors.textMuted,
      ),
      title: Text(label, style: const TextStyle(fontWeight: FontWeight.w800)),
    );
  }

  Widget _sheetAction(
    IconData icon,
    String label,
    VoidCallback onTap, {
    bool danger = false,
  }) {
    return ListTile(
      onTap: onTap,
      leading: Icon(icon, color: danger ? AppColors.danger : AppColors.brand),
      title: Text(
        label,
        style: TextStyle(
          fontWeight: FontWeight.w800,
          color: danger ? AppColors.danger : AppColors.textTitle,
        ),
      ),
    );
  }

  void _toast(String text) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(text), duration: const Duration(seconds: 1)),
    );
  }

  void _addObject(_CanvasObject object) {
    setState(() {
      _pageObjects.add(object);
      _selectedObject = _pageObjects.length - 1;
    });
  }

  void _handlePaperTap(TapDownDetails details, Size size) {
    final local = details.localPosition;
    final position = Offset(
      (local.dx / size.width).clamp(0.02, 0.88),
      (local.dy / size.height).clamp(0.02, 0.90),
    );

    switch (_tool) {
      case _EditorTool.shape:
        _addObject(
          _CanvasObject(
            kind: _CanvasObjectKind.shape,
            position: position,
            label: '',
            color: AppColors.brand,
          ),
        );
      case _EditorTool.lasso:
        setState(() {
          _selectionRect = Rect.fromLTWH(
            (position.dx - 0.09).clamp(0.0, 0.82),
            (position.dy - 0.06).clamp(0.0, 0.86),
            0.18,
            0.12,
          );
        });
      case _EditorTool.element:
        _addObject(
          _CanvasObject(
            kind: _CanvasObjectKind.element,
            position: position,
            label: '重点',
            color: AppColors.warning,
          ),
        );
      case _EditorTool.image:
        _addObject(
          _CanvasObject(
            kind: _CanvasObjectKind.image,
            position: position,
            label: '图片',
            color: AppColors.brandSoft,
          ),
        );
      case _EditorTool.keyboard:
      case _EditorTool.text:
        _addObject(
          _CanvasObject(
            kind: _CanvasObjectKind.text,
            position: position,
            label: '输入文字',
            color: AppColors.textTitle,
          ),
        );
      case _EditorTool.laser:
        setState(() => _laserPoint = position);
        Future.delayed(const Duration(milliseconds: 900), () {
          if (!mounted || _laserPoint != position) return;
          setState(() => _laserPoint = null);
        });
      case _EditorTool.pen:
      case _EditorTool.eraser:
      case _EditorTool.highlighter:
      case _EditorTool.zoom:
        break;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Material(
      color: _workspace,
      child: Stack(
        children: [
          Column(
            children: [
              _header(),
              _toolbar(),
              Expanded(
                child: Row(
                  children: [
                    if (_sidebarOpen) _sidebar(),
                    Expanded(child: _paperWorkspace()),
                  ],
                ),
              ),
            ],
          ),
          if (_searchOpen) _searchPanel(),
          if (_recording) _recordingPill(),
        ],
      ),
    );
  }

  Widget _header() {
    return AnimatedBuilder(
      animation: _controller,
      builder: (context, _) {
        return Container(
          height: 86,
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [_topBarDark, _topBar],
              begin: Alignment.centerLeft,
              end: Alignment.centerRight,
            ),
          ),
          child: Column(
            children: [
              SizedBox(
                height: 28,
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(16, 5, 16, 0),
                  child: Row(
                    children: [
                      const Text(
                        '21:41  6月2日周二',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 13,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const Spacer(),
                      Icon(
                        _recording
                            ? Icons.fiber_manual_record_rounded
                            : Icons.alarm_rounded,
                        size: 14,
                        color: _recording ? AppColors.danger : Colors.white,
                      ),
                      const SizedBox(width: 5),
                      Text(
                        _recording ? _formatDuration(_recordingElapsed) : '20%',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 13,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(width: 4),
                      const Icon(
                        Icons.battery_charging_full_rounded,
                        size: 19,
                        color: Colors.white,
                      ),
                    ],
                  ),
                ),
              ),
              SizedBox(
                height: 58,
                child: Row(
                  children: [
                    const SizedBox(width: 7),
                    _topIcon(
                      Icons.arrow_back_ios_new_rounded,
                      '返回主页',
                      () => _goBack(context),
                    ),
                    _topIcon(
                      Icons.grid_view_rounded,
                      '页面',
                      () => setState(() {
                        _sidebarOpen = !_sidebarOpen;
                        _sidebarMode = _SidebarMode.pages;
                      }),
                      selected:
                          _sidebarOpen && _sidebarMode == _SidebarMode.pages,
                    ),
                    _topIcon(Icons.search_rounded, '搜索', _openSearch),
                    _topIcon(Icons.ios_share_rounded, '分享', _showShareSheet),
                    _topIcon(
                      _recording
                          ? Icons.stop_circle_outlined
                          : Icons.keyboard_voice_outlined,
                      _recording ? '停止录音' : '录音',
                      _toggleRecording,
                      selected: _recording,
                    ),
                    const Spacer(),
                    Flexible(
                      flex: 0,
                      child: InkWell(
                        onTap: _showNotebookMenu,
                        borderRadius: BorderRadius.circular(10),
                        child: ConstrainedBox(
                          constraints: const BoxConstraints(maxWidth: 280),
                          child: Padding(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 10,
                              vertical: 8,
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Flexible(
                                  child: Text(
                                    _title,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    textAlign: TextAlign.center,
                                    style: const TextStyle(
                                      color: Colors.white,
                                      fontSize: 18,
                                      fontWeight: FontWeight.w900,
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 4),
                                const Icon(
                                  Icons.keyboard_arrow_down_rounded,
                                  size: 20,
                                  color: Colors.white,
                                ),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                    const Spacer(),
                    _topIcon(
                      Icons.undo_rounded,
                      '撤销',
                      _controller.canUndo ? _controller.undo : null,
                      enabled: _controller.canUndo,
                    ),
                    _topIcon(
                      Icons.redo_rounded,
                      '重做',
                      _controller.canRedo ? _controller.redo : null,
                      enabled: _controller.canRedo,
                    ),
                    _topIcon(
                      _bookmarks.contains(_page)
                          ? Icons.bookmark_rounded
                          : Icons.bookmark_border_rounded,
                      '书签',
                      _toggleBookmark,
                      selected: _bookmarks.contains(_page),
                    ),
                    _topIcon(Icons.note_add_outlined, '添加页面', _addPage),
                    _topIcon(
                      Icons.auto_fix_high_outlined,
                      '智能工具',
                      _showAiSheet,
                    ),
                    _topIcon(Icons.more_horiz_rounded, '更多', _showMoreSheet),
                    const SizedBox(width: 10),
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _toolbar() {
    return AnimatedBuilder(
      animation: _controller,
      builder: (context, _) {
        return Container(
          height: 52,
          decoration: const BoxDecoration(
            color: Colors.white,
            border: Border(bottom: BorderSide(color: AppColors.border)),
          ),
          child: Row(
            children: [
              SizedBox(width: _sidebarOpen ? 12 : 136),
              _toolIcon(
                icon: Icons.draw_outlined,
                tooltip: '缩放窗口',
                selected: _tool == _EditorTool.zoom,
                onTap: () => _selectTool(_EditorTool.zoom),
              ),
              _toolIcon(
                icon: Icons.edit_outlined,
                tooltip: '钢笔',
                selected: _tool == _EditorTool.pen,
                onTap: () => _selectTool(_EditorTool.pen),
              ),
              _toolIcon(
                icon: Icons.auto_fix_normal_outlined,
                tooltip: '橡皮',
                selected: _tool == _EditorTool.eraser,
                onTap: () => _selectTool(_EditorTool.eraser),
              ),
              _highlighterTool(),
              _toolIcon(
                icon: Icons.category_outlined,
                tooltip: '形状',
                selected: _tool == _EditorTool.shape,
                onTap: () => _selectTool(_EditorTool.shape),
              ),
              _toolIcon(
                icon: Icons.gesture_rounded,
                tooltip: '套索',
                selected: _tool == _EditorTool.lasso,
                onTap: () => _selectTool(_EditorTool.lasso),
              ),
              _toolIcon(
                icon: Icons.stars_outlined,
                tooltip: '元素',
                selected: _tool == _EditorTool.element,
                onTap: () => _selectTool(_EditorTool.element),
              ),
              _toolIcon(
                icon: Icons.image_outlined,
                tooltip: '图片',
                selected: _tool == _EditorTool.image,
                onTap: () => _selectTool(_EditorTool.image),
              ),
              _toolIcon(
                icon: Icons.keyboard_outlined,
                tooltip: '键盘',
                selected: _tool == _EditorTool.keyboard,
                onTap: () => _selectTool(_EditorTool.keyboard),
              ),
              _toolIcon(
                icon: Icons.text_fields_rounded,
                tooltip: '文本',
                selected: _tool == _EditorTool.text,
                onTap: () => _selectTool(_EditorTool.text),
              ),
              _toolIcon(
                icon: Icons.flashlight_on_outlined,
                tooltip: '激光笔',
                selected: _tool == _EditorTool.laser,
                onTap: () => _selectTool(_EditorTool.laser),
              ),
              const SizedBox(width: 6),
              for (final width in _widths) ...[
                _widthPreset(width),
                const SizedBox(width: 6),
              ],
              for (final color in _palette) ...[
                _colorPreset(color),
                const SizedBox(width: 8),
              ],
              _addColorPreset(),
              const Spacer(),
            ],
          ),
        );
      },
    );
  }

  Widget _paperWorkspace() {
    return LayoutBuilder(
      builder: (context, constraints) {
        final paperHeight = constraints.maxHeight;
        var paperWidth = paperHeight * _paperAspect;
        paperWidth = math.min(paperWidth, constraints.maxWidth - 48);
        final effectiveHeight = paperWidth / _paperAspect;

        return Container(
          color: _workspace,
          child: Center(
            child: Container(
              width: paperWidth,
              height: effectiveHeight,
              decoration: const BoxDecoration(
                color: _paper,
                boxShadow: [
                  BoxShadow(
                    color: Color(0x16000000),
                    blurRadius: 12,
                    offset: Offset(0, 2),
                  ),
                ],
              ),
              child: LayoutBuilder(
                builder: (context, paperConstraints) {
                  final paperSize = Size(
                    paperConstraints.maxWidth,
                    paperConstraints.maxHeight,
                  );
                  return Stack(
                    children: [
                      Positioned.fill(
                        child: CustomPaint(
                          painter: _PaperPainter(style: _paperStyle),
                        ),
                      ),
                      Positioned.fill(
                        child: HandwritingCanvas(
                          key: ValueKey(_page),
                          controller: _controller,
                          background: Colors.transparent,
                        ),
                      ),
                      Positioned.fill(
                        child: _ObjectsLayer(
                          objects: _pageObjects,
                          selected: _selectedObject,
                          onSelect: (index) =>
                              setState(() => _selectedObject = index),
                        ),
                      ),
                      if (_selectionRect != null)
                        Positioned.fill(
                          child: CustomPaint(
                            painter: _SelectionPainter(rect: _selectionRect!),
                          ),
                        ),
                      if (_laserPoint != null)
                        Positioned.fill(
                          child: CustomPaint(
                            painter: _LaserPainter(point: _laserPoint!),
                          ),
                        ),
                      if (_zoomWindowOpen) _zoomWindow(),
                      if (_objectToolActive)
                        Positioned.fill(
                          child: GestureDetector(
                            behavior: HitTestBehavior.translucent,
                            onTapDown: (details) =>
                                _handlePaperTap(details, paperSize),
                          ),
                        ),
                    ],
                  );
                },
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _zoomWindow() {
    return Positioned(
      left: 44,
      bottom: 36,
      child: Container(
        width: 210,
        height: 76,
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(
          color: Colors.white.withValues(alpha: 0.96),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: AppColors.brand, width: 1.5),
          boxShadow: AppShadows.float,
        ),
        child: Row(
          children: [
            Container(
              width: 52,
              height: 52,
              decoration: BoxDecoration(
                color: AppColors.brandSurface,
                borderRadius: BorderRadius.circular(10),
              ),
              child: const Icon(Icons.draw_outlined, color: AppColors.brand),
            ),
            const SizedBox(width: 10),
            const Expanded(
              child: Text(
                '缩放书写区已开启\n在纸面任意位置落笔',
                style: TextStyle(
                  fontSize: 12,
                  height: 1.25,
                  fontWeight: FontWeight.w800,
                  color: AppColors.textBody,
                ),
              ),
            ),
            InkWell(
              onTap: () => setState(() => _zoomWindowOpen = false),
              child: const Icon(Icons.close_rounded, size: 18),
            ),
          ],
        ),
      ),
    );
  }

  Widget _sidebar() {
    final mode = _sidebarMode;
    return Container(
      width: 152,
      decoration: const BoxDecoration(
        color: Color(0xFFF7F9FD),
        border: Border(right: BorderSide(color: AppColors.border)),
      ),
      child: Column(
        children: [
          SizedBox(
            height: 42,
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                _sideModeIcon(
                  Icons.insert_drive_file_outlined,
                  _SidebarMode.pages,
                ),
                _sideModeIcon(
                  Icons.bookmark_border_rounded,
                  _SidebarMode.bookmarks,
                ),
                _sideModeIcon(Icons.mic_none_rounded, _SidebarMode.audio),
              ],
            ),
          ),
          Expanded(
            child: switch (mode) {
              _SidebarMode.pages => _pageList(),
              _SidebarMode.bookmarks => _bookmarkList(),
              _SidebarMode.audio => _audioList(),
            },
          ),
        ],
      ),
    );
  }

  Widget _pageList() {
    return ListView.separated(
      padding: const EdgeInsets.fromLTRB(14, 8, 14, 12),
      itemCount: _pages.length,
      separatorBuilder: (_, separatorIndex) => const SizedBox(height: 14),
      itemBuilder: (context, index) => _thumbnail(index),
    );
  }

  Widget _bookmarkList() {
    if (_bookmarks.isEmpty) {
      return _emptySidebar('暂无书签');
    }
    final pages = _bookmarks.toList()..sort();
    return ListView.separated(
      padding: const EdgeInsets.fromLTRB(14, 8, 14, 12),
      itemCount: pages.length,
      separatorBuilder: (_, separatorIndex) => const SizedBox(height: 12),
      itemBuilder: (context, index) {
        final page = pages[index];
        return InkWell(
          onTap: () => _switchPage(page),
          borderRadius: BorderRadius.circular(12),
          child: Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: AppColors.border),
            ),
            child: Row(
              children: [
                const Icon(
                  Icons.bookmark_rounded,
                  size: 18,
                  color: AppColors.brand,
                ),
                const SizedBox(width: 8),
                Text(
                  '第 ${page + 1} 页',
                  style: const TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w900,
                    color: AppColors.textTitle,
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _audioList() {
    if (_audioClips.isEmpty && !_recording) {
      return _emptySidebar('暂无录音');
    }
    return ListView(
      padding: const EdgeInsets.fromLTRB(14, 8, 14, 12),
      children: [
        if (_recording)
          _audioTile(
            page: _page,
            duration: _recordingElapsed,
            createdAt: '录音中',
            active: true,
          ),
        for (final clip in _audioClips)
          _audioTile(
            page: clip.page,
            duration: clip.duration,
            createdAt: clip.createdAt,
          ),
      ],
    );
  }

  Widget _audioTile({
    required int page,
    required Duration duration,
    required String createdAt,
    bool active = false,
  }) {
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: active ? AppColors.brandSurface : Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: active ? AppColors.brand : AppColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(
                active
                    ? Icons.fiber_manual_record_rounded
                    : Icons.play_circle_outline_rounded,
                size: 18,
                color: active ? AppColors.danger : AppColors.brand,
              ),
              const SizedBox(width: 7),
              Text(
                _formatDuration(duration),
                style: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w900,
                ),
              ),
            ],
          ),
          const SizedBox(height: 5),
          Text(
            '第 ${page + 1} 页 · $createdAt',
            style: const TextStyle(fontSize: 11, color: AppColors.textMuted),
          ),
        ],
      ),
    );
  }

  Widget _emptySidebar(String text) {
    return Center(
      child: Text(
        text,
        style: const TextStyle(
          fontSize: 13,
          color: AppColors.textMuted,
          fontWeight: FontWeight.w800,
        ),
      ),
    );
  }

  Widget _thumbnail(int index) {
    final selected = index == _page;
    return InkWell(
      onTap: () => _switchPage(index),
      child: Column(
        children: [
          Container(
            height: 116,
            decoration: BoxDecoration(
              color: _paper,
              border: Border.all(
                color: selected ? AppColors.brand : AppColors.borderStrong,
                width: selected ? 2 : 1,
              ),
              borderRadius: BorderRadius.circular(4),
              boxShadow: selected ? AppShadows.control : null,
            ),
            child: Stack(
              children: [
                Positioned.fill(
                  child: CustomPaint(
                    painter: _PaperPainter(style: _paperStyle, mini: true),
                  ),
                ),
                if (_bookmarks.contains(index))
                  const Positioned(
                    right: 6,
                    top: 5,
                    child: Icon(
                      Icons.bookmark_rounded,
                      size: 14,
                      color: AppColors.brand,
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 5),
          Text(
            '${index + 1}',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w900,
              color: selected ? AppColors.brand : AppColors.textMuted,
            ),
          ),
        ],
      ),
    );
  }

  Widget _searchPanel() {
    final query = _searchController.text.trim();
    final textResults = <String>[
      if (_title.contains(query) || query.isEmpty) '笔记本：$_title',
      for (final page in _bookmarks)
        if (query.isEmpty || '书签'.contains(query)) '书签：第 ${page + 1} 页',
      for (final clip in _audioClips)
        if (query.isEmpty || '录音'.contains(query)) '录音：第 ${clip.page + 1} 页',
      for (var pageIndex = 0; pageIndex < _objects.length; pageIndex++)
        for (final object in _objects[pageIndex])
          if (object.label.contains(query) && object.label.isNotEmpty)
            '第 ${pageIndex + 1} 页：${object.label}',
    ];

    return Positioned(
      left: 172,
      top: 98,
      width: 360,
      child: Material(
        color: Colors.transparent,
        child: Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: AppColors.border),
            boxShadow: AppShadows.float,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                children: [
                  const Icon(Icons.search_rounded, color: AppColors.brand),
                  const SizedBox(width: 8),
                  Expanded(
                    child: TextField(
                      controller: _searchController,
                      autofocus: true,
                      onChanged: (_) => setState(() {}),
                      decoration: const InputDecoration(
                        hintText: '搜索笔记、书签、录音',
                        border: InputBorder.none,
                        isDense: true,
                      ),
                    ),
                  ),
                  IconButton(
                    onPressed: () => setState(() => _searchOpen = false),
                    icon: const Icon(Icons.close_rounded),
                  ),
                ],
              ),
              const Divider(height: 18),
              if (textResults.isEmpty)
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 18),
                  child: Text(
                    '没有匹配结果',
                    style: TextStyle(color: AppColors.textMuted),
                  ),
                )
              else
                for (final result in textResults.take(5))
                  ListTile(
                    dense: true,
                    leading: const Icon(
                      Icons.article_outlined,
                      color: AppColors.brand,
                    ),
                    title: Text(
                      result,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _recordingPill() {
    return Positioned(
      right: 22,
      top: 96,
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: _toggleRecording,
          borderRadius: BorderRadius.circular(999),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 9),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(999),
              border: Border.all(
                color: AppColors.danger.withValues(alpha: 0.45),
              ),
              boxShadow: AppShadows.control,
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Icon(
                  Icons.fiber_manual_record_rounded,
                  size: 14,
                  color: AppColors.danger,
                ),
                const SizedBox(width: 7),
                Text(
                  _formatDuration(_recordingElapsed),
                  style: const TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w900,
                    color: AppColors.textTitle,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _topIcon(
    IconData icon,
    String tooltip,
    VoidCallback? onTap, {
    bool enabled = true,
    bool selected = false,
  }) {
    return Tooltip(
      message: tooltip,
      child: InkResponse(
        onTap: enabled ? onTap : null,
        radius: 22,
        child: Container(
          width: 44,
          height: 48,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: selected
                ? Colors.white.withValues(alpha: 0.18)
                : Colors.transparent,
            borderRadius: BorderRadius.circular(12),
          ),
          child: Icon(
            icon,
            size: 24,
            color: enabled
                ? Colors.white
                : Colors.white.withValues(alpha: 0.45),
          ),
        ),
      ),
    );
  }

  Widget _toolIcon({
    required IconData icon,
    required String tooltip,
    required VoidCallback onTap,
    bool selected = false,
  }) {
    return Tooltip(
      message: tooltip,
      child: InkResponse(
        onTap: onTap,
        radius: 22,
        child: Container(
          width: 41,
          height: 41,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: selected ? _selectedSurface : Colors.transparent,
            borderRadius: BorderRadius.circular(9),
            border: selected
                ? Border.all(color: AppColors.brand, width: 1.2)
                : null,
          ),
          child: Icon(
            icon,
            size: 25,
            color: selected ? AppColors.brand : AppColors.textTitle,
          ),
        ),
      ),
    );
  }

  Widget _highlighterTool() {
    final selected = _tool == _EditorTool.highlighter;
    return Tooltip(
      message: '荧光笔',
      child: InkResponse(
        onTap: () => _selectTool(_EditorTool.highlighter),
        radius: 22,
        child: Container(
          width: 41,
          height: 41,
          decoration: BoxDecoration(
            color: selected ? _selectedSurface : Colors.transparent,
            borderRadius: BorderRadius.circular(9),
            border: selected
                ? Border.all(color: AppColors.brand, width: 1.2)
                : null,
          ),
          child: Stack(
            alignment: Alignment.center,
            children: [
              Transform.rotate(
                angle: -0.55,
                child: Icon(
                  Icons.edit_rounded,
                  size: 27,
                  color: selected ? AppColors.brand : AppColors.textTitle,
                ),
              ),
              Positioned(
                bottom: 7,
                child: Container(
                  width: 24,
                  height: 5,
                  decoration: BoxDecoration(
                    color: const Color(0xFFF5EA55),
                    borderRadius: BorderRadius.circular(999),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _widthPreset(double width) {
    final selected =
        _controller.width == width && _controller.tool != StrokeTool.eraser;
    return InkResponse(
      onTap: () {
        _controller.setWidth(width);
        if (_tool == _EditorTool.eraser) _selectTool(_EditorTool.pen);
      },
      radius: 19,
      child: Container(
        width: 38,
        height: 38,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: selected ? _selectedSurface : Colors.transparent,
          borderRadius: BorderRadius.circular(9),
        ),
        child: Container(
          width: 9 + width * 2.3,
          height: 9 + width * 2.3,
          decoration: BoxDecoration(
            color: _controller.color,
            shape: BoxShape.circle,
            border: selected ? Border.all(color: Colors.white, width: 2) : null,
          ),
        ),
      ),
    );
  }

  Widget _colorPreset(Color color) {
    final selected =
        _controller.color == color && _controller.tool != StrokeTool.eraser;
    return InkResponse(
      onTap: () {
        _controller.setColor(color);
        if (_tool == _EditorTool.eraser) _selectTool(_EditorTool.pen);
      },
      radius: 18,
      child: Container(
        width: 31,
        height: 31,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: selected ? _selectedSurface : Colors.transparent,
          shape: BoxShape.circle,
        ),
        child: Container(
          width: 24,
          height: 24,
          decoration: BoxDecoration(
            color: color,
            shape: BoxShape.circle,
            border: Border.all(color: Colors.white, width: 2),
          ),
          child: color == const Color(0xFFF5EA55)
              ? const Icon(
                  Icons.keyboard_arrow_down_rounded,
                  size: 14,
                  color: Colors.white,
                )
              : null,
        ),
      ),
    );
  }

  Widget _addColorPreset() {
    return InkResponse(
      onTap: () => _showColorPicker(),
      radius: 18,
      child: SizedBox(
        width: 32,
        height: 32,
        child: Stack(
          children: [
            Center(
              child: Container(
                width: 26,
                height: 26,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  border: Border.all(color: AppColors.brand, width: 1.6),
                ),
              ),
            ),
            Positioned(
              right: 0,
              top: 0,
              child: Container(
                width: 15,
                height: 15,
                decoration: const BoxDecoration(
                  color: AppColors.brand,
                  shape: BoxShape.circle,
                ),
                child: const Icon(
                  Icons.add_rounded,
                  size: 13,
                  color: Colors.white,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  void _showColorPicker() {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      backgroundColor: Colors.white,
      builder: (context) => Padding(
        padding: const EdgeInsets.fromLTRB(18, 4, 18, 24),
        child: Wrap(
          spacing: 12,
          runSpacing: 12,
          children: [
            for (final color in const [
              AppColors.brand,
              AppColors.subjectPurple,
              AppColors.subjectOrange,
              AppColors.danger,
              AppColors.success,
              AppColors.subjectTeal,
            ])
              InkWell(
                onTap: () {
                  _controller.setColor(color);
                  Navigator.of(context).pop();
                },
                borderRadius: BorderRadius.circular(999),
                child: Container(
                  width: 44,
                  height: 44,
                  decoration: BoxDecoration(
                    color: color,
                    shape: BoxShape.circle,
                    border: Border.all(color: Colors.white, width: 3),
                    boxShadow: AppShadows.control,
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _sideModeIcon(IconData icon, _SidebarMode mode) {
    final selected = _sidebarMode == mode;
    return InkWell(
      onTap: () => setState(() => _sidebarMode = mode),
      borderRadius: BorderRadius.circular(8),
      child: Container(
        width: 36,
        height: 32,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: selected ? Colors.white : Colors.transparent,
          borderRadius: BorderRadius.circular(8),
          border: selected ? Border.all(color: AppColors.border) : null,
        ),
        child: Icon(
          icon,
          size: 19,
          color: selected ? AppColors.brand : AppColors.textMuted,
        ),
      ),
    );
  }

  String _formatDuration(Duration duration) {
    final minutes = duration.inMinutes.remainder(60).toString().padLeft(2, '0');
    final seconds = duration.inSeconds.remainder(60).toString().padLeft(2, '0');
    return '$minutes:$seconds';
  }
}

enum _EditorTool {
  zoom,
  pen,
  eraser,
  highlighter,
  shape,
  lasso,
  element,
  image,
  keyboard,
  text,
  laser,
}

enum _SidebarMode { pages, bookmarks, audio }

enum _PaperStyle { dotted, grid, blank }

enum _CanvasObjectKind { shape, element, image, text }

class _AudioClip {
  final int page;
  final Duration duration;
  final String createdAt;

  const _AudioClip({
    required this.page,
    required this.duration,
    required this.createdAt,
  });
}

class _CanvasObject {
  final _CanvasObjectKind kind;
  final Offset position;
  final String label;
  final Color color;

  const _CanvasObject({
    required this.kind,
    required this.position,
    required this.label,
    required this.color,
  });

  _CanvasObject copy() => _CanvasObject(
    kind: kind,
    position: position + const Offset(0.03, 0.03),
    label: label,
    color: color,
  );
}

class _ObjectsLayer extends StatelessWidget {
  final List<_CanvasObject> objects;
  final int? selected;
  final ValueChanged<int> onSelect;

  const _ObjectsLayer({
    required this.objects,
    required this.selected,
    required this.onSelect,
  });

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        final size = Size(constraints.maxWidth, constraints.maxHeight);
        return Stack(
          children: [
            for (var i = 0; i < objects.length; i++)
              Positioned(
                left: objects[i].position.dx * size.width,
                top: objects[i].position.dy * size.height,
                child: _CanvasObjectWidget(
                  object: objects[i],
                  selected: selected == i,
                  onTap: () => onSelect(i),
                ),
              ),
          ],
        );
      },
    );
  }
}

class _CanvasObjectWidget extends StatelessWidget {
  final _CanvasObject object;
  final bool selected;
  final VoidCallback onTap;

  const _CanvasObjectWidget({
    required this.object,
    required this.selected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final child = switch (object.kind) {
      _CanvasObjectKind.shape => Container(
        width: 118,
        height: 64,
        decoration: BoxDecoration(
          color: object.color.withValues(alpha: 0.08),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: object.color, width: 2),
        ),
      ),
      _CanvasObjectKind.element => Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        decoration: BoxDecoration(
          color: object.color.withValues(alpha: 0.18),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: object.color.withValues(alpha: 0.55)),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.stars_rounded, color: object.color, size: 18),
            const SizedBox(width: 6),
            Text(
              object.label,
              style: const TextStyle(
                fontSize: 14,
                fontWeight: FontWeight.w900,
                color: AppColors.textTitle,
              ),
            ),
          ],
        ),
      ),
      _CanvasObjectKind.image => Container(
        width: 136,
        height: 92,
        decoration: BoxDecoration(
          color: AppColors.brandSurface,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: AppColors.brand.withValues(alpha: 0.5)),
        ),
        child: const Center(
          child: Icon(Icons.image_outlined, size: 32, color: AppColors.brand),
        ),
      ),
      _CanvasObjectKind.text => Container(
        constraints: const BoxConstraints(maxWidth: 260),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
        decoration: BoxDecoration(
          color: Colors.white.withValues(alpha: 0.86),
          borderRadius: BorderRadius.circular(8),
          border: Border.all(color: AppColors.borderStrong),
        ),
        child: Text(
          object.label,
          style: TextStyle(
            fontSize: 18,
            fontWeight: FontWeight.w700,
            color: object.color,
          ),
        ),
      ),
    };

    return GestureDetector(
      onTap: onTap,
      child: DecoratedBox(
        decoration: selected
            ? BoxDecoration(
                border: Border.all(color: AppColors.brand, width: 2),
                borderRadius: BorderRadius.circular(14),
              )
            : const BoxDecoration(),
        child: child,
      ),
    );
  }
}

class _PaperPainter extends CustomPainter {
  final _PaperStyle style;
  final bool mini;

  const _PaperPainter({required this.style, this.mini = false});

  @override
  void paint(Canvas canvas, Size size) {
    canvas.drawRect(
      Offset.zero & size,
      Paint()..color = const Color(0xFFFFFEFC),
    );
    switch (style) {
      case _PaperStyle.dotted:
        _paintDots(canvas, size);
      case _PaperStyle.grid:
        _paintGrid(canvas, size);
      case _PaperStyle.blank:
        break;
    }
  }

  void _paintDots(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = mini ? const Color(0xFFC9D2E3) : _NotesEditPageState._dot
      ..style = PaintingStyle.fill;
    final step = mini ? 12.0 : 22.0;
    final radius = mini ? 0.75 : 1.05;
    for (double y = step; y < size.height; y += step) {
      for (double x = step; x < size.width; x += step) {
        canvas.drawCircle(Offset(x, y), radius, paint);
      }
    }
  }

  void _paintGrid(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = const Color(0xFFE4EAF4)
      ..strokeWidth = mini ? 0.7 : 1.0;
    final step = mini ? 12.0 : 24.0;
    for (double y = step; y < size.height; y += step) {
      canvas.drawLine(Offset(0, y), Offset(size.width, y), paint);
    }
    for (double x = step; x < size.width; x += step) {
      canvas.drawLine(Offset(x, 0), Offset(x, size.height), paint);
    }
  }

  @override
  bool shouldRepaint(covariant _PaperPainter oldDelegate) {
    return oldDelegate.style != style || oldDelegate.mini != mini;
  }
}

class _SelectionPainter extends CustomPainter {
  final Rect rect;

  const _SelectionPainter({required this.rect});

  @override
  void paint(Canvas canvas, Size size) {
    final actual = Rect.fromLTWH(
      rect.left * size.width,
      rect.top * size.height,
      rect.width * size.width,
      rect.height * size.height,
    );
    final paint = Paint()
      ..color = AppColors.brand
      ..strokeWidth = 2
      ..style = PaintingStyle.stroke;
    canvas.drawRRect(
      RRect.fromRectAndRadius(actual, const Radius.circular(12)),
      paint,
    );
  }

  @override
  bool shouldRepaint(covariant _SelectionPainter oldDelegate) {
    return oldDelegate.rect != rect;
  }
}

class _LaserPainter extends CustomPainter {
  final Offset point;

  const _LaserPainter({required this.point});

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(point.dx * size.width, point.dy * size.height);
    canvas.drawCircle(
      center,
      18,
      Paint()..color = AppColors.danger.withValues(alpha: 0.14),
    );
    canvas.drawCircle(center, 6, Paint()..color = AppColors.danger);
  }

  @override
  bool shouldRepaint(covariant _LaserPainter oldDelegate) {
    return oldDelegate.point != point;
  }
}
