import 'package:bubu_student/core/widgets/tablet_frame.dart';
import 'package:bubu_student/features/notes/notes_overview_page.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('can create a new notebook from overview', (tester) async {
    tester.view.physicalSize = const Size(1024, 768);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    await tester.pumpWidget(
      const MaterialApp(home: TabletFrame(child: NotesOverviewPage())),
    );
    await tester.pump(const Duration(milliseconds: 350));

    expect(find.text('新建笔记本'), findsWidgets);
    await tester.tap(find.text('新建笔记本').last);
    await tester.pumpAndSettle();

    await tester.enterText(find.byType(TextField).last, '期末复习');
    await tester.tap(find.text('创建'));
    await tester.pumpAndSettle();

    expect(find.text('期末复习'), findsOneWidget);
  });
}
