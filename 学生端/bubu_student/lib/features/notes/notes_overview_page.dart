import 'package:flutter/material.dart';

import '../../app/tokens.dart';
import '../../core/widgets/status_chip.dart';
import 'notes_data.dart';

/// 课堂笔记 · GoodNotes 式笔记本书架。
class NotesOverviewPage extends StatefulWidget {
  final VoidCallback? onBack;
  final void Function(SubjectNotes subject)? onOpenSubject;
  final void Function(LessonNote note)? onOpenNote;

  const NotesOverviewPage({
    super.key,
    this.onBack,
    this.onOpenSubject,
    this.onOpenNote,
  });

  @override
  State<NotesOverviewPage> createState() => _NotesOverviewPageState();
}

class _NotesOverviewPageState extends State<NotesOverviewPage> {
  String _scope = '全部';
  String _query = '';
  late final List<_Notebook> _notebooks = [
    for (final subject in NotesRepository.subjects)
      _Notebook.fromSubject(subject),
  ];

  List<_Notebook> get _filteredNotebooks {
    final query = _query.trim();
    final result = _notebooks.where((book) {
      final scopeMatched = _scope == '全部' || book.subject.name == _scope;
      final queryMatched =
          query.isEmpty ||
          book.title.contains(query) ||
          book.subject.name.contains(query) ||
          book.recentTitle.contains(query);
      return scopeMatched && queryMatched;
    }).toList();
    result.sort((a, b) => b.updatedOrder.compareTo(a.updatedOrder));
    return result;
  }

  void _openNotebook(_Notebook book) {
    final subject = NotesRepository.subjects.firstWhere(
      (item) => item.subject.name == book.subject.name,
      orElse: () => NotesRepository.subjects.first,
    );
    widget.onOpenSubject?.call(subject);
  }

  Future<void> _createNotebook() async {
    final created = await showDialog<_Notebook>(
      context: context,
      builder: (_) => _CreateNotebookDialog(index: _notebooks.length),
    );
    if (created == null) return;
    setState(() => _notebooks.insert(0, created));
  }

