import 'package:flutter/material.dart';

import '../../app/tokens.dart';
import '../../core/api/api_config.dart';
import '../../core/student_session.dart';
import '../../core/widgets/motion.dart';
import '../../data/whiteboard_signal_bridge.dart';
import '../notes/notes_overview_page.dart';
import 'courseware_api_mapper.dart';

class CoursewarePage extends StatefulWidget {
  const CoursewarePage({super.key});

  @override
  State<CoursewarePage> createState() => _CoursewarePageState();
}

class _CoursewarePageState extends State<CoursewarePage> {
  int _selectedIndex = 0;
  double _zoom = 0.92;
  bool _notePanelOpen = true;
  bool _fullScreen = false;
  bool _loading = false;
  String? _coursewareId;
  String _coursewareTitle = '课件播放';
  String _coursewareSubject = '数学';
  _CoursewareTool _tool = _CoursewareTool.none;
  String? _toast;
  Rect? _selectionRect;
  Offset? _selectionStart;
  _InkStroke? _activeStroke;
  List<CoursewareSlideView> _slides = CoursewareApiMapper.mockSlides();
  List<List<_InkStroke>> _inkStrokes = [[]];

  @override
  void initState() {
    super.initState();
    _resetInkStrokes();
    if (ApiConfig.useApi) {
      _loadFromCloud();
    }
    WhiteboardSignalBridge.instance.addListener(_onWhiteboardSignal);
  }

  @override
  void dispose() {
    WhiteboardSignalBridge.instance.removeListener(_onWhiteboardSignal);
    super.dispose();
  }

  void _resetInkStrokes() {
    _inkStrokes = List.generate(_slides.length, (_) => <_InkStroke>[]);
  }

