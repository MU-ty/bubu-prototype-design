import 'package:flutter/material.dart';

import '../../app/tokens.dart';
import '../../core/widgets/motion.dart';
import '../../core/widgets/tablet_frame.dart';
import 'notes_data.dart';
import 'notes_edit_page.dart';

/// 课时归档条目状态（影响右上角小标签 + 打开按钮样式）。
enum _LessonState { done, current, extra, notStarted }

class _ArchiveLesson {
  final String title;
  final String tag; // 已完成 / 老师课堂内容 / 第2课时 / 未开始
  final String meta; // 第1课时 · 12页笔记 · 今天 09:54
  final String? linked; // 已关联：刘老师上课课件 第45页
  final _LessonState state;
  const _ArchiveLesson({
    required this.title,
    required this.tag,
    required this.meta,
    this.linked,
    required this.state,
  });
}

/// S04 课堂笔记 · 学科课程归档（设计稿为「数学课程归档」）。
///
/// 1:1 复刻 `S04_课堂笔记_数学课程归档.png`：三栏——
///   左：本学期筛选 + 学科导航 + 云端空间；
///   中：章节标题 + 课时笔记时间线卡（编号徽标 + 状态 + 打开笔记）；
///   右：笔记预览（手写数学笔记 + 数轴）+ 关联课件 + 继续查看。
class NotesSubjectPage extends StatefulWidget {
  final NoteSubject subject;
  final VoidCallback? onBack;

  const NotesSubjectPage({super.key, this.subject = NoteSubject.math, this.onBack});

  @override
  State<NotesSubjectPage> createState() => _NotesSubjectPageState();
}

class _NotesSubjectPageState extends State<NotesSubjectPage> {
  late NoteSubject _subject = widget.subject;
  int _selected = 1; // 默认选中第 2 条（8.2 第1课时），对齐设计稿

  static const _subjects = [
    NoteSubject.math,
    NoteSubject.chinese,
    NoteSubject.english,
    NoteSubject.science,
    NoteSubject.moral,
  ];

  // 数学章节归档（对齐设计稿）。
  static const _mathLessons = [
    _ArchiveLesson(
      title: '8.1 实数的概念',
      tag: '已完成',
      meta: '第1课时 · 6页笔记 · 5月13日',
      state: _LessonState.done,
    ),
    _ArchiveLesson(
      title: '8.2 一元一次不等式',
      tag: '老师课堂内容',
      meta: '第1课时 · 12页笔记 · 今天 09:54',
      linked: '已关联：刘老师上课课件 第45页',
      state: _LessonState.current,
    ),
    _ArchiveLesson(
      title: '8.2 一元一次不等式',
      tag: '第2课时',
      meta: '4页笔记 · 今天 10:40',
      state: _LessonState.extra,
    ),
    _ArchiveLesson(
      title: '8.3 一元一次不等式组',
      tag: '未开始',
      meta: '等待上课自动创建',
      state: _LessonState.notStarted,
    ),
  ];

  List<_ArchiveLesson> get _lessons {
    if (_subject.name == '数学') return _mathLessons;
    // 其它学科：用 NotesRepository 的课时映射成归档条目（简化）。
    final found = NotesRepository.subjects.firstWhere(
      (s) => s.subject.name == _subject.name,
      orElse: () => NotesRepository.subjects.first,
    );
    return [
      for (var i = 0; i < found.lessons.length; i++)
        _ArchiveLesson(
          title: found.lessons[i].title,
          tag: i == 0 ? '老师课堂内容' : '已完成',
          meta: '${found.lessons[i].pageCount}页笔记 · ${found.lessons[i].dateLabel}',
          state: i == 0 ? _LessonState.current : _LessonState.done,
        ),
    ];
  }

  String get _chapterTitle =>
      _subject.name == '数学' ? '第8章 一元一次不等式' : '${_subject.name} · 本学期笔记';

  /// 顶栏「N 节课」用学科本学期总课时（取自 NotesRepository），非当前章节条数。
  int get _termLessonCount => NotesRepository.subjects
      .firstWhere(
        (s) => s.subject.name == _subject.name,
        orElse: () => NotesRepository.subjects.first,
      )
      .lessonCount;

