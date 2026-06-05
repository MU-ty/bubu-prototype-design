import 'package:flutter/material.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/services.dart';

import 'app/app_shell.dart';
import 'core/api/api_config.dart';
import 'core/student_session.dart';
import 'features/auth/login_page.dart';
import 'app/theme.dart';
import 'core/widgets/tablet_frame.dart';
import 'features/homework/homework_list_page.dart';
import 'features/homework/homework_history_page.dart';
import 'features/homework/answer_page.dart';
import 'features/homework/answer_photo_page.dart';
import 'features/homework/answer_record_page.dart';
import 'features/homework/wrong_book_page.dart';
import 'features/homework/wrong_book_detail_page.dart';
import 'features/homework/wrong_book_similar_page.dart';
import 'features/homework/result_page.dart';
import 'features/classroom/classroom_quiz_page.dart';
import 'features/classroom/lecture_page.dart';
import 'features/courseware/courseware_page.dart';
import 'features/textbook/textbook_shelf_page.dart';
import 'features/textbook/textbook_reader_page.dart';
import 'features/textbook/data/textbook_catalog.dart';
import 'features/notes/notes_overview_page.dart';
import 'features/notes/notes_subject_page.dart';
import 'features/notes/notes_edit_page.dart';
import 'data/mock_quiz_data.dart';
import 'data/learning_store.dart';
import 'data/models/homework.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  // 启用触控重采样：将高频触摸事件对齐到帧时序，消除平板拖拽起步抖动
  GestureBinding.instance.resamplingEnabled = true;
  // 锁定横屏（与 Android Manifest 双重保险，覆盖 hot reload / Web 场景）。
  SystemChrome.setPreferredOrientations([
    DeviceOrientation.landscapeLeft,
    DeviceOrientation.landscapeRight,
  ]);
  runApp(const BubuStudentApp());
}

class BubuStudentApp extends StatefulWidget {
  const BubuStudentApp({super.key});

  @override
  State<BubuStudentApp> createState() => _BubuStudentAppState();
}

class _BubuStudentAppState extends State<BubuStudentApp> {
  bool _ready = !ApiConfig.useApi;
  bool _loggedIn = !ApiConfig.useApi;

  @override
  void initState() {
    super.initState();
    ErrorWidget.builder = (FlutterErrorDetails details) {
      return Material(
        color: const Color(0xFFB00020),
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Text(
            'RENDER ERROR\n\n${details.exceptionAsString()}\n\n${details.stack}',
            style: const TextStyle(
              color: Colors.white,
              fontSize: 12,
              fontFamily: 'monospace',
            ),
          ),
        ),
      );
    };
    if (ApiConfig.useApi) {
      _bootstrap();
    }
  }

  Future<void> _bootstrap() async {
    final ok = await StudentSession.instance.bootstrap();
    if (!mounted) return;
    setState(() {
      _loggedIn = ok;
      _ready = true;
    });
  }

  void _onLoginSuccess() => setState(() => _loggedIn = true);

  @override
  Widget build(BuildContext context) {
    if (!_ready) {
      return MaterialApp(
        debugShowCheckedModeBanner: false,
        theme: buildAppTheme(),
        home: const Scaffold(
          backgroundColor: Color(0xFFE8EBF2),
          body: Center(child: CircularProgressIndicator()),
        ),
      );
    }

    final home = ApiConfig.useApi && !_loggedIn
        ? LoginPage(onSuccess: _onLoginSuccess)
        : TabletFrame(child: Builder(builder: _debugHome));

    return MaterialApp(
      title: '步步学生端',
      debugShowCheckedModeBanner: false,
      theme: buildAppTheme(),
      home: home,
    );
  }

  /// 调试用：?page=list/history/homework 直达指定页面，方便 web-fetcher 截图验证。
  Widget _debugHome(BuildContext context) {
    final page = Uri.base.queryParameters['page'];
    void openHomework(Homework homework) {
      Navigator.of(context).push(
        MaterialPageRoute(
          builder: (_) => TabletFrame(child: AnswerPage(homework: homework)),
        ),
      );
    }

    void openWrongBook() {
      Navigator.of(context).push(
        MaterialPageRoute(
          builder: (_) => const TabletFrame(child: WrongBookPage()),
        ),
      );
    }

    void replaceWithHomeworkHome(BuildContext navContext) {
      Navigator.of(navContext).pushReplacement(
        MaterialPageRoute(
          builder: (_) => const TabletFrame(child: AppShell(initialTab: 2)),
        ),
      );
    }

    Widget wrongBookHome(BuildContext navContext, {VoidCallback? onBack}) {
      return WrongBookPage(
        onBack: onBack ?? () => replaceWithHomeworkHome(navContext),
      );
    }

    Widget wrongBookDetail(BuildContext navContext, {VoidCallback? onBack}) {
      return WrongBookDetailPage(
        subject: Subject.math,
        onBack:
            onBack ??
            () => Navigator.of(navContext).pushReplacement(
              MaterialPageRoute(
                builder: (routeContext) =>
                    TabletFrame(child: wrongBookHome(routeContext)),
              ),
            ),
      );
    }

    switch (page) {
      case 'homework':
        return const AppShell(initialTab: 2);
      case 'list':
        return HomeworkListPage(
          initialTab: HomeworkStatus.todo,
          onEnterHomework: openHomework,
          onOpenWrongBook: openWrongBook,
        );
      case 'list-submitted':
        return HomeworkListPage(
          initialTab: HomeworkStatus.submitted,
          onEnterHomework: openHomework,
          onOpenWrongBook: openWrongBook,
        );
      case 'history':
        return const HomeworkHistoryPage();
      case 'answer':
        return AnswerPage(homework: LearningStore.instance.homeworks.first);
      case 'answer-photo':
        return const AnswerPhotoPage();
      case 'answer-record':
        return const AnswerRecordPage();
      case 'wrongbook':
        return wrongBookHome(context);
      case 'wrongdetail':
        return wrongBookDetail(context);
      case 'wrong-similar':
        return WrongBookSimilarPage(
          knowledge: '一元一次不等式',
          onBack: () => Navigator.of(context).pushReplacement(
            MaterialPageRoute(
              builder: (routeContext) =>
                  TabletFrame(child: wrongBookDetail(routeContext)),
            ),
          ),
        );
      case 'result':
        return ResultPage(homework: LearningStore.instance.homeworks.first);
      case 'classroom':
        return const ClassroomQuizPage();
      case 'lecture':
        return LecturePage(
          questions: MockQuiz.classroomQuizQuestions,
          title: MockQuiz.classroomQuizTitle,
        );
      case 'courseware':
        return const CoursewarePage();
      case 'textbook':
        return TextbookShelfPage();
      case 'textbook-class':
        return TextbookReaderPage(
          textbook: TextbookCatalog.grade5Up.first,
          classMode: true,
        );
      case 'notes':
        return const NotesOverviewPage();
      case 'notes-subject':
        return const NotesSubjectPage();
      case 'notes-edit':
        return const NotesEditPage();
      case 'study':
        return const AppShell(initialTab: 1);
      default:
        return const AppShell();
    }
  }
}
