import 'question.dart';

/// 错题来源。
enum WrongSource { classroom, homework }

extension WrongSourceX on WrongSource {
  String get label =>
      this == WrongSource.classroom ? '随堂练' : '作业';
}

/// 错题本条目。汇聚随堂练与作业中的错题。
///
/// 错因标签当前前端 MOCK，后续由后端生成（预留接口）。
class WrongItem {
  final String id;
  final Question question;
  final WrongSource source;
  final String sourceTitle; // 来源作业/随堂练标题
  final DateTime addedAt;

  /// 我的（错误）答案的可读文本。
  final String myAnswerText;

  /// 错因标签（MOCK，预留后端字段）。
  final List<String> errorTags;

  /// 是否已订正。
  final bool fixed;

  const WrongItem({
    required this.id,
    required this.question,
    required this.source,
    required this.sourceTitle,
    required this.addedAt,
    this.myAnswerText = '',
    this.errorTags = const [],
    this.fixed = false,
  });

  String get subject => question.subject;
}