  void _openEditor(_ArchiveLesson l) {
    Navigator.of(context).push(
      bubuPageRoute(
        builder: (_) => TabletFrame(child: NotesEditPage(title: l.title)),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final lessons = _lessons;
    if (_selected >= lessons.length) _selected = 0;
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
                  SizedBox(width: 196, child: _leftNav()),
                  const SizedBox(width: AppSpacing.lg),
                  Expanded(child: _middle(lessons)),
                  const SizedBox(width: AppSpacing.lg),
                  SizedBox(
                    width: 300,
                    child: _rightPreview(lessons[_selected]),
                  ),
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
      children: [
        InkWell(
          onTap: widget.onBack ?? () => Navigator.of(context).maybePop(),
          borderRadius: BorderRadius.circular(AppRadius.button),
          child: const Padding(
            padding: EdgeInsets.all(6),
            child: Icon(Icons.arrow_back_rounded, size: 26, color: AppColors.textTitle),
          ),
        ),
        const SizedBox(width: AppSpacing.md),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              '${_subject.name}笔记',
              style: const TextStyle(
                fontSize: 24,
                fontWeight: FontWeight.w800,
                color: AppColors.textTitle,
                height: 1.1,
              ),
            ),
            const SizedBox(height: 2),
            const Text(
              '按老师课堂内容自动归档',
              style: TextStyle(fontSize: 13, color: AppColors.textMuted),
            ),
          ],
        ),
        const SizedBox(width: 14),
        _miniPill('$_termLessonCount 节课', AppColors.brand, AppColors.brandSurface),
        const SizedBox(width: 10),
        _statusPill('云同步完成', Icons.cloud_done_outlined, AppColors.success),
        const Spacer(),
        _searchBox(),
      ],
    );
  }

  Widget _searchBox() {
    return Container(
      width: 240,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
      decoration: BoxDecoration(
        color: AppColors.cardBg,
        borderRadius: BorderRadius.circular(AppRadius.button),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        children: const [
          Icon(Icons.search_rounded, size: 18, color: AppColors.textHint),
          SizedBox(width: 8),
          Text('搜索课题或笔记', style: TextStyle(fontSize: 13.5, color: AppColors.textHint)),
        ],
      ),
    );
  }

  Widget _miniPill(String text, Color color, Color bg) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(10)),
      child: Text(
        text,
        style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: color),
      ),
    );
  }

  Widget _statusPill(String text, IconData icon, Color color) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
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

  // ── 左栏：筛选 + 学科导航 + 云端空间 ───────────────────
  Widget _leftNav() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
          decoration: BoxDecoration(
            color: AppColors.cardBg,
            borderRadius: BorderRadius.circular(AppRadius.button),
            border: Border.all(color: AppColors.border),
          ),
          child: Row(
            children: const [
              Text('本学期', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: AppColors.textBody)),
              Icon(Icons.expand_more_rounded, size: 18, color: AppColors.textMuted),
              Spacer(),
              Icon(Icons.tune_rounded, size: 17, color: AppColors.textMuted),
            ],
          ),
        ),
        const SizedBox(height: 12),
        Expanded(
          child: SingleChildScrollView(
            child: Column(
              children: [
                for (final s in _subjects) ...[
                  _subjectNavItem(s),
                  const SizedBox(height: 10),
                ],
              ],
            ),
          ),
        ),
        const SizedBox(height: 8),
        _cloudCard(),
      ],
    );
  }

  Widget _subjectNavItem(NoteSubject s) {
    final selected = s.name == _subject.name;
    return InkWell(
      onTap: () => setState(() {
        _subject = s;
        _selected = s.name == '数学' ? 1 : 0;
      }),
      borderRadius: BorderRadius.circular(AppRadius.card),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
        decoration: BoxDecoration(
          color: selected ? s.bg : AppColors.cardBg,
          borderRadius: BorderRadius.circular(AppRadius.card),
          border: Border.all(
            color: selected ? s.color.withValues(alpha: 0.5) : AppColors.border,
            width: selected ? 1.5 : 1,
          ),
        ),
        child: Row(
          children: [
            Container(
              width: 36,
              height: 36,
              decoration: BoxDecoration(color: s.color, shape: BoxShape.circle),
              child: Icon(s.icon, size: 19, color: Colors.white),
            ),
            const SizedBox(width: 10),
            Text(
              s.name,
              style: TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.w700,
                color: selected ? s.color : AppColors.textBody,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _cloudCard() {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.cardBg,
        borderRadius: BorderRadius.circular(AppRadius.card),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: const [
              Icon(Icons.cloud_outlined, size: 17, color: AppColors.brandSoft),
              SizedBox(width: 6),
              Text('云端空间', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600, color: AppColors.textBody)),
            ],
          ),
          const SizedBox(height: 8),
          const Text('已用 3.2 GB / 10 GB', style: TextStyle(fontSize: 12, color: AppColors.textMuted)),
          const SizedBox(height: 6),
          ClipRRect(
            borderRadius: BorderRadius.circular(4),
            child: const LinearProgressIndicator(
              value: 0.32,
              minHeight: 6,
              backgroundColor: AppColors.border,
              valueColor: AlwaysStoppedAnimation(AppColors.brand),
            ),
          ),
          const SizedBox(height: 10),
          Container(
            padding: const EdgeInsets.symmetric(vertical: 8),
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: AppColors.chromeBg,
              borderRadius: BorderRadius.circular(AppRadius.button),
              border: Border.all(color: AppColors.border),
            ),
            child: const Text('管理空间', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: AppColors.textBody)),
          ),
        ],
      ),
    );
  }

  // ── 中栏：章节 + 课时时间线 ───────────────────────────
  Widget _middle(List<_ArchiveLesson> lessons) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          _chapterTitle,
          style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800, color: AppColors.textTitle),
        ),
        const SizedBox(height: 14),
        Expanded(
          child: ListView.builder(
            padding: EdgeInsets.zero,
            itemCount: lessons.length,
            itemBuilder: (_, i) => _lessonRow(i, lessons[i], i == lessons.length - 1),
          ),
        ),
        const SizedBox(height: 8),
        Row(
          children: const [
            Icon(Icons.lightbulb_outline_rounded, size: 15, color: AppColors.warning),
            SizedBox(width: 6),
            Expanded(
              child: Text(
                '笔记将随课堂自动创建并按老师课堂内容归档，课后可随时复习。',
                style: TextStyle(fontSize: 12, color: AppColors.textMuted),
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _lessonRow(int index, _ArchiveLesson l, bool isLast) {
    final selected = index == _selected;
    return IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // 时间线编号
          Column(
            children: [
              Container(
                width: 26,
                height: 26,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: selected ? AppColors.brand : AppColors.cardBg,
                  shape: BoxShape.circle,
                  border: Border.all(
                    color: selected ? AppColors.brand : AppColors.borderStrong,
                    width: 1.5,
                  ),
                ),
                child: Text(
                  '${index + 1}',
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                    color: selected ? Colors.white : AppColors.textMuted,
                  ),
                ),
              ),
              if (!isLast)
                Expanded(
                  child: Container(width: 2, color: AppColors.border),
                ),
            ],
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.only(bottom: 14),
              child: _lessonCard(l, selected),
            ),
          ),
        ],
      ),
    );
  }

  Widget _lessonCard(_ArchiveLesson l, bool selected) {
    final disabled = l.state == _LessonState.notStarted;
    return InkWell(
      onTap: disabled ? null : () => setState(() => _selected = _lessons.indexOf(l)),
      borderRadius: BorderRadius.circular(AppRadius.card),
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: selected ? AppColors.brandTint : AppColors.cardBg,
          borderRadius: BorderRadius.circular(AppRadius.card),
          border: Border.all(
            color: selected ? AppColors.brand : AppColors.border,
            width: selected ? 1.6 : 1,
          ),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _MiniThumb(disabled: disabled, color: _subject.color),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Flexible(
                        child: Text(
                          l.title,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w700,
                            color: AppColors.textTitle,
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      _tagPill(l),
                    ],
                  ),
                  const SizedBox(height: 5),
                  Text(
                    l.meta,
                    style: const TextStyle(fontSize: 12.5, color: AppColors.textMuted),
                  ),
                  if (l.linked != null) ...[
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        const Icon(Icons.link_rounded, size: 14, color: AppColors.brandSoft),
                        const SizedBox(width: 4),
                        Flexible(
                          child: Text(
                            l.linked!,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 12, color: AppColors.brandSoft),
                          ),
                        ),
                        const Icon(Icons.chevron_right_rounded, size: 15, color: AppColors.brandSoft),
                      ],
                    ),
                  ],
                ],
              ),
            ),
            const SizedBox(width: 10),
            _openButton(l, selected, disabled),
          ],
        ),
      ),
    );
  }

  Widget _tagPill(_ArchiveLesson l) {
    Color c;
    Color bg;
    switch (l.state) {
      case _LessonState.done:
        c = AppColors.success;
        bg = AppColors.success.withValues(alpha: 0.12);
      case _LessonState.current:
        c = AppColors.brand;
        bg = AppColors.brandSurface;
      case _LessonState.extra:
        c = AppColors.textMuted;
        bg = AppColors.chromeBg;
      case _LessonState.notStarted:
        c = AppColors.textHint;
        bg = AppColors.chromeBg;
    }
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(6)),
      child: Text(
        l.tag,
        style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: c),
      ),
    );
  }

  Widget _openButton(_ArchiveLesson l, bool selected, bool disabled) {
    if (disabled) {
      return Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
        decoration: BoxDecoration(
          color: AppColors.chromeBg,
          borderRadius: BorderRadius.circular(AppRadius.button),
          border: Border.all(color: AppColors.border),
        ),
        child: const Text('未生成', style: TextStyle(fontSize: 13, color: AppColors.textHint, fontWeight: FontWeight.w600)),
      );
    }
    if (selected) {
      return InkWell(
        onTap: () => _openEditor(l),
        borderRadius: BorderRadius.circular(AppRadius.button),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 9),
          decoration: BoxDecoration(
            color: AppColors.brand,
            borderRadius: BorderRadius.circular(AppRadius.button),
          ),
          child: const Text('打开笔记', style: TextStyle(fontSize: 13, color: Colors.white, fontWeight: FontWeight.w700)),
        ),
      );
    }
    return InkWell(
      onTap: () => _openEditor(l),
      borderRadius: BorderRadius.circular(AppRadius.button),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
        decoration: BoxDecoration(
          color: AppColors.cardBg,
          borderRadius: BorderRadius.circular(AppRadius.button),
          border: Border.all(color: AppColors.brand),
        ),
        child: const Text('打开笔记', style: TextStyle(fontSize: 13, color: AppColors.brand, fontWeight: FontWeight.w600)),
      ),
    );
  }

  // ── 右栏：笔记预览 ────────────────────────────────────
  Widget _rightPreview(_ArchiveLesson l) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const Text('笔记预览', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: AppColors.textTitle)),
        const SizedBox(height: 12),
        Expanded(
          child: Container(
            width: double.infinity,
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: AppColors.cardBg,
              borderRadius: BorderRadius.circular(AppRadius.card),
              border: Border.all(color: AppColors.border),
            ),
            child: SingleChildScrollView(
              child: _MathNotePreview(title: l.title),
            ),
          ),
        ),
        const SizedBox(height: 12),
        Text(
          '${l.title} · 第1课时',
          style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: AppColors.textTitle),
        ),
        const SizedBox(height: 8),
        Row(
          children: const [
            Icon(Icons.description_outlined, size: 15, color: AppColors.textMuted),
            SizedBox(width: 4),
            Text('12 页', style: TextStyle(fontSize: 12.5, color: AppColors.textMuted)),
            SizedBox(width: 14),
            Icon(Icons.history_rounded, size: 15, color: AppColors.textMuted),
            SizedBox(width: 4),
            Text('自动保存于 09:54', style: TextStyle(fontSize: 12.5, color: AppColors.textMuted)),
          ],
        ),
        const SizedBox(height: 8),
        Row(
          children: const [
            Icon(Icons.link_rounded, size: 15, color: AppColors.brandSoft),
            SizedBox(width: 4),
            Expanded(
              child: Text(
                '已关联：刘老师上课课件 第45页',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(fontSize: 12.5, color: AppColors.brandSoft),
              ),
            ),
            Icon(Icons.chevron_right_rounded, size: 16, color: AppColors.brandSoft),
          ],
        ),
        const SizedBox(height: 12),
        InkWell(
          onTap: () => _openEditor(l),
          borderRadius: BorderRadius.circular(AppRadius.button),
          child: Container(
            padding: const EdgeInsets.symmetric(vertical: 13),
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: AppColors.brand,
              borderRadius: BorderRadius.circular(AppRadius.button),
            ),
            child: const Text(
              '继续查看',
              style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: Colors.white),
            ),
          ),
        ),
      ],
    );
  }
}

