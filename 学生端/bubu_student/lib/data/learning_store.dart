import 'package:flutter/foundation.dart';

import '../core/api/api_config.dart';
import '../core/api/api_mappers.dart';
import '../core/student_session.dart';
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
  LearningStore._() {
    if (!ApiConfig.useApi) {
      homeworks.addAll(MockQuiz.homeworks);
      _homeworksLoaded = true;
    }
  }

  static final LearningStore instance = LearningStore._();

  final List<Homework> homeworks = [];

  bool _homeworksLoaded = false;
  bool get homeworksLoaded => _homeworksLoaded;
  bool _loadingHomeworks = false;
  bool get loadingHomeworks => _loadingHomeworks;
  String? homeworkLoadError;

  /// 作业题目缓存（refreshHomeworks 不会清空，供结果页复用题干）。
  final Map<String, List<Question>> _questionCache = {};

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

  /// 获取作业题目（优先缓存，其次内存中的详情）。
  List<Question> questionsForHomework(String id) {
    final cached = _questionCache[id];
    if (cached != null && cached.isNotEmpty) return cached;
    final hw = homeworkById(id);
    if (hw != null && hw.questions.isNotEmpty) return hw.questions;
    return const [];
  }

  /// 加载批改结果，并保证合并题目题干/题型。
  Future<Map<String, dynamic>?> loadHomeworkResultBundle(String id) async {
    if (!ApiConfig.useApi && !StudentSession.instance.isLoggedIn) return null;

    var questions = questionsForHomework(id);
    final detail = await loadHomeworkDetail(id);
    if (detail != null && detail.questions.isNotEmpty) {
      questions = detail.questions;
    }

    final result = await loadHomeworkResult(id);
    return ApiMappers.mergeHomeworkResult(result, questions);
  }

  /// 从 API 刷新作业列表。
  Future<void> refreshHomeworks() async {
    if (!ApiConfig.useApi) return;

    _loadingHomeworks = true;
    homeworkLoadError = null;
    notifyListeners();

    try {
      StudentSession.instance.syncClientToken();
      final items = await StudentSession.instance.api.listHomework();
      homeworks
        ..clear()
        ..addAll(items.map(ApiMappers.homeworkFromListItem));
      _homeworksLoaded = true;
    } catch (e) {
      homeworkLoadError = e.toString();
    } finally {
      _loadingHomeworks = false;
      notifyListeners();
    }
  }

  /// 加载作业详情（含题目），并合并到本地列表。
  Future<Homework?> loadHomeworkDetail(String id) async {
    if (!ApiConfig.useApi) return homeworkById(id);

    try {
      StudentSession.instance.syncClientToken();
      final data = await StudentSession.instance.api.getHomeworkDetail(id);
      final detail = ApiMappers.homeworkFromDetail(data);
      if (detail.questions.isNotEmpty) {
        _questionCache[id] = List<Question>.from(detail.questions);
      }

      final idx = homeworks.indexWhere((h) => h.id == id);
      if (idx >= 0) {
        homeworks[idx] = detail;
      } else {
        homeworks.add(detail);
      }

      _applySavedAnswers(id, detail.questions, data['answers']);
      notifyListeners();
      return detail;
    } catch (e) {
      homeworkLoadError = e.toString();
      notifyListeners();
      return null;
    }
  }

  void _applySavedAnswers(
    String homeworkId,
    List<Question> questions,
    dynamic answersRaw,
  ) {
    if (answersRaw is! Map) return;
    for (final q in questions) {
      final noKey = '${q.number ?? ''}';
      final text = answersRaw[noKey]?.toString();
      if (text == null || text.isEmpty) continue;
      final a = answerFor(homeworkId, q);
      if (q.type == QuestionType.fill) {
        a.filledBlanks
          ..clear()
          ..addAll(text.split('|'));
      } else if (q.type.isObjective) {
        a.selectedOptions
          ..clear()
          ..addAll(text.split(',').map((s) => s.trim()).where((s) => s.isNotEmpty));
      } else {
        a.filledBlanks
          ..clear()
          ..add(text);
      }
      a.status = AnswerStatus.answered;
    }
  }

  /// 加载批改结果。
  Future<Map<String, dynamic>?> loadHomeworkResult(String id) async {
    if (!ApiConfig.useApi && !StudentSession.instance.isLoggedIn) return null;

    try {
      StudentSession.instance.syncClientToken();
      return await StudentSession.instance.api.getHomeworkResult(id);
    } catch (e) {
      homeworkLoadError = e.toString();
      notifyListeners();
      return null;
    }
  }

  /// 刷新单条作业详情并更新列表状态。
  Future<Homework?> refreshHomeworkItem(String id) async {
    final detail = await loadHomeworkDetail(id);
    if (detail != null) {
      await refreshHomeworks();
    }
    return detail;
  }

  /// 提交作业到 API，成功后刷新列表并返回更新后的作业。
  Future<Homework?> submitHomework(String homeworkId) async {
    if (!ApiConfig.useApi) return homeworkById(homeworkId);

    final hw = homeworkById(homeworkId);
    if (hw == null || hw.questions.isEmpty) return null;

    final payload = _buildHomeworkAnswers(homeworkId, hw.questions);
    try {
      StudentSession.instance.syncClientToken();
      await StudentSession.instance.api.submitHomework(
        homeworkId: homeworkId,
        answers: payload,
      );
      await refreshHomeworks();
      return await loadHomeworkDetail(homeworkId);
    } catch (e) {
      homeworkLoadError = e.toString();
      notifyListeners();
      return null;
    }
  }

  /// 提交随堂练到 API。
  Future<bool> submitPractice(
    String practiceSessionId,
    Map<String, dynamic> answers,
  ) async {
    if (!ApiConfig.useApi) return true;

    try {
      StudentSession.instance.syncClientToken();
      await StudentSession.instance.api.submitPractice(
        practiceSessionId: practiceSessionId,
        answers: answers,
      );
      return true;
    } catch (e) {
      homeworkLoadError = e.toString();
      notifyListeners();
      return false;
    }
  }

  List<Map<String, dynamic>> _buildHomeworkAnswers(
    String scope,
    List<Question> questions,
  ) {
    final items = <Map<String, dynamic>>[];
    for (var i = 0; i < questions.length; i++) {
      final q = questions[i];
      final a = _answers['$scope:${q.id}'];
      if (a == null || !a.hasContent) continue;

      String? answerText;
      String? mediaUrl;

      switch (q.type) {
        case QuestionType.choice:
        case QuestionType.multiChoice:
        case QuestionType.judge:
          answerText = a.selectedOptions.join(',');
        case QuestionType.fill:
          answerText = a.filledBlanks.join('|');
        case QuestionType.handwrite:
        case QuestionType.apply:
          answerText = a.strokes.isNotEmpty ? '[handwritten]' : null;
        case QuestionType.photo:
          mediaUrl = a.photoRefs.isNotEmpty ? a.photoRefs.first : null;
        case QuestionType.audioVideo:
          mediaUrl = a.mediaRef;
      }

      items.add({
        'questionNo': q.number ?? (i + 1),
        'questionId': q.id,
        'answer': ?answerText,
        'mediaUrl': ?mediaUrl,
      });
    }
    return items;
  }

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
