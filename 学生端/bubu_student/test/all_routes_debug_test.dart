import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:bubu_student/app/app_shell.dart';
import 'package:bubu_student/core/widgets/tablet_frame.dart';
import 'package:bubu_student/features/homework/homework_list_page.dart';
import 'package:bubu_student/features/homework/homework_history_page.dart';
import 'package:bubu_student/features/homework/answer_page.dart';
import 'package:bubu_student/features/homework/answer_photo_page.dart';
import 'package:bubu_student/features/homework/answer_record_page.dart';
import 'package:bubu_student/features/homework/wrong_book_page.dart';
import 'package:bubu_student/features/homework/wrong_book_detail_page.dart';
import 'package:bubu_student/features/homework/wrong_book_similar_page.dart';
import 'package:bubu_student/features/homework/result_page.dart';
import 'package:bubu_student/features/classroom/classroom_quiz_page.dart';
import 'package:bubu_student/features/classroom/lecture_page.dart';
import 'package:bubu_student/features/courseware/courseware_page.dart';
import 'package:bubu_student/features/textbook/textbook_shelf_page.dart';
import 'package:bubu_student/features/textbook/textbook_reader_page.dart';
import 'package:bubu_student/features/textbook/data/textbook_catalog.dart';
import 'package:bubu_student/features/notes/notes_overview_page.dart';
import 'package:bubu_student/features/notes/notes_subject_page.dart';
import 'package:bubu_student/features/notes/notes_edit_page.dart';
import 'package:bubu_student/features/notes/notes_data.dart';
import 'package:bubu_student/data/mock_quiz_data.dart';
import 'package:bubu_student/data/learning_store.dart';
import 'package:bubu_student/data/models/homework.dart';

bool _isBenignImageError(String s) =>
    s.contains('failed to precache') ||
    s.contains('Unable to load asset') ||
    s.contains('HTTP request failed') ||
    s.contains('resolving an image codec') ||
    s.contains('IMAGE RESOURCE SERVICE');

Future<String?> _probe(WidgetTester tester, String name, Widget child) async {
  // 接管错误处理：缺资源图（封面/内页未导入）的 precache 错误属预期数据缺口
  // （UI 已用 errorBuilder 兜底），收进自己的桶不进框架待处理列表，避免
  // "Multiple exceptions" 误判；只有真正的布局/构建异常才算渲染失败。
  final captured = <String>[];
  final prevOnError = FlutterError.onError;
  FlutterError.onError = (FlutterErrorDetails details) {
    captured.add(details.exceptionAsString());
  };
  try {
    await tester.pumpWidget(MaterialApp(home: TabletFrame(child: child)));
    await tester.pump(const Duration(milliseconds: 350));
    await tester.pump(const Duration(milliseconds: 400));
  } catch (e) {
    FlutterError.onError = prevOnError;
    return '$name => THROW: $e';
  }
  FlutterError.onError = prevOnError;
  while (tester.takeException() != null) {}
  for (final s in captured) {
    if (!_isBenignImageError(s)) return '$name => EXCEPTION: $s';
  }
  return null;
}

void main() {
  final hw = LearningStore.instance.homeworks.first;

  testWidgets('all routes render at 1024x768', (tester) async {
    tester.view.physicalSize = const Size(1024, 768);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    final routes = <String, Widget>{
      'AppShell(home)': const AppShell(),
      'AppShell(homework tab2)': const AppShell(initialTab: 2),
      'HomeworkListPage': const HomeworkListPage(
        initialTab: HomeworkStatus.todo,
      ),
      'HomeworkHistoryPage': const HomeworkHistoryPage(),
      'AnswerPage': AnswerPage(homework: hw),
      'AnswerPhotoPage': const AnswerPhotoPage(),
      'AnswerRecordPage': const AnswerRecordPage(),
      'WrongBookPage': const WrongBookPage(),
      'WrongBookDetailPage': const WrongBookDetailPage(subject: Subject.math),
      'WrongBookSimilarPage': const WrongBookSimilarPage(knowledge: '一元一次不等式'),
      'ResultPage': ResultPage(homework: hw),
      'ClassroomQuizPage': const ClassroomQuizPage(),
      'LecturePage': LecturePage(
        questions: MockQuiz.classroomQuizQuestions,
        title: MockQuiz.classroomQuizTitle,
      ),
      'CoursewarePage': const CoursewarePage(),
      'TextbookShelfPage': const TextbookShelfPage(),
      'TextbookReaderPage(free)': TextbookReaderPage(
        textbook: TextbookCatalog.grade5Up.first,
      ),
      'TextbookReaderPage(class)': TextbookReaderPage(
        textbook: TextbookCatalog.grade5Up.first,
        classMode: true,
      ),
      'NotesOverviewPage': const NotesOverviewPage(),
      'NotesSubjectPage(math)': const NotesSubjectPage(),
      'NotesSubjectPage(science)': const NotesSubjectPage(
        subject: NoteSubject.science,
      ),
      'NotesEditPage': const NotesEditPage(),
    };

    final failures = <String>[];
    for (final entry in routes.entries) {
      final err = await _probe(tester, entry.key, entry.value);
      // ignore: avoid_print
      print('[ROUTE] ${entry.key}: ${err == null ? 'OK' : err}');
      if (err != null) failures.add(err);
    }

    expect(failures, isEmpty, reason: failures.join('\n'));
  });
}