/// 课时卡左侧的手写笔记缩略（小）。
class _MiniThumb extends StatelessWidget {
  final bool disabled;
  final Color color;
  const _MiniThumb({required this.disabled, required this.color});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 56,
      height: 70,
      decoration: BoxDecoration(
        color: disabled ? AppColors.chromeBg : Colors.white,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: AppColors.border),
      ),
      child: disabled
          ? const Icon(Icons.description_outlined, size: 22, color: AppColors.textHint)
          : CustomPaint(painter: _MiniThumbPainter(color: color)),
    );
  }
}

class _MiniThumbPainter extends CustomPainter {
  final Color color;
  _MiniThumbPainter({required this.color});
  @override
  void paint(Canvas canvas, Size size) {
    final line = Paint()
      ..color = AppColors.textHint.withValues(alpha: 0.45)
      ..strokeWidth = 1.6
      ..strokeCap = StrokeCap.round;
    const padX = 8.0;
    final ys = [14.0, 24.0, 34.0, 44.0, 54.0];
    for (var i = 0; i < ys.length; i++) {
      final w = (i.isEven) ? size.width - padX * 2 : size.width - padX * 2 - 10;
      canvas.drawLine(Offset(padX, ys[i]), Offset(padX + w, ys[i]), line);
    }
    final accent = Paint()
      ..color = color.withValues(alpha: 0.5)
      ..strokeWidth = 2.4
      ..strokeCap = StrokeCap.round;
    canvas.drawLine(Offset(padX, 62), Offset(padX + 24, 62), accent);
  }

