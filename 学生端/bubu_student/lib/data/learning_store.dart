import 'package:flutter/foundation.dart';

import 'mock_quiz_data.dart';
import 'models/answer.dart';
import 'models/homework.dart';
import 'models/question.dart';
import 'models/wrong_item.dart';

/// 学习数据仓库（轻量单例 + ChangeNotifier）。
///
/// 统一管理：作业列表、逐题作答数据、错题本、随堂练会话状态。
/// 页面通过 [ListenableBuilder] 监听，跨页共享作答/错题，不引重型状态库。
class LearningStore extends ChangeNotifier {
  LearningStore._();
  static final LearningStore instance = LearningStore._();

  final List<Homework> homeworks = List.of(MockQuiz.homeworks);

  /// 作答数据：key = '会话域:题目id'（会话域=作业id 或 随堂练 sessionId）。
  final Map<String, QuestionAnswer> _answers = {};

  final List<WrongItem> _wrongItems = [
    WrongItem(
      id: 'w1',
      question: MockQuiz.classroomQuizQuestions[1], // -3x<6
      source: WrongSource.classroom,
      sourceTitle: MockQuiz.classroomQuizTitle,
      addedAt: DateTime.now().subtract(const Duration(days: 1)),
      myAnswerText: 'B（x < −2）',
      errorTags: ['乘除负数未变号'],
    ),
    WrongItem(
      id: 'w2',
      question: Question(
        id: 'w2-q',
        type: QuestionType.fill,
        stem: '不等式 −2x ≥ 8 的解集是 ______。',
        blanks: 1,
        score: 5,
        knowledge: '不等式性质·乘除负数',
        correctBlanks: ['x ≤ −4'],
      ),
      source: WrongSource.homework,
      sourceTitle: '长方体和正方体表面积',
      addedAt: DateTime.now().subtract(const Duration(days: 2)),
      myAnswerText: 'x ≥ −4',
      errorTags: ['乘除负数未变号', '解集方向错误'],
    ),
  ];

  List<WrongItem> get wrongItems => List.unmodifiable(_wrongItems);

  Homework? homeworkById(String id) {
    for (final h in homeworks) {
      if (h.id == id) return h;
    }
    return null;
  }

  List<Homework> homeworksByStatus(HomeworkStatus status) =>
      homeworks.where((h) => h.status == status).toList();

  /// 取得（或初始化）某题在某会话域的作答数据。
  QuestionAnswer answerFor(String scope, Question q) {
    final key = '$scope:${q.id}';
    return _answers.putIfAbsent(key, () => QuestionAnswer.initial(q));
  }

  /// 页面修改作答数据后调用，触发监听刷新。
  void commit() => notifyListeners();

  /// 某会话域已完成（有内容）题数。
  int answeredCount(String scope, List<Question> questions) {
    var n = 0;
    for (final q in questions) {
      final a = _answers['$scope:${q.id}'];
      if (a != null && a.hasContent) n++;
    }
    return n;
  }

  /// 加入错题本（去重）。
  void addWrong(WrongItem item) {
    if (_wrongItems.any((w) => w.id == item.id)) return;
    _wrongItems.insert(0, item);
    notifyListeners();
  }

  /// 错题按学科分组统计。
  Map<String, int> wrongCountBySubject() {
    final map = <String, int>{};
    for (final w in _wrongItems) {
      map[w.subject] = (map[w.subject] ?? 0) + 1;
    }
    return map;
  }
}
