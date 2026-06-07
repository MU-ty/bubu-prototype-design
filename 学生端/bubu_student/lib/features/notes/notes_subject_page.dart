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
  final String unit;
  final String teacher;
  final int pageCount;
  final _LessonState state;
  const _ArchiveLesson({
    required this.title,
    required this.tag,
    required this.meta,
    this.linked,
    required this.unit,
    required this.teacher,
    required this.pageCount,
    required this.state,
  });
}

/// S04 课堂笔记 · 学科课程归档（设计稿为「数学课程归档」）。
///
/// 数学笔记页：显示本学期数学课堂笔记列表。
class NotesSubjectPage extends StatefulWidget {
  final NoteSubject subject;
  final VoidCallback? onBack;

  const NotesSubjectPage({
    super.key,
    this.subject = NoteSubject.math,
    this.onBack,
  });

  @override
  State<NotesSubjectPage> createState() => _NotesSubjectPageState();
}

class _NotesSubjectPageState extends State<NotesSubjectPage> {
  late final NoteSubject _subject = widget.subject;
  int _selected = 0;

  static const Map<String, List<_ArchiveLesson>> _lessonMap = {
    '数学': [
      _ArchiveLesson(
        title: '8.2 一元一次不等式',
        tag: '老师课堂内容',
        meta: '第1课时 · 今天 09:54',
        linked: '已关联：刘老师上课课件 第45页',
        unit: '第8章 一元一次不等式',
        teacher: '刘老师',
        pageCount: 12,
        state: _LessonState.current,
      ),
      _ArchiveLesson(
        title: '8.2 一元一次不等式',
        tag: '第2课时',
        meta: '第2课时 · 今天 10:40',
        linked: '已关联：刘老师板书 第46页',
        unit: '第8章 一元一次不等式',
        teacher: '刘老师',
        pageCount: 4,
        state: _LessonState.extra,
      ),
      _ArchiveLesson(
        title: '8.1 实数的概念',
        tag: '已完成',
        meta: '第1课时 · 5月13日',
        unit: '第8章 一元一次不等式',
        teacher: '刘老师',
        pageCount: 6,
        state: _LessonState.done,
      ),
      _ArchiveLesson(
        title: '7.4 简易方程复习',
        tag: '已完成',
        meta: '第3课时 · 5月12日',
        linked: '已关联：单元复习课件 第18页',
        unit: '第7章 方程',
        teacher: '刘老师',
        pageCount: 11,
        state: _LessonState.done,
      ),
      _ArchiveLesson(
        title: '8.3 一元一次不等式组',
        tag: '未开始',
        meta: '等待上课自动创建',
        unit: '第8章 一元一次不等式',
        teacher: '刘老师',
        pageCount: 0,
        state: _LessonState.notStarted,
      ),
    ],
    '语文': [
      _ArchiveLesson(
        title: '草船借箭',
        tag: '老师课堂内容',
        meta: '第2课时 · 昨天 15:10',
        linked: '已关联：课文精讲课件 第12页',
        unit: '第二单元 古典名著',
        teacher: '王老师',
        pageCount: 8,
        state: _LessonState.current,
      ),
      _ArchiveLesson(
        title: '草船借箭',
        tag: '已完成',
        meta: '第1课时 · 5月14日',
        unit: '第二单元 古典名著',
        teacher: '王老师',
        pageCount: 7,
        state: _LessonState.done,
      ),
      _ArchiveLesson(
        title: '景阳冈',
        tag: '已完成',
        meta: '第2课时 · 5月13日',
        linked: '已关联：人物描写讲解 第8页',
        unit: '第二单元 古典名著',
        teacher: '王老师',
        pageCount: 9,
        state: _LessonState.done,
      ),
      _ArchiveLesson(
        title: '猴王出世',
        tag: '已完成',
        meta: '第1课时 · 5月10日',
        unit: '第二单元 古典名著',
        teacher: '王老师',
        pageCount: 6,
        state: _LessonState.done,
      ),
      _ArchiveLesson(
        title: '习作：写读后感',
        tag: '未开始',
        meta: '等待上课自动创建',
        unit: '第二单元 古典名著',
        teacher: '王老师',
        pageCount: 0,
        state: _LessonState.notStarted,
      ),
    ],
    '英语': [
      _ArchiveLesson(
        title: 'Unit 4 When is the art show?',
        tag: '老师课堂内容',
        meta: 'Part B · 周三 10:35',
        linked: '已关联：Unit 4 课件 第21页',
        unit: 'Unit 4',
        teacher: 'Anna老师',
        pageCount: 10,
        state: _LessonState.current,
      ),
      _ArchiveLesson(
        title: 'Ordinal numbers',
        tag: '已完成',
        meta: 'Grammar · 周二 10:30',
        unit: 'Unit 4',
        teacher: 'Anna老师',
        pageCount: 5,
        state: _LessonState.done,
      ),
      _ArchiveLesson(
        title: 'Read and write',
        tag: '已完成',
        meta: 'Reading · 5月13日',
        linked: '已关联：阅读音频 第3段',
        unit: 'Unit 3',
        teacher: 'Anna老师',
        pageCount: 7,
        state: _LessonState.done,
      ),
      _ArchiveLesson(
        title: 'Unit 5 vocabulary preview',
        tag: '未开始',
        meta: '等待上课自动创建',
        unit: 'Unit 5',
        teacher: 'Anna老师',
        pageCount: 0,
        state: _LessonState.notStarted,
      ),
    ],
    '科学': [
      _ArchiveLesson(
        title: '物体的沉与浮',
        tag: '老师课堂内容',
        meta: '实验课 · 周二 14:20',
        linked: '已关联：实验记录单 第2页',
        unit: '第三单元 物质变化',
        teacher: '陈老师',
        pageCount: 6,
        state: _LessonState.current,
      ),
      _ArchiveLesson(
        title: '液体中的浮力',
        tag: '已完成',
        meta: '第1课时 · 5月13日',
        unit: '第三单元 物质变化',
        teacher: '陈老师',
        pageCount: 8,
        state: _LessonState.done,
      ),
      _ArchiveLesson(
        title: '实验：改变沉浮',
        tag: '已完成',
        meta: '实验课 · 5月11日',
        linked: '已关联：课堂照片 4张',
        unit: '第三单元 物质变化',
        teacher: '陈老师',
        pageCount: 5,
        state: _LessonState.done,
      ),
      _ArchiveLesson(
        title: '热传递',
        tag: '未开始',
        meta: '等待上课自动创建',
        unit: '第四单元 能量',
        teacher: '陈老师',
        pageCount: 0,
        state: _LessonState.notStarted,
      ),
    ],
    '道德与法治': [
      _ArchiveLesson(
        title: '公共生活靠大家',
        tag: '老师课堂内容',
        meta: '第1课时 · 周一 11:05',
        linked: '已关联：生活案例讨论 第6页',
        unit: '第三单元 我们的公共生活',
        teacher: '周老师',
        pageCount: 5,
        state: _LessonState.current,
      ),
      _ArchiveLesson(
        title: '维护公共利益',
        tag: '已完成',
        meta: '第2课时 · 5月10日',
        unit: '第三单元 我们的公共生活',
        teacher: '周老师',
        pageCount: 6,
        state: _LessonState.done,
      ),
      _ArchiveLesson(
        title: '社区服务记录',
        tag: '已完成',
        meta: '实践课 · 5月8日',
        linked: '已关联：小组汇报 第3页',
        unit: '第三单元 我们的公共生活',
        teacher: '周老师',
        pageCount: 4,
        state: _LessonState.done,
      ),
      _ArchiveLesson(
        title: '法律保护我们成长',
        tag: '未开始',
        meta: '等待上课自动创建',
        unit: '第四单元 法治社会',
        teacher: '周老师',
        pageCount: 0,
        state: _LessonState.notStarted,
      ),
    ],
  };