  @override
  bool shouldRepaint(covariant _MiniThumbPainter old) => old.color != color;
}

/// 右栏笔记预览的「手写」数学笔记内容（探究思考 + 数轴 + 解集）。
class _MathNotePreview extends StatelessWidget {
  final String title;
  const _MathNotePreview({required this.title});

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          '$title（第1课时）',
          style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700, color: AppColors.textTitle),
        ),
        const SizedBox(height: 12),
        const Text('探究思考', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: AppColors.brand)),
        const SizedBox(height: 8),
        const Text('解不等式：2x + 3 > 7', style: TextStyle(fontSize: 13.5, color: AppColors.textBody)),
        const SizedBox(height: 6),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Expanded(
              child: Padding(
                padding: EdgeInsets.only(left: 4),
                child: Text(
                  '解：2x ≥ 4\n        x ≥ 2',
                  style: TextStyle(fontSize: 13.5, color: AppColors.textBody, height: 1.5),
                ),
              ),
            ),
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: AppColors.brandTint,
                borderRadius: BorderRadius.circular(8),
                border: Border.all(color: AppColors.border),
              ),
              child: const Text(
                '思路：\n1. 移项\n2. 合并同类项\n3. 系数化为1',
                style: TextStyle(fontSize: 11, color: AppColors.textBody, height: 1.4),
              ),
            ),
          ],
        ),
        const SizedBox(height: 14),
        const Text('数轴表示：', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: AppColors.danger)),
        const SizedBox(height: 8),
        SizedBox(
          height: 44,
          child: CustomPaint(
            size: const Size(double.infinity, 44),
            painter: _NumberLinePainter(),
          ),
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            const Text('解集：', style: TextStyle(fontSize: 13.5, color: AppColors.textBody)),
            Container(
              padding: const EdgeInsets.only(bottom: 2),
              decoration: const BoxDecoration(
                border: Border(bottom: BorderSide(color: AppColors.danger, width: 1.5)),
              ),
              child: const Text(
                'x ≥ 2',
                style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: AppColors.textTitle),
              ),
            ),
          ],
        ),
      ],
    );
  }
}

