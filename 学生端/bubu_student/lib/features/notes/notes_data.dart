import 'package:flutter/material.dart';

import '../../app/tokens.dart';

/// 课堂笔记的学科定义（图标 + 配色），对齐 `S04_课堂笔记_课后学科总览.png`：
/// 数学=蓝/语文=橙/英语=绿/科学=紫/道德与法治=青。
///
/// 注意：与作业模块的 `Subject`（语文=红、英语=橙）配色不同，课堂笔记沿用
/// S04 设计稿自己的学科色板，故单独建模而非复用作业 `Subject`。
class NoteSubject {
  final String name;
  final IconData icon;
  final Color color;
  final Color bg;
  const NoteSubject({
    required this.name,
    required this.icon,
    required this.color,
    required this.bg,
  });

  static const math = NoteSubject(
    name: '数学',
    icon: Icons.calculate_rounded,
    color: AppColors.subjectBlue,
    bg: AppColors.subjectBlueBg,
  );
  static const chinese = NoteSubject(
    name: '语文',
    icon: Icons.menu_book_rounded,
    color: AppColors.subjectOrange,
    bg: AppColors.subjectOrangeBg,
  );
  static const english = NoteSubject(
    name: '英语',
    icon: Icons.abc_rounded,
    color: AppColors.subjectGreen,
    bg: AppColors.subjectGreenBg,
  );
  static const science = NoteSubject(
    name: '科学',
    icon: Icons.science_rounded,
    color: AppColors.subjectPurple,
    bg: AppColors.subjectPurpleBg,
  );
  static const moral = NoteSubject(
    name: '道德与法治',
    icon: Icons.balance_rounded,
    color: AppColors.subjectTeal,
    bg: AppColors.subjectTealBg,
  );
}

/// 单条课时笔记（自动关联一节课）。
class LessonNote {
  final NoteSubject subject;
  final String title; // 8.2 一元一次不等式 · 第1课时
  final String dateLabel; // 今天 09:54 / 5月15日
  final int pageCount;
  const LessonNote({
    required this.subject,
    required this.title,
    required this.dateLabel,
    required this.pageCount,
  });
}

/// 学科笔记分组（总览左侧学科卡用）。
class SubjectNotes {
  final NoteSubject subject;
  final int lessonCount; // N 节课
  final String recentTitle; // 最近：xxx
  final String recentDate; // 今天 09:54
  final List<LessonNote> lessons; // 该学科全部课时笔记（B2 归档页用）
  const SubjectNotes({
    required this.subject,
    required this.lessonCount,
    required this.recentTitle,
    required this.recentDate,
    this.lessons = const [],
  });
}

/// 课堂笔记 mock 仓库。
class NotesRepository {
  NotesRepository._();

  static const List<SubjectNotes> subjects = [
    SubjectNotes(
      subject: NoteSubject.math,
      lessonCount: 12,
      recentTitle: '8.2 一元一次不等式 · 第1课时',
      recentDate: '今天 09:54',
      lessons: [
        LessonNote(subject: NoteSubject.math, title: '8.2 一元一次不等式 · 第1课时', dateLabel: '今天 09:54', pageCount: 12),
        LessonNote(subject: NoteSubject.math, title: '8.1 不等式及其性质 · 第2课时', dateLabel: '昨天 09:50', pageCount: 9),
        LessonNote(subject: NoteSubject.math, title: '8.1 不等式及其性质 · 第1课时', dateLabel: '5月14日 09:50', pageCount: 8),
        LessonNote(subject: NoteSubject.math, title: '7.4 简易方程复习 · 第3课时', dateLabel: '5月13日 09:55', pageCount: 11),
      ],
    ),
    SubjectNotes(
      subject: NoteSubject.chinese,
      lessonCount: 9,
      recentTitle: '草船借箭 · 第2课时',
      recentDate: '昨天 15:10',
      lessons: [
        LessonNote(subject: NoteSubject.chinese, title: '草船借箭 · 第2课时', dateLabel: '昨天 15:10', pageCount: 8),
        LessonNote(subject: NoteSubject.chinese, title: '草船借箭 · 第1课时', dateLabel: '5月14日 15:05', pageCount: 7),
      ],
    ),
    SubjectNotes(
      subject: NoteSubject.english,
      lessonCount: 8,
      recentTitle: 'Unit 4 When is the art show?',
      recentDate: '周三 10:35',
      lessons: [
        LessonNote(subject: NoteSubject.english, title: 'Unit 4 When is the art show?', dateLabel: '周三 10:35', pageCount: 10),
      ],
    ),
    SubjectNotes(
      subject: NoteSubject.science,
      lessonCount: 6,
      recentTitle: '物体的沉与浮',
      recentDate: '周二 14:20',
      lessons: [
        LessonNote(subject: NoteSubject.science, title: '物体的沉与浮', dateLabel: '周二 14:20', pageCount: 6),
      ],
    ),
    SubjectNotes(
      subject: NoteSubject.moral,
      lessonCount: 5,
      recentTitle: '公共生活靠大家',
      recentDate: '周一 11:05',
      lessons: [
        LessonNote(subject: NoteSubject.moral, title: '公共生活靠大家', dateLabel: '周一 11:05', pageCount: 5),
      ],
    ),
  ];

  /// 右侧「最近课堂笔记」列表。
  static const List<LessonNote> recent = [
    LessonNote(subject: NoteSubject.math, title: '8.2 一元一次不等式 · 第1课时', dateLabel: '今天 09:54', pageCount: 12),
    LessonNote(subject: NoteSubject.chinese, title: '草船借箭 · 第2课时', dateLabel: '昨天 15:10', pageCount: 8),
    LessonNote(subject: NoteSubject.english, title: 'Unit 4 When is the art show?', dateLabel: '周三 10:35', pageCount: 10),
  ];
}