  List<_ArchiveLesson> get _lessons {
    return _lessonMap[_subject.name] ?? _lessonMap['数学']!;
  }

  String get _chapterTitle => '${_subject.name} · 本学期课堂笔记';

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
                children: [Expanded(child: _middle(lessons))],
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
            child: Icon(
              Icons.arrow_back_rounded,
              size: 26,
              color: AppColors.textTitle,
            ),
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
        _miniPill(
          '$_termLessonCount 节课',
          AppColors.brand,
          AppColors.brandSurface,
        ),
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
          Text(
            '搜索课题或笔记',
            style: TextStyle(fontSize: 13.5, color: AppColors.textHint),
          ),
        ],
      ),
    );
  }

  Widget _miniPill(String text, Color color, Color bg) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(10),
      ),
      child: Text(
        text,
        style: TextStyle(
          fontSize: 13,
          fontWeight: FontWeight.w700,
          color: color,
        ),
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
          Text(
            text,
            style: TextStyle(
              fontSize: 12.5,
              fontWeight: FontWeight.w600,
              color: color,
            ),
          ),
        ],
      ),
    );
  }

  // ── 中栏：章节 + 课时时间线 ───────────────────────────
  Widget _middle(List<_ArchiveLesson> lessons) {
    final generated = lessons.where((l) => l.state != _LessonState.notStarted);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            Expanded(
              child: Text(
                _chapterTitle,
                style: const TextStyle(
                  fontSize: 17,
                  fontWeight: FontWeight.w800,
                  color: AppColors.textTitle,
                ),
              ),
            ),
            _toolbarChip(Icons.sort_rounded, '按最近更新'),
            const SizedBox(width: 8),
            _toolbarChip(Icons.filter_list_rounded, '全部状态'),
          ],
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            _summaryTile('已生成', '${generated.length}', AppColors.brand),
            const SizedBox(width: 10),
            _summaryTile(
              '总页数',
              '${lessons.fold<int>(0, (sum, l) => sum + l.pageCount)}',
              AppColors.success,
            ),
            const SizedBox(width: 10),
            _summaryTile(
              '有课件关联',
              '${lessons.where((l) => l.linked != null).length}',
              AppColors.subjectPurple,
            ),
          ],
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            const Text('笔记清单', style: _ListHeaderStyle()),
            const SizedBox(width: 8),
            Text(
              '${lessons.length} 条',
              style: const TextStyle(fontSize: 12, color: AppColors.textHint),
            ),
            const Spacer(),
            const Icon(
              Icons.view_agenda_outlined,
              size: 16,
              color: AppColors.textMuted,
            ),
            const SizedBox(width: 4),
            const Text(
              '按课时归档',
              style: TextStyle(fontSize: 12, color: AppColors.textMuted),
            ),
          ],
        ),
        const SizedBox(height: 8),
        Expanded(
          child: ListView.separated(
            padding: EdgeInsets.zero,
            itemCount: lessons.length,
            separatorBuilder: (_, _) => const SizedBox(height: 10),
            itemBuilder: (_, i) => _lessonListRow(i, lessons[i]),
          ),
        ),
        const SizedBox(height: 8),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
          decoration: BoxDecoration(
            color: AppColors.warning.withValues(alpha: 0.08),
            borderRadius: BorderRadius.circular(AppRadius.button),
            border: Border.all(
              color: AppColors.warning.withValues(alpha: 0.18),
            ),
          ),
          child: Row(
            children: const [
              Icon(
                Icons.lightbulb_outline_rounded,
                size: 15,
                color: AppColors.warning,
              ),
              SizedBox(width: 6),
              Expanded(
                child: Text(
                  '课堂笔记按学科、单元、课时自动归档；未开始课程会预留位置，上课后自动生成。',
                  style: TextStyle(fontSize: 12, color: AppColors.textMuted),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _toolbarChip(IconData icon, String label) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
      decoration: BoxDecoration(
        color: AppColors.cardBg,
        borderRadius: BorderRadius.circular(AppRadius.button),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 15, color: AppColors.textMuted),
          const SizedBox(width: 5),
          Text(
            label,
            style: const TextStyle(
              fontSize: 12.5,
              fontWeight: FontWeight.w600,
              color: AppColors.textBody,
            ),
          ),
        ],
      ),
    );
  }

  Widget _summaryTile(String label, String value, Color color) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        decoration: BoxDecoration(
          color: color.withValues(alpha: 0.09),
          borderRadius: BorderRadius.circular(AppRadius.button),
          border: Border.all(color: color.withValues(alpha: 0.16)),
        ),
        child: Row(
          children: [
            Text(
              value,
              style: TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.w900,
                color: color,
              ),
            ),
            const SizedBox(width: 8),
            Text(
              label,
              style: const TextStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w600,
                color: AppColors.textBody,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _lessonListRow(int index, _ArchiveLesson l) {
    final selected = index == _selected;
    final disabled = l.state == _LessonState.notStarted;
    return InkWell(
      onTap: disabled ? null : () => setState(() => _selected = index),
      borderRadius: BorderRadius.circular(AppRadius.card),
      child: AnimatedContainer(
        duration: AppMotion.fast,
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: selected ? AppColors.brandTint : AppColors.cardBg,
          borderRadius: BorderRadius.circular(AppRadius.card),
          border: Border.all(
            color: selected ? AppColors.brand : AppColors.border,
            width: selected ? 1.6 : 1,
          ),
          boxShadow: selected ? AppShadows.control : null,
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            _MiniThumb(disabled: disabled, color: _subject.color),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          l.title,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w800,
                            color: AppColors.textTitle,
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      _tagPill(l),
                    ],
                  ),
                  const SizedBox(height: 7),
                  Wrap(
                    spacing: 8,
                    runSpacing: 6,
                    children: [
                      _metaChip(Icons.layers_outlined, l.unit),
                      _metaChip(Icons.event_note_outlined, l.meta),
                      _metaChip(Icons.person_outline_rounded, l.teacher),
                      _metaChip(
                        Icons.description_outlined,
                        l.pageCount == 0 ? '待生成' : '${l.pageCount} 页',
                      ),
                    ],
                  ),
                  if (l.linked != null) ...[
                    const SizedBox(height: 7),
                    Row(
                      children: [
                        const Icon(
                          Icons.link_rounded,
                          size: 13,
                          color: AppColors.brandSoft,
                        ),
                        const SizedBox(width: 4),
                        Expanded(
                          child: Text(
                            l.linked!,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 12,
                              color: AppColors.brandSoft,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ],
              ),
            ),
            const SizedBox(width: 12),
            SizedBox(width: 88, child: _openButton(l, selected, disabled)),
          ],
        ),
      ),
    );
  }

  Widget _metaChip(IconData icon, String text) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 4),
      decoration: BoxDecoration(
        color: AppColors.chromeBg,
        borderRadius: BorderRadius.circular(7),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 12, color: AppColors.textMuted),
          const SizedBox(width: 4),
          ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 132),
            child: Text(
              text,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 11.5, color: AppColors.textBody),
            ),
          ),
        ],
      ),
    );
  }

  // ignore: unused_element
  Widget _lessonCard(_ArchiveLesson l, bool selected) {
    final disabled = l.state == _LessonState.notStarted;
    return InkWell(
      onTap: disabled
          ? null
          : () => setState(() => _selected = _lessons.indexOf(l)),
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
                    style: const TextStyle(
                      fontSize: 12.5,
                      color: AppColors.textMuted,
                    ),
                  ),
                  if (l.linked != null) ...[
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        const Icon(
                          Icons.link_rounded,
                          size: 14,
                          color: AppColors.brandSoft,
                        ),
                        const SizedBox(width: 4),
                        Flexible(
                          child: Text(
                            l.linked!,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              fontSize: 12,
                              color: AppColors.brandSoft,
                            ),
                          ),
                        ),
                        const Icon(
                          Icons.chevron_right_rounded,
                          size: 15,
                          color: AppColors.brandSoft,
                        ),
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
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(6),
      ),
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
        child: const Text(
          '未生成',
          style: TextStyle(
            fontSize: 13,
            color: AppColors.textHint,
            fontWeight: FontWeight.w600,
          ),
        ),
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
          child: const Text(
            '打开笔记',
            style: TextStyle(
              fontSize: 13,
              color: Colors.white,
              fontWeight: FontWeight.w700,
            ),
          ),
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
        child: const Text(
          '打开笔记',
          style: TextStyle(
            fontSize: 13,
            color: AppColors.brand,
            fontWeight: FontWeight.w600,
          ),
        ),
      ),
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
          ? const Icon(
              Icons.description_outlined,
              size: 22,
              color: AppColors.textHint,
            )
          : CustomPaint(painter: _MiniThumbPainter(color: color)),
    );
  }
}

class _ListHeaderStyle extends TextStyle {
  const _ListHeaderStyle()
    : super(
        fontSize: 12.5,
        fontWeight: FontWeight.w700,
        color: AppColors.textMuted,
      );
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