/// 数轴：-5..5，实心点在 2，向右箭头表示 x ≥ 2。
class _NumberLinePainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final axis = Paint()
      ..color = AppColors.textBody
      ..strokeWidth = 1.6
      ..strokeCap = StrokeCap.round;
    final y = 22.0;
    const leftPad = 6.0;
    final rightPad = 6.0;
    final x0 = leftPad;
    final x1 = size.width - rightPad;
    canvas.drawLine(Offset(x0, y), Offset(x1, y), axis);
    // 右箭头
    canvas.drawLine(Offset(x1, y), Offset(x1 - 7, y - 4), axis);
    canvas.drawLine(Offset(x1, y), Offset(x1 - 7, y + 4), axis);

    const minV = -5, maxV = 5;
    final n = maxV - minV;
    double px(int v) => x0 + (x1 - x0 - 10) * (v - minV) / n;
    final tickStyle = const TextStyle(fontSize: 8.5, color: AppColors.textMuted);
    for (var v = minV; v <= maxV; v++) {
      final x = px(v);
      canvas.drawLine(Offset(x, y - 3), Offset(x, y + 3), axis);
      final tp = TextPainter(
        text: TextSpan(text: '$v', style: tickStyle),
        textDirection: TextDirection.ltr,
      )..layout();
      tp.paint(canvas, Offset(x - tp.width / 2, y + 6));
    }
    // x≥2：从 2 到右端加粗蓝线 + 实心点
    final hi = Paint()
      ..color = AppColors.brand
      ..strokeWidth = 3
      ..strokeCap = StrokeCap.round;
    canvas.drawLine(Offset(px(2), y), Offset(x1 - 2, y), hi);
    canvas.drawCircle(Offset(px(2), y), 4, Paint()..color = AppColors.brand);
  }

  @override
  bool shouldRepaint(covariant CustomPainter old) => false;
}
