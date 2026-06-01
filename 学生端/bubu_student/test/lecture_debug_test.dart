import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:bubu_student/features/classroom/lecture_page.dart';
import 'package:bubu_student/features/classroom/classroom_quiz_page.dart';
import 'package:bubu_student/core/widgets/tablet_frame.dart';
import 'package:bubu_student/data/mock_quiz_data.dart';

void main() {
  testWidgets('LecturePage renders at 1024x768 without exception', (tester) async {
    tester.view.physicalSize = const Size(1024, 768);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    await tester.pumpWidget(
      MaterialApp(
        home: TabletFrame(
          child: LecturePage(
            questions: MockQuiz.classroomQuizQuestions,
            title: MockQuiz.classroomQuizTitle,
          ),
        ),
      ),
    );
    await tester.pump(const Duration(milliseconds: 300));
    expect(tester.takeException(), isNull);
  });

  testWidgets('ClassroomQuizPage renders at 1024x768 without exception', (tester) async {
    tester.view.physicalSize = const Size(1024, 768);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    await tester.pumpWidget(
      const MaterialApp(
        home: TabletFrame(child: ClassroomQuizPage()),
      ),
    );
    await tester.pump(const Duration(milliseconds: 300));
    expect(tester.takeException(), isNull);
  });
}
