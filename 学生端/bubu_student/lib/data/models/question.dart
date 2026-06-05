import 'package:flutter/material.dart';

import '../../app/tokens.dart';

/// 题型。MVP 课堂随堂练只用 choice / multiChoice / handwrite，
/// 作业模块额外支持 fill / judge / photo / audioVideo / apply。
enum QuestionType {
  choice, // 单选题
  multiChoice, // 多选题
  fill, // 填空题
  judge, // 判断题
  handwrite, // 手写题（主观）
  photo, // 拍照上传题
  audioVideo, // 音视频提交题
  apply, // 应用题（按手写处理）
}

/// 本题作答方式（作答页底部「直接选择 / 手写补充 / 拍照上传」切换）。
enum AnswerMethod { select, handwrite, photo, audioVideo }

/// 单题作答状态（题目列表用不同图标表达）。
enum AnswerStatus { untouched, doing, answered, submitted }

extension QuestionTypeX on QuestionType {
  String get label {
    switch (this) {
      case QuestionType.choice:
        return '选择题';
      case QuestionType.multiChoice:
        return '多选题';
      case QuestionType.fill:
        return '填空题';
      case QuestionType.judge:
        return '判断题';
      case QuestionType.handwrite:
        return '手写题';
      case QuestionType.photo:
        return '拍照题';
      case QuestionType.audioVideo:
        return '音视频题';
      case QuestionType.apply:
        return '应用题';
    }
  }

  /// 是否客观题（可自动判对错）。
  bool get isObjective =>
      this == QuestionType.choice ||
      this == QuestionType.multiChoice ||
      this == QuestionType.fill ||
      this == QuestionType.judge;

  /// 该题型支持的作答方式（用于作答页切换栏）。
  List<AnswerMethod> get methods {
    switch (this) {
      case QuestionType.choice:
      case QuestionType.multiChoice:
      case QuestionType.judge:
        return const [
          AnswerMethod.select,
          AnswerMethod.handwrite,
          AnswerMethod.photo,
        ];
      case QuestionType.fill:
        return const [AnswerMethod.select, AnswerMethod.handwrite];
      case QuestionType.handwrite:
      case QuestionType.apply:
        return const [AnswerMethod.handwrite, AnswerMethod.photo];
      case QuestionType.photo:
        return const [AnswerMethod.photo];
      case QuestionType.audioVideo:
        return const [AnswerMethod.audioVideo];
    }
  }
}

extension AnswerMethodX on AnswerMethod {
  String get label {
    switch (this) {
      case AnswerMethod.select:
        return '直接选择';
      case AnswerMethod.handwrite:
        return '手写补充';
      case AnswerMethod.photo:
        return '拍照上传';
      case AnswerMethod.audioVideo:
        return '录制提交';
    }
  }

  IconData get icon {
    switch (this) {
      case AnswerMethod.select:
        return Icons.touch_app_outlined;
      case AnswerMethod.handwrite:
        return Icons.edit_outlined;
      case AnswerMethod.photo:
        return Icons.photo_camera_outlined;
      case AnswerMethod.audioVideo:
        return Icons.videocam_outlined;
    }
  }
}

/// 选择题选项。
class QuestionOption {
  final String id; // 'A' / 'B' / 'C' / 'D'
  final String text;
  const QuestionOption(this.id, this.text);
}

/// 一道题目。
class Question {
  final String id;
  final int? number; // 题号（API 作业详情）
  final QuestionType type;
  final String stem; // 题干
  final List<QuestionOption> options; // 选择题选项
  final int blanks; // 填空题空数
  final int score; // 分值
  final String knowledge; // 知识点
  final String subject; // 学科

  /// 标准答案：选择/判断=选项 id 列表；填空=各空答案；主观=参考答案文本。
  final List<String> correctOptions;
  final List<String> correctBlanks;
  final String? referenceAnswer;

  /// 解析（选择题做错可生成讲解）。
  final String? explanation;

  const Question({
    required this.id,
    this.number,
    required this.type,
    required this.stem,
    this.options = const [],
    this.blanks = 0,
    this.score = 5,
    this.knowledge = '',
    this.subject = '数学',
    this.correctOptions = const [],
    this.correctBlanks = const [],
    this.referenceAnswer,
    this.explanation,
  });
}

extension AnswerStatusX on AnswerStatus {
  /// 列表项状态点的颜色。
  Color get dotColor {
    switch (this) {
      case AnswerStatus.untouched:
        return AppColors.borderStrong;
      case AnswerStatus.doing:
        return AppColors.brand;
      case AnswerStatus.answered:
        return AppColors.success;
      case AnswerStatus.submitted:
        return AppColors.success;
    }
  }

  bool get isDone =>
      this == AnswerStatus.answered || this == AnswerStatus.submitted;
}