  Future<void> _loadFromCloud({bool followTeacherPage = false}) async {
    if (!ApiConfig.useApi) return;
    setState(() => _loading = true);
    try {
      StudentSession.instance.syncClientToken();
      final api = StudentSession.instance.api;
      Map<String, dynamic>? data;
      var teacherPage = 0;

      final current = await api.getCurrentCourseware();
      if (current['active'] == true && current['id'] != null) {
        data = current;
        if (current['currentPage'] is num) {
          teacherPage = (current['currentPage'] as num).toInt();
        }
        final sessionId = current['sessionId']?.toString();
        if (sessionId != null && sessionId.isNotEmpty) {
          await WhiteboardSignalBridge.instance.connectToSession(sessionId);
        }
      } else {
        final items = await api.listCoursewares();
        if (items.isNotEmpty) {
          data = await api.getCourseware(items.first['id']?.toString() ?? '');
        }
      }

      if (!mounted || data == null) return;
      final view = CoursewareApiMapper.fromJson(data);
      if (view == null) return;

      setState(() {
        _coursewareId = view.id;
        _coursewareTitle = view.title;
        _coursewareSubject = view.subject;
        _slides = view.slides;
        _resetInkStrokes();
        if (followTeacherPage && teacherPage > 0) {
          _selectedIndex = (teacherPage - 1).clamp(0, _slides.length - 1);
        }
      });
    } catch (_) {
      if (mounted) _showToast('加载云端课件失败');
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _onWhiteboardSignal() {
    final signal = WhiteboardSignalBridge.instance.lastPageChanged;
    if (signal == null || !mounted) return;
    if (_coursewareId != null &&
        signal.coursewareId.isNotEmpty &&
        signal.coursewareId != _coursewareId) {
      return;
    }
    final next = signal.pageNo - 1;
    if (next < 0 || next >= _slides.length) return;
    setState(() => _selectedIndex = next);
    _showToast('已同步到老师第 ${signal.pageNo} 页');
  }

  CoursewareSlideView get _slide => _slides[_selectedIndex];

  void _go(int next) {
    setState(() {
      _selectedIndex = next.clamp(0, _slides.length - 1);
      _selectionRect = null;
    });
  }

  void _showToast(String text) {
    setState(() => _toast = text);
    Future.delayed(AppMotion.page, () {
      if (mounted && _toast == text) setState(() => _toast = null);
    });
  }

  void _setTool(_CoursewareTool tool) {
    setState(() {
      _tool = _tool == tool ? _CoursewareTool.none : tool;
      if (_tool != _CoursewareTool.select) _selectionRect = null;
    });
    _showToast(switch (_tool) {
      _CoursewareTool.annotate => '批注模式已开启：拖动可手写涂鸦',
      _CoursewareTool.eraser => '擦除模式已开启：拖过笔迹即可擦除',
      _CoursewareTool.select => '圈选模式已开启：拖动框选区域',
      _CoursewareTool.none => '已退出课件工具模式',
    });
  }

  void _undoCoursewareAction() {
    if (_selectionRect != null) {
      setState(() => _selectionRect = null);
      _showToast('已撤销圈选框');
      return;
    }
    final strokes = _inkStrokes[_selectedIndex];
    if (strokes.isNotEmpty) {
      setState(() => strokes.removeLast());
      _showToast('已撤销上一笔批注');
      return;
    }
    _showToast('当前页没有可撤销内容');
  }

  void _fitScreen() {
    setState(() => _zoom = _fullScreen ? 1.0 : 0.92);
    _showToast('已适应当前屏幕');
  }

  void _toggleFullScreen() {
    setState(() {
      _fullScreen = !_fullScreen;
      _notePanelOpen = !_fullScreen;
      _zoom = _fullScreen ? 1.0 : 0.92;
    });
    _showToast(_fullScreen ? '已进入课件全屏播放' : '已退出全屏播放');
  }

  void _openNotes() {
    Navigator.of(context).push(
      bubuPageRoute(
        builder: (_) =>
            NotesOverviewPage(onBack: () => Navigator.of(context).maybePop()),
      ),
    );
  }

  void _openMoreSheet() {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.white,
      showDragHandle: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (context) => Padding(
        padding: const EdgeInsets.fromLTRB(22, 6, 22, 26),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            _sheetAction(Icons.sync_rounded, '重新同步老师当前页', () {
              Navigator.of(context).pop();
              _loadFromCloud(followTeacherPage: true);
              _showToast('正在同步老师当前页…');
            }),
            _sheetAction(Icons.save_alt_rounded, '保存批注副本到课堂笔记', () {
              Navigator.of(context).pop();
              _showToast('已保存到课堂笔记副本');
            }),
            _sheetAction(Icons.visibility_outlined, '只读播放说明', () {
              Navigator.of(context).pop();
              _showToast('学生端只读课件源文件，批注保存到笔记');
            }),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_loading && _slides.isEmpty) {
      return const Material(
        color: AppColors.pageBg,
        child: Center(child: CircularProgressIndicator()),
      );
    }
    return Material(
      color: AppColors.pageBg,
      child: Stack(
        children: [
          Column(
            children: [
              if (!_fullScreen) _topBar(),
              Expanded(
                child: Padding(
                  padding: EdgeInsets.fromLTRB(
                    _fullScreen ? 10 : 16,
                    _fullScreen ? 10 : 14,
                    _fullScreen ? 10 : 16,
                    10,
                  ),
                  child: _fullScreen
                      ? _stage()
                      : Row(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            SizedBox(width: 198, child: _courseFlow()),
                            const SizedBox(width: 10),
                            Expanded(child: _stage()),
                            const SizedBox(width: 10),
                            AnimatedContainer(
                              duration: AppMotion.normal,
                              width: _notePanelOpen ? 210 : 58,
                              child: _notePanelOpen
                                  ? _rightPanel()
                                  : _collapsedPanel(),
                            ),
                          ],
                        ),
                ),
              ),
              _bottomBar(),
            ],
          ),
          if (_toast != null)
            Positioned(
              left: 0,
              right: 0,
              bottom: 68,
              child: Center(
                child: AnimatedOpacity(
                  duration: AppMotion.fast,
                  opacity: _toast == null ? 0 : 1,
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 10,
                    ),
                    decoration: BoxDecoration(
                      color: AppColors.textTitle.withValues(alpha: 0.92),
                      borderRadius: BorderRadius.circular(999),
                      boxShadow: AppShadows.float,
                    ),
                    child: Text(
                      _toast!,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 13,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _topBar() {
    return Container(
      height: 68,
      padding: const EdgeInsets.symmetric(horizontal: 18),
      decoration: const BoxDecoration(
        color: AppColors.chromeBg,
        border: Border(bottom: BorderSide(color: AppColors.border)),
      ),
      child: Row(
        children: [
          InkWell(
            onTap: () => Navigator.of(context).maybePop(),
            borderRadius: BorderRadius.circular(10),
            child: const Padding(
              padding: EdgeInsets.all(8),
              child: Icon(
                Icons.arrow_back_rounded,
                size: 28,
                color: AppColors.textTitle,
              ),
            ),
          ),
          const SizedBox(width: 12),
          const Text(
            '课件播放',
            style: TextStyle(
              fontSize: 22,
              fontWeight: FontWeight.w900,
              color: AppColors.textTitle,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              '$_coursewareSubject · $_coursewareTitle · 第 ${_selectedIndex + 1}/${_slides.length} 页',
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 15, color: AppColors.textMuted),
            ),
          ),
          if (_loading)
            const Padding(
              padding: EdgeInsets.only(right: 8),
              child: SizedBox(
                width: 18,
                height: 18,
                child: CircularProgressIndicator(strokeWidth: 2),
              ),
            ),
          const SizedBox(width: 8),
          _roundIcon(
            Icons.cloud_done_outlined,
            onTap: () {
              _loadFromCloud(followTeacherPage: true);
              _showToast('正在从云端刷新课件');
            },
          ),
          const SizedBox(width: 8),
          _roundIcon(
            Icons.edit_note_rounded,
            onTap: () {
              if (_notePanelOpen) {
                _openNotes();
              } else {
                setState(() => _notePanelOpen = true);
                _showToast('已展开课堂批注信息');
              }
            },
          ),
          const SizedBox(width: 8),
          _roundIcon(Icons.more_horiz_rounded, onTap: _openMoreSheet),
        ],
      ),
    );
  }

  Widget _roundIcon(IconData icon, {VoidCallback? onTap}) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(11),
      child: Container(
        width: 38,
        height: 38,
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(11),
          border: Border.all(color: AppColors.border),
          boxShadow: AppShadows.control,
        ),
        child: Icon(icon, size: 20, color: AppColors.textBody),
      ),
    );
  }

  Widget _courseFlow() {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: _cardDecoration(),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: const [
              Icon(Icons.layers_rounded, color: AppColors.brand, size: 21),
              SizedBox(width: 8),
              Text(
                '课堂流程',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w900,
                  color: AppColors.textTitle,
                ),
              ),
            ],
          ),
          const SizedBox(height: 4),
          Text(
            '${_slides.length} 页 · 云端课件 · 老师同步中',
            style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
          ),
          const SizedBox(height: 14),
          Expanded(
            child: ListView.separated(
              itemCount: _slides.length,
              separatorBuilder: (_, _) => const SizedBox(height: 10),
              itemBuilder: (context, i) => _flowItem(i),
            ),
          ),
          OutlinedButton.icon(
            onPressed: () =>
                _go((_selectedIndex - 1).clamp(0, _slides.length - 1)),
            style: OutlinedButton.styleFrom(
              foregroundColor: AppColors.brand,
              side: const BorderSide(color: AppColors.borderStrong),
              minimumSize: const Size(double.infinity, 42),
            ),
            icon: const Icon(Icons.replay_rounded),
            label: const Text('回到老师上一页'),
          ),
        ],
      ),
    );
  }

  Widget _flowItem(int index) {
    final selected = index == _selectedIndex;
    final slide = _slides[index];
    return BubuPressable(
      onTap: () => _go(index),
      borderRadius: BorderRadius.circular(14),
      pressedScale: 0.98,
      child: AnimatedContainer(
        duration: AppMotion.normal,
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(
          color: selected ? AppColors.brandTint : AppColors.chromeBg,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(
            color: selected ? AppColors.brand : AppColors.border,
            width: selected ? 1.6 : 1,
          ),
        ),
        child: Row(
          children: [
            Container(
              width: 28,
              height: 28,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: selected ? AppColors.brand : Colors.white,
                shape: BoxShape.circle,
                border: Border.all(
                  color: selected ? AppColors.brand : AppColors.borderStrong,
                ),
              ),
              child: Text(
                '${index + 1}',
                style: TextStyle(
                  fontSize: 13,
                  color: selected ? Colors.white : AppColors.textMuted,
                  fontWeight: FontWeight.w900,
                ),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '第 ${index + 1} 页',
                    style: const TextStyle(
                      fontSize: 13,
                      color: AppColors.textTitle,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 3),
                  Text(
                    slide.title,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 12,
                      color: AppColors.textMuted,
                      height: 1.25,
                    ),
                  ),
                ],
              ),
            ),
            if (selected)
              const Icon(
                Icons.play_circle_fill_rounded,
                color: AppColors.brand,
                size: 20,
              ),
          ],
        ),
      ),
    );
  }

  Widget _stage() {
    return Column(
      children: [
        Expanded(
          child: Container(
            padding: const EdgeInsets.fromLTRB(22, 20, 22, 18),
            decoration: _cardDecoration(),
            child: Column(
              children: [
                Row(
                  children: [
                    _tag(_slide.tag, _slide.accent),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        _slide.title,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 20,
                          fontWeight: FontWeight.w900,
                          color: AppColors.textTitle,
                        ),
                      ),
                    ),
                    _tag('只读播放', AppColors.success),
                    const SizedBox(width: 8),
                    _tag('可批注', AppColors.brand),
                  ],
                ),
                const SizedBox(height: 14),
                Expanded(
                  child: Center(
                    child: BubuPageSwitcher(
                      pageKey: _selectedIndex,
                      child: Transform.scale(
                        scale: _zoom,
                        child: AspectRatio(
                          aspectRatio: 16 / 9,
                          child: LayoutBuilder(
                            builder: (context, constraints) => GestureDetector(
                              behavior: HitTestBehavior.opaque,
                              onPanStart: (details) => _handleCanvasDragStart(
                                details.localPosition,
                                constraints.biggest,
                              ),
                              onPanUpdate: (details) => _handleCanvasDragUpdate(
                                details.localPosition,
                                constraints.biggest,
                              ),
                              onPanEnd: (_) => _handleCanvasDragEnd(),
                              onTapDown: (details) => _handleCanvasTap(
                                details.localPosition,
                                constraints.biggest,
                              ),
                              onTapUp: (_) => _handleCanvasDragEnd(),
                              onTapCancel: _handleCanvasDragEnd,
                              child: _slideCanvas(_slide),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 10),
        _thumbnailStrip(),
      ],
    );
  }

  Widget _slideCanvas(CoursewareSlideView slide) {
    return Container(
      key: ValueKey(slide.pageNo),
      padding: const EdgeInsets.all(34),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: AppColors.borderStrong),
        boxShadow: AppShadows.lifted,
      ),
      child: Stack(
        children: [
          Positioned.fill(
            child: CustomPaint(
              painter: _SlideBackgroundPainter(
                accent: slide.accent,
                pageNo: slide.pageNo,
              ),
            ),
          ),
          Positioned(
            left: 20,
            top: 14,
            right: 40,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  slide.title,
                  style: const TextStyle(
                    fontSize: 30,
                    height: 1.12,
                    color: AppColors.textTitle,
                    fontWeight: FontWeight.w900,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  slide.subtitle,
                  style: const TextStyle(
                    fontSize: 16,
                    color: AppColors.textBody,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 18),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 9,
                  ),
                  decoration: BoxDecoration(
                    color: AppColors.brandTint,
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Text(
                    slide.prompt,
                    style: const TextStyle(
                      fontSize: 16,
                      color: AppColors.brand,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
              ],
            ),
          ),
          Positioned(
            left: 34,
            top: 164,
            width: 330,
            child: Column(
              children: [
                for (final b in slide.bullets) _bullet(b, slide.accent),
              ],
            ),
          ),
          Positioned(
            right: 44,
            top: 142,
            width: 240,
            height: 170,
            child: CustomPaint(
              painter: _LessonChartPainter(accent: slide.accent),
            ),
          ),
          if (_selectedIndex == 1 && slide.bullets.any((b) => b.contains('数轴')))
            Positioned(
              left: 48,
              bottom: 48,
              right: 130,
              child: CustomPaint(
                painter: _NumberAxisPainter(),
                child: const SizedBox(height: 72),
              ),
            ),
          Positioned(
            right: 24,
            bottom: 20,
            child: Text(
              slide.pageNo,
              style: const TextStyle(
                fontSize: 42,
                color: Color(0xFFD6E2F5),
                fontWeight: FontWeight.w900,
              ),
            ),
          ),
          Positioned(right: 26, top: 22, child: _annotationBadge()),
          Positioned.fill(
            child: IgnorePointer(
              child: CustomPaint(
                painter: _CoursewareInkPainter(
                  strokes: _inkStrokes[_selectedIndex],
                ),
              ),
            ),
          ),
          if (_selectionRect != null)
            Positioned.fromRect(
              rect: _selectionRect!,
              child: IgnorePointer(
                child: DecoratedBox(
                  decoration: BoxDecoration(
                    color: AppColors.brand.withValues(alpha: 0.08),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: AppColors.brand, width: 1.6),
                  ),
                  child: const Align(
                    alignment: Alignment.topRight,
                    child: Padding(
                      padding: EdgeInsets.all(8),
                      child: Icon(
                        Icons.highlight_alt_rounded,
                        color: AppColors.brand,
                        size: 20,
                      ),
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }

  Offset _contentPoint(Offset position, Size size) {
    return Offset(
      (position.dx - 34).clamp(0.0, size.width - 68),
      (position.dy - 34).clamp(0.0, size.height - 68),
    );
  }

  void _handleCanvasTap(Offset position, Size size) {
    final point = _contentPoint(position, size);
    if (_tool == _CoursewareTool.annotate) {
      setState(() {
        _inkStrokes[_selectedIndex].add(
          _InkStroke(points: [point, point + const Offset(1, 1)]),
        );
      });
      _showToast('已添加批注点');
      return;
    }
    if (_tool == _CoursewareTool.eraser) {
      _eraseInkNear(point);
    }
  }

  void _handleCanvasDragStart(Offset position, Size size) {
    final point = _contentPoint(position, size);
    if (_tool == _CoursewareTool.annotate) {
      final stroke = _InkStroke(points: [point]);
      setState(() {
        _activeStroke = stroke;
        _inkStrokes[_selectedIndex].add(stroke);
      });
      return;
    }
    if (_tool == _CoursewareTool.eraser) {
      _eraseInkNear(point);
      return;
    }
    if (_tool == _CoursewareTool.select) {
      setState(() {
        _selectionStart = point;
        _selectionRect = Rect.fromPoints(point, point);
      });
    }
  }

  void _handleCanvasDragUpdate(Offset position, Size size) {
    final clamped = _contentPoint(position, size);
    if (_tool == _CoursewareTool.annotate && _activeStroke != null) {
      setState(() => _activeStroke!.points.add(clamped));
      return;
    }
    if (_tool == _CoursewareTool.eraser) {
      _eraseInkNear(clamped);
      return;
    }
    if (_tool == _CoursewareTool.select && _selectionStart != null) {
      setState(
        () => _selectionRect = Rect.fromPoints(_selectionStart!, clamped),
      );
    }
  }

  void _handleCanvasDragEnd() {
    if (_tool == _CoursewareTool.annotate && _activeStroke != null) {
      if (_activeStroke!.points.length < 2) {
        _activeStroke!.points.add(
          _activeStroke!.points.first + const Offset(1, 1),
        );
      }
      _activeStroke = null;
      _showToast('已完成一笔手写批注');
    }
    if (_tool == _CoursewareTool.select && _selectionRect != null) {
      if (_selectionRect!.width < 8 || _selectionRect!.height < 8) {
        setState(() => _selectionRect = null);
      } else {
        _showToast('已圈选课件区域');
      }
    }
    _selectionStart = null;
  }

  void _eraseInkNear(Offset position) {
    final strokes = _inkStrokes[_selectedIndex];
    final before = strokes.length;
    setState(() {
      strokes.removeWhere((stroke) => stroke.isNear(position, 18));
    });
    if (before != strokes.length) _showToast('已擦除附近批注');
  }

  Widget _annotationBadge() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.9),
        borderRadius: BorderRadius.circular(999),
        boxShadow: AppShadows.control,
        border: Border.all(color: AppColors.border),
      ),
      child: const Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.border_color_rounded, size: 16, color: AppColors.brand),
          SizedBox(width: 6),
          Text(
            '课堂批注同步',
            style: TextStyle(
              fontSize: 12,
              color: AppColors.textBody,
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    );
  }

  Widget _bullet(String text, Color accent) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 22,
            height: 22,
            decoration: BoxDecoration(
              color: accent.withValues(alpha: 0.12),
              shape: BoxShape.circle,
            ),
            child: Icon(Icons.check_rounded, size: 15, color: accent),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              text,
              style: const TextStyle(
                fontSize: 17,
                color: AppColors.textBody,
                height: 1.35,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _thumbnailStrip() {
    return Container(
      height: 72,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
      decoration: _cardDecoration(),
      child: Row(
        children: [
          Expanded(
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: _slides.length,
              separatorBuilder: (_, _) => const SizedBox(width: 10),
              itemBuilder: (_, i) => _miniThumb(i),
            ),
          ),
          const SizedBox(width: 12),
          _iconButton(
            Icons.chevron_left_rounded,
            () => _go(_selectedIndex - 1),
            enabled: _selectedIndex > 0,
          ),
          const SizedBox(width: 8),
          Text(
            '${_selectedIndex + 1} / ${_slides.length}',
            style: const TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w800,
              color: AppColors.textTitle,
            ),
          ),
          const SizedBox(width: 8),
          _iconButton(
            Icons.chevron_right_rounded,
            () => _go(_selectedIndex + 1),
            enabled: _selectedIndex < _slides.length - 1,
          ),
          const SizedBox(width: 18),
          _iconButton(
            Icons.zoom_out_rounded,
            () => setState(() => _zoom = (_zoom - 0.06).clamp(0.72, 1.06)),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 8),
            child: Text(
              '${(_zoom * 100).round()}%',
              style: const TextStyle(
                fontSize: 13,
                color: AppColors.textMuted,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
          _iconButton(
            Icons.zoom_in_rounded,
            () => setState(() => _zoom = (_zoom + 0.06).clamp(0.72, 1.06)),
          ),
        ],
      ),
    );
  }

  Widget _miniThumb(int index) {
    final selected = index == _selectedIndex;
    return InkWell(
      onTap: () => _go(index),
      borderRadius: BorderRadius.circular(10),
      child: Container(
        width: 70,
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(10),
          border: Border.all(
            color: selected ? AppColors.brand : AppColors.borderStrong,
            width: selected ? 2 : 1,
          ),
        ),
        child: Center(
          child: Text(
            'P${index + 1}',
            style: TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w900,
              color: selected ? AppColors.brand : AppColors.textMuted,
            ),
          ),
        ),
      ),
    );
  }

  Widget _rightPanel() {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: _cardDecoration(),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Text(
                '同步信息',
                style: TextStyle(
                  fontSize: 18,
                  color: AppColors.textTitle,
                  fontWeight: FontWeight.w900,
                ),
              ),
              const Spacer(),
              InkWell(
                onTap: () => setState(() => _notePanelOpen = false),
                child: const Icon(
                  Icons.close_rounded,
                  color: AppColors.textMuted,
                  size: 20,
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          _infoCard(Icons.person_rounded, '授课教师', '张老师 · 数学'),
          const SizedBox(height: 10),
          _infoCard(Icons.groups_rounded, '在线状态', '45 / 45 人在线'),
          const SizedBox(height: 10),
          _infoCard(
            Icons.sync_rounded,
            '同步进度',
            '老师讲到第 ${_selectedIndex + 1} 页',
          ),
          const SizedBox(height: 14),
          const Text(
            '课堂批注',
            style: TextStyle(
              fontSize: 15,
              color: AppColors.textTitle,
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(height: 8),
          Expanded(
            child: Container(
              width: double.infinity,
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: AppColors.chromeBg,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: AppColors.border),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _annotationLine(AppColors.brand, '圈出重点：不等号方向'),
                  _annotationLine(AppColors.warning, '提示：负数乘除要变号'),
                  _annotationLine(AppColors.success, '同步到课堂笔记'),
                  const Spacer(),
                  OutlinedButton.icon(
                    onPressed: _openNotes,
                    style: OutlinedButton.styleFrom(
                      foregroundColor: AppColors.brand,
                      minimumSize: const Size(double.infinity, 40),
                    ),
                    icon: const Icon(Icons.edit_note_rounded),
                    label: const Text('打开课堂笔记'),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _collapsedPanel() {
    return InkWell(
      onTap: () => setState(() => _notePanelOpen = true),
      borderRadius: BorderRadius.circular(AppRadius.card),
      child: Container(
        decoration: _cardDecoration(),
        child: const Center(
          child: Icon(
            Icons.info_outline_rounded,
            color: AppColors.brand,
            size: 28,
          ),
        ),
      ),
    );
  }

  Widget _infoCard(IconData icon, String label, String value) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppColors.chromeBg,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        children: [
          Icon(icon, color: AppColors.brand, size: 20),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label,
                  style: const TextStyle(
                    fontSize: 11.5,
                    color: AppColors.textMuted,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  value,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    fontSize: 13,
                    color: AppColors.textBody,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _annotationLine(Color color, String text) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Row(
        children: [
          Container(
            width: 10,
            height: 10,
            decoration: BoxDecoration(color: color, shape: BoxShape.circle),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              text,
              style: const TextStyle(
                fontSize: 12.5,
                color: AppColors.textBody,
                height: 1.25,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _bottomBar() {
    return Container(
      height: 54,
      padding: const EdgeInsets.symmetric(horizontal: 22),
      decoration: const BoxDecoration(
        color: AppColors.chromeBg,
        border: Border(top: BorderSide(color: AppColors.border)),
      ),
      child: Row(
        children: [
          const Icon(
            Icons.check_circle_rounded,
            color: AppColors.success,
            size: 18,
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              '老师同步中，学生端课件只读播放',
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                fontSize: 13.5,
                color: AppColors.textBody,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Row(
              children: [
                _bottomTool(
                  Icons.edit_outlined,
                  '批注',
                  selected: _tool == _CoursewareTool.annotate,
                  onTap: () => _setTool(_CoursewareTool.annotate),
                ),
                _bottomTool(
                  Icons.auto_fix_off_rounded,
                  '擦除',
                  selected: _tool == _CoursewareTool.eraser,
                  onTap: () => _setTool(_CoursewareTool.eraser),
                ),
                _bottomTool(
                  Icons.undo_rounded,
                  '撤销',
                  onTap: _undoCoursewareAction,
                ),
                _bottomTool(
                  Icons.highlight_alt_rounded,
                  '圈选',
                  selected: _tool == _CoursewareTool.select,
                  onTap: () => _setTool(_CoursewareTool.select),
                ),
                _bottomTool(
                  Icons.fit_screen_rounded,
                  '适应屏幕',
                  onTap: _fitScreen,
                ),
                _bottomTool(
                  _fullScreen
                      ? Icons.fullscreen_exit_rounded
                      : Icons.fullscreen_rounded,
                  _fullScreen ? '退出全屏' : '全屏',
                  selected: _fullScreen,
                  onTap: _toggleFullScreen,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _bottomTool(
    IconData icon,
    String label, {
    required VoidCallback onTap,
    bool selected = false,
  }) {
    return Padding(
      padding: const EdgeInsets.only(left: 12),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(999),
        child: AnimatedContainer(
          duration: AppMotion.fast,
          padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 7),
          decoration: BoxDecoration(
            color: selected
                ? AppColors.brand.withValues(alpha: 0.12)
                : Colors.transparent,
            borderRadius: BorderRadius.circular(999),
            border: selected
                ? Border.all(color: AppColors.brand.withValues(alpha: 0.28))
                : null,
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                icon,
                size: 18,
                color: selected ? AppColors.brand : AppColors.textMuted,
              ),
              const SizedBox(width: 5),
              Text(
                label,
                style: TextStyle(
                  fontSize: 13,
                  color: selected ? AppColors.brand : AppColors.textMuted,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _sheetAction(IconData icon, String label, VoidCallback onTap) {
    return ListTile(
      onTap: onTap,
      leading: Icon(icon, color: AppColors.brand),
      title: Text(
        label,
        style: const TextStyle(
          fontSize: 15,
          color: AppColors.textTitle,
          fontWeight: FontWeight.w800,
        ),
      ),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
    );
  }

  Widget _iconButton(IconData icon, VoidCallback onTap, {bool enabled = true}) {
    return InkWell(
      onTap: enabled ? onTap : null,
      borderRadius: BorderRadius.circular(8),
      child: Container(
        width: 32,
        height: 32,
        decoration: BoxDecoration(
          color: enabled ? AppColors.chromeBg : AppColors.pageBg,
          borderRadius: BorderRadius.circular(8),
          border: Border.all(color: AppColors.border),
        ),
        child: Icon(
          icon,
          size: 20,
          color: enabled ? AppColors.textBody : AppColors.textHint,
        ),
      ),
    );
  }

  Widget _tag(String text, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: color.withValues(alpha: 0.18)),
      ),
      child: Text(
        text,
        style: TextStyle(
          fontSize: 12.5,
          color: color,
          fontWeight: FontWeight.w900,
        ),
      ),
    );
  }

  BoxDecoration _cardDecoration() => BoxDecoration(
    color: AppColors.cardBg,
    borderRadius: BorderRadius.circular(AppRadius.card),
    border: Border.all(color: AppColors.border),
    boxShadow: AppShadows.card,
  );
}

enum _CoursewareTool { none, annotate, eraser, select }

class _InkStroke {
  final List<Offset> points;

  _InkStroke({required this.points});

  bool isNear(Offset target, double radius) {
    final limit = radius * radius;
    return points.any((point) {
      final distance = point - target;
      return distance.dx * distance.dx + distance.dy * distance.dy <= limit;
    });
  }
}

class _CoursewareInkPainter extends CustomPainter {
  final List<_InkStroke> strokes;

  const _CoursewareInkPainter({required this.strokes});

  @override
  void paint(Canvas canvas, Size size) {
    for (final stroke in strokes) {
      if (stroke.points.isEmpty) continue;
      final paint = Paint()
        ..color = AppColors.danger.withValues(alpha: 0.88)
        ..strokeWidth = 3.2
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round
        ..style = PaintingStyle.stroke;
      final path = Path()
        ..moveTo(stroke.points.first.dx, stroke.points.first.dy);
      for (final point in stroke.points.skip(1)) {
        path.lineTo(point.dx, point.dy);
      }
      canvas.drawPath(path, paint);
    }
  }

  @override
  bool shouldRepaint(covariant _CoursewareInkPainter oldDelegate) => true;
}

class _SlideBackgroundPainter extends CustomPainter {
  final Color accent;
  final String pageNo;
  const _SlideBackgroundPainter({required this.accent, required this.pageNo});

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()..color = accent.withValues(alpha: 0.08);
    canvas.drawCircle(Offset(size.width * 0.86, size.height * 0.18), 78, paint);
    canvas.drawCircle(
      Offset(size.width * 0.93, size.height * 0.76),
      110,
      paint..color = accent.withValues(alpha: 0.05),
    );
    final line = Paint()
      ..color = AppColors.border
      ..strokeWidth = 1;
    canvas.drawLine(
      Offset(0, size.height * 0.72),
      Offset(size.width * 0.72, size.height * 0.72),
      line,
    );
  }

  @override
  bool shouldRepaint(covariant _SlideBackgroundPainter oldDelegate) =>
      oldDelegate.accent != accent || oldDelegate.pageNo != pageNo;
}

class _LessonChartPainter extends CustomPainter {
  final Color accent;
  const _LessonChartPainter({required this.accent});

  @override
  void paint(Canvas canvas, Size size) {
    final axis = Paint()
      ..color = AppColors.textMuted
      ..strokeWidth = 1.4;
    final left = 24.0;
    final bottom = size.height - 28;
    canvas.drawLine(Offset(left, 16), Offset(left, bottom), axis);
    canvas.drawLine(
      Offset(left, bottom),
      Offset(size.width - 18, bottom),
      axis,
    );
    final barPaint = Paint()..color = accent.withValues(alpha: 0.85);
    for (var i = 0; i < 4; i++) {
      final h = 36.0 + i * 22;
      final x = left + 30 + i * 42;
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromLTWH(x, bottom - h, 26, h),
          const Radius.circular(6),
        ),
        barPaint..color = accent.withValues(alpha: 0.45 + i * 0.12),
      );
    }
    final curve = Path()
      ..moveTo(left + 24, bottom - 44)
      ..cubicTo(
        left + 70,
        bottom - 98,
        left + 116,
        bottom - 16,
        left + 170,
        bottom - 84,
      );
    canvas.drawPath(
      curve,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 3
        ..strokeCap = StrokeCap.round
        ..color = accent,
    );
  }

  @override
  bool shouldRepaint(covariant _LessonChartPainter oldDelegate) =>
      oldDelegate.accent != accent;
}

class _NumberAxisPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = AppColors.textTitle
      ..strokeWidth = 1.6;
    final y = size.height * 0.48;
    canvas.drawLine(Offset(20, y), Offset(size.width - 20, y), paint);
    canvas.drawLine(
      Offset(size.width - 30, y - 8),
      Offset(size.width - 20, y),
      paint,
    );
    canvas.drawLine(
      Offset(size.width - 30, y + 8),
      Offset(size.width - 20, y),
      paint,
    );
    final tp = TextPainter(textDirection: TextDirection.ltr);
    for (var i = -2; i <= 5; i++) {
      final x = 48 + (i + 2) * (size.width - 120) / 7;
      canvas.drawLine(Offset(x, y - 7), Offset(x, y + 7), paint);
      tp.text = TextSpan(
        text: '$i',
        style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
      );
      tp.layout();
      tp.paint(canvas, Offset(x - tp.width / 2, y + 12));
    }
    final pointX = 48 + 4 * (size.width - 120) / 7;
    canvas.drawCircle(Offset(pointX, y), 5, Paint()..color = AppColors.brand);
    canvas.drawLine(
      Offset(pointX, y - 18),
      Offset(size.width - 58, y - 18),
      Paint()
        ..color = AppColors.brand
        ..strokeWidth = 3,
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