  @override
  Widget build(BuildContext context) {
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
            const SizedBox(height: 14),
            Expanded(
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  SizedBox(width: 168, child: _sidebar()),
                  const SizedBox(width: 16),
                  Expanded(child: _library()),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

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
        const Text(
          '课堂笔记',
          style: TextStyle(
            fontSize: 26,
            fontWeight: FontWeight.w900,
            color: AppColors.textTitle,
            height: 1.1,
          ),
        ),
        const SizedBox(width: 12),
        const Text(
          '笔记本 · 自动同步课堂内容',
          style: TextStyle(fontSize: 14, color: AppColors.textMuted),
        ),
        const Spacer(),
        const StatusGroupChip(
          padding: EdgeInsets.symmetric(horizontal: 14, vertical: 9),
          items: [
            StatusItem(
              icon: Icons.tablet_mac_rounded,
              label: '平板已连接',
              iconColor: AppColors.brand,
            ),
            StatusItem(
              icon: Icons.cloud_done_outlined,
              label: '云同步完成',
              iconColor: AppColors.brandSoft,
            ),
          ],
        ),
        const SizedBox(width: AppSpacing.md),
        _timetableButton(),
      ],
    );
  }

  Widget _timetableButton() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 11),
      decoration: BoxDecoration(
        color: AppColors.cardBg,
        borderRadius: BorderRadius.circular(AppRadius.button + 2),
        border: Border.all(color: AppColors.brand, width: 1.4),
      ),
      child: const Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.calendar_today_rounded, size: 18, color: AppColors.brand),
          SizedBox(width: 6),
          Text(
            '课表',
            style: TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w700,
              color: AppColors.brand,
            ),
          ),
        ],
      ),
    );
  }

  Widget _sidebar() {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: _panelDecoration(),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            '资料库',
            style: TextStyle(
              fontSize: 15,
              color: AppColors.textTitle,
              fontWeight: FontWeight.w900,
            ),
          ),
          const SizedBox(height: 12),
          _scopeButton('全部', Icons.library_books_rounded),
          const SizedBox(height: 6),
          for (final subject in _subjects) ...[
            _scopeButton(subject.name, subject.icon, color: subject.color),
            const SizedBox(height: 6),
          ],
          const SizedBox(height: 8),
          const Divider(color: AppColors.border),
          const SizedBox(height: 10),
          _metric('笔记本', '${_notebooks.length} 本'),
          const SizedBox(height: 8),
          _metric(
            '总页数',
            '${_notebooks.fold<int>(0, (sum, b) => sum + b.pageCount)} 页',
          ),
          const Spacer(),
          _storageLine('云空间', 0.28),
          const SizedBox(height: 8),
          _storageLine('本地缓存', 0.16),
        ],
      ),
    );
  }

  Widget _scopeButton(String label, IconData icon, {Color? color}) {
    final selected = _scope == label;
    final effective = color ?? AppColors.brand;
    return InkWell(
      onTap: () => setState(() => _scope = label),
      borderRadius: BorderRadius.circular(12),
      child: AnimatedContainer(
        duration: AppMotion.fast,
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
        decoration: BoxDecoration(
          color: selected ? effective.withValues(alpha: 0.12) : Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: selected
                ? effective.withValues(alpha: 0.34)
                : AppColors.border,
          ),
        ),
        child: Row(
          children: [
            Icon(
              icon,
              size: 17,
              color: selected ? effective : AppColors.textMuted,
            ),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  color: selected ? AppColors.textTitle : AppColors.textBody,
                  fontSize: 12.5,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _metric(String label, String value) {
    return Row(
      children: [
        Expanded(
          child: Text(
            label,
            style: const TextStyle(fontSize: 12, color: AppColors.textMuted),
          ),
        ),
        Text(
          value,
          style: const TextStyle(
            fontSize: 12,
            color: AppColors.textTitle,
            fontWeight: FontWeight.w900,
          ),
        ),
      ],
    );
  }

  Widget _storageLine(String label, double value) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: const TextStyle(
            fontSize: 12,
            color: AppColors.textMuted,
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: 6),
        ClipRRect(
          borderRadius: BorderRadius.circular(999),
          child: LinearProgressIndicator(
            value: value,
            minHeight: 7,
            backgroundColor: AppColors.pageBg,
            valueColor: const AlwaysStoppedAnimation<Color>(AppColors.brand),
          ),
        ),
      ],
    );
  }

  Widget _library() {
    final books = _filteredNotebooks;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _libraryToolbar(books.length),
        const SizedBox(height: 14),
        Expanded(
          child: GridView.builder(
            padding: EdgeInsets.zero,
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 4,
              mainAxisSpacing: 16,
              crossAxisSpacing: 16,
              childAspectRatio: 0.78,
            ),
            itemCount: books.length + 1,
            itemBuilder: (context, index) {
              if (index == 0) return _newNotebookCard();
              return _notebookCard(books[index - 1]);
            },
          ),
        ),
      ],
    );
  }

  Widget _libraryToolbar(int count) {
    return Container(
      height: 62,
      padding: const EdgeInsets.symmetric(horizontal: 16),
      decoration: _panelDecoration(),
      child: Row(
        children: [
          Text(
            _scope == '全部' ? '全部笔记本' : '$_scope笔记本',
            style: const TextStyle(
              fontSize: 17,
              color: AppColors.textTitle,
              fontWeight: FontWeight.w900,
            ),
          ),
          const SizedBox(width: 10),
          Text(
            '$count 本',
            style: const TextStyle(
              fontSize: 12.5,
              color: AppColors.textMuted,
              fontWeight: FontWeight.w700,
            ),
          ),
          const Spacer(),
          SizedBox(
            width: 230,
            height: 38,
            child: TextField(
              onChanged: (value) => setState(() => _query = value),
              decoration: InputDecoration(
                hintText: '搜索笔记本',
                prefixIcon: const Icon(Icons.search_rounded, size: 19),
                filled: true,
                fillColor: AppColors.chromeBg,
                contentPadding: EdgeInsets.zero,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(13),
                  borderSide: const BorderSide(color: AppColors.border),
                ),
                enabledBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(13),
                  borderSide: const BorderSide(color: AppColors.border),
                ),
                focusedBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(13),
                  borderSide: const BorderSide(color: AppColors.brand),
                ),
              ),
            ),
          ),
          const SizedBox(width: 10),
          _toolbarChip(Icons.schedule_rounded, '最近更新'),
          const SizedBox(width: 10),
          FilledButton.icon(
            onPressed: _createNotebook,
            icon: const Icon(Icons.add_rounded, size: 19),
            label: const Text('新建笔记本'),
            style: FilledButton.styleFrom(
              minimumSize: const Size(126, 38),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(13),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _toolbarChip(IconData icon, String label) {
    return Container(
      height: 38,
      padding: const EdgeInsets.symmetric(horizontal: 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(13),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        children: [
          Icon(icon, size: 17, color: AppColors.textMuted),
          const SizedBox(width: 6),
          Text(
            label,
            style: const TextStyle(
              fontSize: 12.5,
              color: AppColors.textBody,
              fontWeight: FontWeight.w800,
            ),
          ),
        ],
      ),
    );
  }

  Widget _newNotebookCard() {
    return InkWell(
      onTap: _createNotebook,
      borderRadius: BorderRadius.circular(18),
      child: Container(
        decoration: BoxDecoration(
          color: Colors.white.withValues(alpha: 0.72),
          borderRadius: BorderRadius.circular(18),
          border: Border.all(
            color: AppColors.borderStrong,
            width: 1.2,
            strokeAlign: BorderSide.strokeAlignInside,
          ),
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              width: 52,
              height: 52,
              decoration: BoxDecoration(
                color: AppColors.brandTint,
                shape: BoxShape.circle,
                border: Border.all(color: AppColors.border),
              ),
              child: const Icon(
                Icons.add_rounded,
                color: AppColors.brand,
                size: 28,
              ),
            ),
            const SizedBox(height: 12),
            const Text(
              '新建笔记本',
              style: TextStyle(
                color: AppColors.textTitle,
                fontSize: 14,
                fontWeight: FontWeight.w900,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _notebookCard(_Notebook book) {
    return InkWell(
      onTap: () => _openNotebook(book),
      borderRadius: BorderRadius.circular(18),
      child: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: AppColors.border),
          boxShadow: AppShadows.card,
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(12, 12, 12, 0),
                child: _NotebookCover(book: book),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(13, 10, 13, 12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    book.title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 14.5,
                      color: AppColors.textTitle,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                  const SizedBox(height: 5),
                  Text(
                    '${book.pageCount} 页 · ${book.updatedLabel}',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 11.5,
                      color: AppColors.textMuted,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  BoxDecoration _panelDecoration() => BoxDecoration(
    color: AppColors.cardBg,
    borderRadius: BorderRadius.circular(AppRadius.card),
    border: Border.all(color: AppColors.border),
    boxShadow: AppShadows.card,
  );
}

class _NotebookCover extends StatelessWidget {
  final _Notebook book;

  const _NotebookCover({required this.book});

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: book.subject.bg,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: book.subject.color.withValues(alpha: 0.16)),
      ),
      child: Stack(
        children: [
          Positioned(
            left: 0,
            top: 0,
            bottom: 0,
            width: 9,
            child: DecoratedBox(
              decoration: BoxDecoration(
                color: book.subject.color,
                borderRadius: const BorderRadius.horizontal(
                  left: Radius.circular(14),
                ),
              ),
            ),
          ),
          Positioned(
            left: 23,
            top: 18,
            right: 18,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(book.subject.icon, color: book.subject.color, size: 25),
                const SizedBox(height: 16),
                Text(
                  book.subject.name,
                  style: TextStyle(
                    color: book.subject.color,
                    fontSize: 12,
                    fontWeight: FontWeight.w900,
                  ),
                ),
                const SizedBox(height: 7),
                Container(
                  width: double.infinity,
                  height: 6,
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.72),
                    borderRadius: BorderRadius.circular(999),
                  ),
                ),
                const SizedBox(height: 7),
                Container(
                  width: 86,
                  height: 6,
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.72),
                    borderRadius: BorderRadius.circular(999),
                  ),
                ),
              ],
            ),
          ),
          Positioned(
            right: 13,
            bottom: 12,
            child: Icon(
              Icons.edit_note_rounded,
              size: 22,
              color: book.subject.color.withValues(alpha: 0.75),
            ),
          ),
        ],
      ),
    );
  }
}

