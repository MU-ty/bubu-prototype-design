import 'package:flutter/material.dart';

import '../core/widgets/bottom_tab_bar.dart';
import '../core/widgets/motion.dart';
import '../core/widgets/tablet_frame.dart';
import '../core/platform_location.dart';
import '../data/models/homework.dart';
import '../data/whiteboard_signal_bridge.dart';
import '../features/classroom/classroom_quiz_page.dart';
import '../features/courseware/courseware_page.dart';
import '../features/home/home_page.dart';
import '../features/homework/answer_page.dart';
import '../features/homework/homework_home_page.dart';
import '../features/homework/wrong_book_page.dart';
import '../features/notes/notes_overview_page.dart';
import '../features/notes/notes_subject_page.dart';
import '../features/study/study_page.dart';
import '../features/textbook/textbook_shelf_page.dart';
import 'tokens.dart';

/// 学生端整体壳：中 业务页面 + 下 底部 Tab。
class AppShell extends StatefulWidget {
  final int initialTab;
  const AppShell({super.key, this.initialTab = 0});

  @override
  State<AppShell> createState() => _AppShellState();
}

class _AppShellState extends State<AppShell> {
  late int _index = widget.initialTab;
  late final PageController _pageController;
  final WhiteboardSignalBridge _whiteboardSignal =
      WhiteboardSignalBridge.instance;

  @override
  void initState() {
    super.initState();
    _pageController = PageController(initialPage: _index);
    if (_index == 0) {
      replaceBrowserHrefWithHome();
    }
    _whiteboardSignal.addListener(_handleWhiteboardSignal);
  }

  @override
  void dispose() {
    _whiteboardSignal.removeListener(_handleWhiteboardSignal);
    _pageController.dispose();
    super.dispose();
  }

  void _handleWhiteboardSignal() {
    final signal = _whiteboardSignal.consumePendingPractice();
    if (signal == null || !mounted) return;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      Navigator.of(context).push(
        bubuPageRoute(
          builder: (_) => TabletFrame(
            child: ClassroomQuizPage(
              title: signal.title,
              questions: signal.questions,
              sessionId: signal.sessionId,
            ),
          ),
        ),
      );
    });
  }

  void _openTextbookShelf() {
    Navigator.of(context).push(
      bubuPageRoute(
        builder: (_) => const TabletFrame(child: TextbookShelfPage()),
      ),
    );
  }

  void _openCourseware() {
    Navigator.of(context).push(
      bubuPageRoute(builder: (_) => const TabletFrame(child: CoursewarePage())),
    );
  }

  void _openHomeworkAnswer(Homework hw) {
    if (hw.questions.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('「${hw.title}」暂无可作答题目'),
          duration: const Duration(seconds: 1),
        ),
      );
      return;
    }
    Navigator.of(context).push(
      bubuPageRoute(
        builder: (_) => TabletFrame(child: AnswerPage(homework: hw)),
      ),
    );
  }

  void _openWrongBook() {
    Navigator.of(context).push(
      bubuPageRoute(builder: (_) => const TabletFrame(child: WrongBookPage())),
    );
  }

  void _openNotes() {
    Navigator.of(context).push(
      bubuPageRoute(
        builder: (_) => TabletFrame(
          child: NotesOverviewPage(
            onOpenSubject: (s) => Navigator.of(context).push(
              bubuPageRoute(
                builder: (_) =>
                    TabletFrame(child: NotesSubjectPage(subject: s.subject)),
              ),
            ),
          ),
        ),
      ),
    );
  }

  void _goToTab(int index) {
    if (index == _index) return;
    setState(() => _index = index);
    _pageController.animateToPage(
      index,
      duration: AppMotion.page,
      curve: AppMotion.pageCurve,
    );
  }

  @override
  Widget build(BuildContext context) {
    final pages = <Widget>[
      HomePage(
        onTextbookTap: _openTextbookShelf,
        onCoursewareTap: _openCourseware,
        onHomeworkTap: () => _goToTab(2),
        onWrongBookTap: _openWrongBook,
        onNotesTap: _openNotes,
      ),
      StudyPage(
        onTextbookTap: _openTextbookShelf,
        onCoursewareTap: _openCourseware,
        onNotesTap: _openNotes,
        onWrongBookTap: _openWrongBook,
      ),
      HomeworkHomePage(
        onBack: () => _goToTab(0),
        onEnterHomework: _openHomeworkAnswer,
        onOpenWrongBook: _openWrongBook,
      ),
      const _ComingSoonPage(label: '我的'),
    ];

    return Material(
      color: AppColors.pageBg,
      child: SafeArea(
        top: false,
        bottom: false,
        child: Column(
          children: [
            Expanded(
              child: PageView(
                controller: _pageController,
                physics: const PageScrollPhysics(),
                onPageChanged: (i) {
                  if (i != _index) setState(() => _index = i);
                },
                children: [
                  for (final page in pages) RepaintBoundary(child: page),
                ],
              ),
            ),
            BubuBottomTabBar(currentIndex: _index, onTap: _goToTab),
          ],
        ),
      ),
    );
  }
}

class _ComingSoonPage extends StatelessWidget {
  final String label;
  const _ComingSoonPage({required this.label});

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            Icons.construction_outlined,
            size: 56,
            color: AppColors.textHint,
          ),
          const SizedBox(height: 16),
          Text(
            '$label · 待复刻',
            style: const TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.w600,
              color: AppColors.textBody,
            ),
          ),
          const SizedBox(height: 8),
          const Text(
            '请先确认主页效果，再决定继续复刻其它页面',
            style: TextStyle(fontSize: 13, color: AppColors.textMuted),
          ),
        ],
      ),
    );
  }
}
