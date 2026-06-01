import 'package:flutter/material.dart';

import '../../app/tokens.dart';
import '../../core/widgets/motion.dart';
import '../../core/widgets/status_chip.dart';

class CoursewarePage extends StatefulWidget {
  const CoursewarePage({super.key});

  @override
  State<CoursewarePage> createState() => _CoursewarePageState();
}

class _CoursewarePageState extends State<CoursewarePage> {
  int _selectedIndex = 0;
  double _zoom = 0.92;
  bool _notePanelOpen = true;

  static const _slides = [
    _CoursewareSlide(
      tag: '导入',
      title: '8.2 一元一次不等式',
      subtitle: '从生活场景理解不等关系，并会用式子表达。',
      prompt: '问题：2x + 3 > 7',
      bullets: ['比较两个数量关系', '用数轴表示解集', '理解不等号方向'],
      note: '本页是老师当前同步页，学生端只读播放，允许轻量标注与课堂笔记关联。',
      pageNo: '01',
      accent: AppColors.brand,
    ),
    _CoursewareSlide(
      tag: '探究思考',
      title: '解不等式：2x + 3 > 7',
      subtitle: '请写出解集，并在数轴上表示出来。',
      prompt: '2x + 3 > 7',
      bullets: ['移项：2x > 4', '系数化为 1：x > 2', '在 2 处画空心点并向右延伸'],
      note: '互动题由教师端预置；学生端播放页仅展示与接收推送。',
      pageNo: '02',
      accent: AppColors.subjectOrange,
    ),
    _CoursewareSlide(
      tag: '性质归纳',
      title: '不等式的性质',
      subtitle: '加减同数方向不变，乘除负数方向改变。',
      prompt: '若 a > b，则 a - 3 > b - 3',
      bullets: ['同加同减：方向不变', '同乘同除正数：方向不变', '同乘同除负数：方向改变'],
      note: '这里容易和等式性质混淆，可配合错题本举一反三。',
      pageNo: '03',
      accent: AppColors.subjectPurple,
    ),
    _CoursewareSlide(
      tag: '随堂练',
      title: '课堂练习：同步检测',
      subtitle: '比较 2x + 3 与 7 的大小关系，并说明理由。',
      prompt: '当 x 满足什么条件时，2x + 3 > 7？',
      bullets: ['选择题自动判分', '手写题回收过程', '教师端可查看提交分布'],
      note: '此页对应教师端课件编辑器的随堂练互动页。',
      pageNo: '04',
      accent: AppColors.success,
    ),
  ];

  _CoursewareSlide get _slide => _slides[_selectedIndex];

  void _go(int next) {
    setState(() => _selectedIndex = next.clamp(0, _slides.length - 1));
  }

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.pageBg,
      child: Column(
        children: [
          _topBar(),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 14, 16, 10),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  SizedBox(width: 198, child: _courseFlow()),
                  const SizedBox(width: 10),
                  Expanded(child: _stage()),
                  const SizedBox(width: 10),
                  AnimatedContainer(
                    duration: AppMotion.normal,
                    width: _notePanelOpen ? 210 : 58,
                    child: _notePanelOpen ? _rightPanel() : _collapsedPanel(),
                  ),
                ],
              ),
            ),
          ),
          _bottomBar(),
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
              '数学 · 8.2 一元一次不等式 · 第 ${_selectedIndex + 1}/${_slides.length} 页',
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 15, color: AppColors.textMuted),
            ),
          ),
          const SizedBox(width: 8),
          _roundIcon(Icons.cloud_done_outlined),
          const SizedBox(width: 8),
          _roundIcon(Icons.edit_note_rounded),
          const SizedBox(width: 8),
          _roundIcon(Icons.more_horiz_rounded),
        ],
      ),
    );
  }

  Widget _topAction(IconData icon, String label) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 9),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(11),
        border: Border.all(color: AppColors.border),
        boxShadow: AppShadows.control,
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 17, color: AppColors.brand),
          const SizedBox(width: 6),
          Text(
            label,
            style: const TextStyle(
              fontSize: 13,
              color: AppColors.textBody,
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    );
  }

  Widget _roundIcon(IconData icon) {
    return Container(
      width: 38,
      height: 38,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(11),
        border: Border.all(color: AppColors.border),
        boxShadow: AppShadows.control,
      ),
      child: Icon(icon, size: 20, color: AppColors.textBody),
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
          const Text(
            '4 页 · 8 分钟 · 老师同步中',
            style: TextStyle(fontSize: 12, color: AppColors.textMuted),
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
                          child: _slideCanvas(_slide),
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

  Widget _slideCanvas(_CoursewareSlide slide) {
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
          if (_selectedIndex == 1)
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
        ],
      ),
    );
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
            '老师批注同步',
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
                    onPressed: () {},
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
                _bottomTool(Icons.edit_outlined, '批注'),
                _bottomTool(Icons.highlight_alt_rounded, '圈选'),
                _bottomTool(Icons.fit_screen_rounded, '适应屏幕'),
                _bottomTool(Icons.fullscreen_rounded, '全屏'),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _bottomTool(IconData icon, String label) {
    return Padding(
      padding: const EdgeInsets.only(left: 12),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 18, color: AppColors.textMuted),
          const SizedBox(width: 5),
          Text(
            label,
            style: const TextStyle(
              fontSize: 13,
              color: AppColors.textMuted,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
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

class _CoursewareSlide {
  final String tag;
  final String title;
  final String subtitle;
  final String prompt;
  final List<String> bullets;
  final String note;
  final String pageNo;
  final Color accent;

  const _CoursewareSlide({
    required this.tag,
    required this.title,
    required this.subtitle,
    required this.prompt,
    required this.bullets,
    required this.note,
    required this.pageNo,
    required this.accent,
  });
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