class _CreateNotebookDialog extends StatefulWidget {
  final int index;

  const _CreateNotebookDialog({required this.index});

  @override
  State<_CreateNotebookDialog> createState() => _CreateNotebookDialogState();
}

class _CreateNotebookDialogState extends State<_CreateNotebookDialog> {
  late final TextEditingController _controller;
  NoteSubject _selected = NoteSubject.math;

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _submit() {
    final title = _controller.text.trim();
    if (title.isEmpty) return;
    Navigator.of(context).pop(
      _Notebook.manual(title: title, subject: _selected, index: widget.index),
    );
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      backgroundColor: Colors.white,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
      titlePadding: const EdgeInsets.fromLTRB(24, 22, 24, 0),
      contentPadding: const EdgeInsets.fromLTRB(24, 14, 24, 8),
      actionsPadding: const EdgeInsets.fromLTRB(24, 0, 24, 20),
      title: const Text(
        '新建笔记本',
        style: TextStyle(
          color: AppColors.textTitle,
          fontWeight: FontWeight.w900,
        ),
      ),
      content: SizedBox(
        width: 420,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            TextField(
              controller: _controller,
              autofocus: true,
              onSubmitted: (_) => _submit(),
              decoration: InputDecoration(
                hintText: '笔记本名称',
                filled: true,
                fillColor: AppColors.chromeBg,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(14),
                  borderSide: const BorderSide(color: AppColors.border),
                ),
                enabledBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(14),
                  borderSide: const BorderSide(color: AppColors.border),
                ),
                focusedBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(14),
                  borderSide: const BorderSide(color: AppColors.brand),
                ),
              ),
            ),
            const SizedBox(height: 16),
            const Text(
              '学科',
              style: TextStyle(
                fontSize: 13,
                color: AppColors.textMuted,
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 10),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final subject in _subjects)
                  ChoiceChip(
                    label: Text(subject.name),
                    selected: identical(_selected, subject),
                    onSelected: (_) => setState(() => _selected = subject),
                    labelStyle: TextStyle(
                      color: identical(_selected, subject)
                          ? Colors.white
                          : AppColors.textBody,
                      fontWeight: FontWeight.w800,
                    ),
                    selectedColor: subject.color,
                    backgroundColor: AppColors.chromeBg,
                    side: BorderSide(
                      color: identical(_selected, subject)
                          ? subject.color
                          : AppColors.border,
                    ),
                  ),
              ],
            ),
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: const Text('取消'),
        ),
        FilledButton(onPressed: _submit, child: const Text('创建')),
      ],
    );
  }
}

