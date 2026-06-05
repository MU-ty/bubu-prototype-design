import 'package:flutter/material.dart';

import '../../app/tokens.dart';
import 'question.dart';

/// 作业状态。
enum HomeworkStatus {
  todo, // 待完成
  submitted, // 已提交（待批改）
  corrected, // 已批改（出结果）
  needFix, // 待订正
}

extension HomeworkStatusX on HomeworkStatus {
  String get label {
    switch (this) {
      case HomeworkStatus.todo:
        return '待完成';
      case HomeworkStatus.submitted:
        return '已提交';
      case HomeworkStatus.corrected:
        return '已批改';
      case HomeworkStatus.needFix:
        return '待订正';
    }
  }

  Color get color {
    switch (this) {
      case HomeworkStatus.todo:
        return AppColors.brand;
      case HomeworkStatus.submitted:
        return AppColors.success;
      case HomeworkStatus.corrected:
        return AppColors.subjectPurple;
      case HomeworkStatus.needFix:
        return AppColors.danger;
    }
  }
}

/// 学科（徽标 + 配色）。
class Subject {
  final String name; // 数学
  final String badge; // 数
  final Color color;
  final Color bg;
  const Subject({
    required this.name,
    required this.badge,
    required this.color,
    required this.bg,
  });

  static const math = Subject(
    name: '数学',
    badge: '数',
    color: AppColors.subjectBlue,
    bg: AppColors.subjectBlueBg,
  );
  static const chinese = Subject(
    name: '语文',
    badge: '语',
    color: AppColors.danger,
    bg: AppColors.subjectRedBg,
  );
  static const english = Subject(
    name: '英语',
    badge: '英',
    color: AppColors.subjectOrange,
    bg: AppColors.subjectOrangeBg,
  );

  static Subject byName(String name) {
    switch (name) {
      case '语文':
        return chinese;
      case '英语':
        return english;
      default:
        return math;
    }
  }
}

/// 一份作业。
class Homework {
  final String id;
  final String title;
  final Subject subject;
  final HomeworkStatus status;
  final DateTime deadline;
  final List<Question> questions;

  /// 提交方式偏向（影响列表按钮文案，如英语朗读=开始录制）。
  final bool recordOriented;

  /// 已提交时间（已提交/历史用）。
  final DateTime? submittedAt;

  /// 批改得分（已批改用，null 表示正在批改/未出分）。
  final int? score;

  /// 是否含错题（已批改后用于「查看订正」）。
  final bool hasWrong;

  /// 提交/作答方式描述（列表「提交方式」行，如「手写 / 拍照」「录音 / 录像」）。
  final String submitWays;

  /// 题目数量（列表接口可能不含题目明细）。
  final int? questionCount;

  const Homework({
    required this.id,
    required this.title,
    required this.subject,
    required this.status,
    required this.deadline,
    this.questions = const [],
    this.questionCount,
    this.recordOriented = false,
    this.submittedAt,
    this.score,
    this.hasWrong = false,
    this.submitWays = '手写 / 拍照',
  });

  int get total => questionCount ?? questions.length;
}