class _Notebook {
  final String title;
  final NoteSubject subject;
  final String recentTitle;
  final String updatedLabel;
  final int updatedOrder;
  final int pageCount;

  const _Notebook({
    required this.title,
    required this.subject,
    required this.recentTitle,
    required this.updatedLabel,
    required this.updatedOrder,
    required this.pageCount,
  });

  factory _Notebook.fromSubject(SubjectNotes subject) {
    return _Notebook(
      title: '${subject.subject.name}课堂笔记',
      subject: subject.subject,
      recentTitle: subject.recentTitle,
      updatedLabel: subject.recentDate,
      updatedOrder: _orderFor(subject.recentDate),
      pageCount: subject.lessons.fold<int>(
        0,
        (sum, lesson) => sum + lesson.pageCount,
      ),
    );
  }

  factory _Notebook.manual({
    required String title,
    required NoteSubject subject,
    required int index,
  }) {
    return _Notebook(
      title: title,
      subject: subject,
      recentTitle: '空白笔记本',
      updatedLabel: '刚刚',
      updatedOrder: 900000 + index,
      pageCount: 0,
    );
  }

  static int _orderFor(String label) {
    if (label.startsWith('今天')) return 800000;
    if (label.startsWith('昨天')) return 700000;
    if (label.startsWith('周三')) return 600000;
    if (label.startsWith('周二')) return 500000;
    if (label.startsWith('周一')) return 400000;
    return 100000;
  }
}

const _subjects = [
  NoteSubject.math,
  NoteSubject.chinese,
  NoteSubject.english,
  NoteSubject.science,
  NoteSubject.moral,
];
