import '../../data/models/homework.dart';
import '../../data/models/question.dart';

/// 将后端 JSON 映射为前端 [Homework] / [Question] 模型。
class ApiMappers {
  ApiMappers._();

  static HomeworkStatus _mapHomeworkStatus(String raw) {
    switch (raw) {
      case 'submitted':
        return HomeworkStatus.submitted;
      case 'reviewed':
        return HomeworkStatus.corrected;
      case 'need_fix':
        return HomeworkStatus.needFix;
      default:
        return HomeworkStatus.todo;
    }
  }

  static DateTime? _parseDate(String? raw) {
    if (raw == null || raw.isEmpty) return null;
    return DateTime.tryParse(raw);
  }

  static Homework homeworkFromListItem(Map<String, dynamic> json) {
    final status = _mapHomeworkStatus(json['status']?.toString() ?? 'todo');
    final deadline = _parseDate(json['deadline']?.toString()) ??
        DateTime.now().add(const Duration(days: 1));
    final totalScore = json['totalScore'];
    final qCount = json['questionCount'];

    return Homework(
      id: json['id']?.toString() ?? '',
      title: json['name']?.toString() ?? '作业',
      subject: Subject.math,
      status: status,
      deadline: deadline,
      questions: const [],
      questionCount: qCount is num ? qCount.toInt() : null,
      submittedAt: _parseDate(json['submittedAt']?.toString()),
      score: totalScore is num ? totalScore.round() : null,
      hasWrong: status == HomeworkStatus.needFix,
    );
  }

  static Homework homeworkFromDetail(Map<String, dynamic> json) {
    final questionsRaw = json['questions'];
    final questions = <Question>[];
    if (questionsRaw is List) {
      for (final item in questionsRaw) {
        if (item is Map) {
          questions.add(questionFromJson(Map<String, dynamic>.from(item)));
        }
      }
      questions.sort((a, b) => (a.number ?? 0).compareTo(b.number ?? 0));
    } else if (questionsRaw is Map) {
      questions.add(questionFromJson(Map<String, dynamic>.from(questionsRaw)));
    }

    final status = _mapHomeworkStatus(json['status']?.toString() ?? 'todo');
    final deadline = _parseDate(json['deadline']?.toString()) ??
        DateTime.now().add(const Duration(days: 1));
    final totalScore = json['totalScore'];

    return Homework(
      id: json['id']?.toString() ?? '',
      title: json['name']?.toString() ?? '作业',
      subject: Subject.math,
      status: status,
      deadline: deadline,
      questions: questions,
      questionCount: questions.length,
      submittedAt: _parseDate(json['submittedAt']?.toString()),
      score: totalScore is num ? totalScore.round() : null,
      hasWrong: status == HomeworkStatus.needFix,
    );
  }

  static Question questionFromJson(Map<String, dynamic> json) {
    final typeRaw = json['type']?.toString() ?? '';
    final optionsRaw = json['options'];
    final options = <QuestionOption>[];
    if (optionsRaw is List) {
      for (var i = 0; i < optionsRaw.length; i++) {
        final opt = optionsRaw[i];
        if (opt is Map) {
          final id = opt['id']?.toString() ?? String.fromCharCode(65 + i);
          final text = opt['text']?.toString() ?? opt['label']?.toString() ?? '';
          options.add(QuestionOption(id, text));
        } else if (opt is String) {
          options.add(_optionFromString(opt, i));
        }
      }
    }

    final lines = json['lines'];
    var stem = json['stem']?.toString() ?? json['content']?.toString() ?? '';
    if (lines is List && lines.isNotEmpty) {
      final extra = lines.map((e) => e.toString()).join('\n');
      stem = stem.isEmpty ? extra : '$stem\n$extra';
    }

    return Question(
      id: json['id']?.toString() ?? 'q-${json['no'] ?? 0}',
      type: _mapQuestionType(typeRaw),
      stem: stem,
      options: options,
      blanks: json['blanks'] is int ? json['blanks'] as int : 1,
      score: json['score'] is num ? (json['score'] as num).round() : 5,
      knowledge: json['knowledge']?.toString() ?? '',
      number: _parseQuestionNo(json['no']),
    );
  }

  static int? _parseQuestionNo(dynamic raw) {
    if (raw is num) return raw.toInt();
    return int.tryParse('$raw');
  }

  /// 将 `/result` 与作业题目详情合并，补齐 stem / type / maxScore。
  static Map<String, dynamic>? mergeHomeworkResult(
    Map<String, dynamic>? result,
    List<Question> questions,
  ) {
    if (result == null) return null;
    if (questions.isEmpty) return result;

    final merged = Map<String, dynamic>.from(result);
    final details = merged['details'];
    if (details is! List) return merged;

    final byNo = <int, Question>{};
    for (var i = 0; i < questions.length; i++) {
      final q = questions[i];
      byNo[q.number ?? (i + 1)] = q;
    }

    var maxScore = 0.0;
    final newDetails = <Map<String, dynamic>>[];
    for (final raw in details) {
      if (raw is! Map) continue;
      final map = Map<String, dynamic>.from(raw);
      final no = _parseQuestionNo(map['questionNo']) ?? 0;
      final q = byNo[no] ?? (no > 0 && no <= questions.length ? questions[no - 1] : null);
      if (q != null) {
        final stem = map['stem']?.toString() ?? '';
        if (stem.isEmpty) map['stem'] = q.stem;
        final type = map['type']?.toString() ?? '';
        if (type.isEmpty) map['type'] = q.type.label;
        if (map['maxScore'] == null && q.score > 0) map['maxScore'] = q.score;
      }
      if (map['maxScore'] is num) {
        maxScore += (map['maxScore'] as num).toDouble();
      }
      newDetails.add(map);
    }

    merged['details'] = newDetails;
    if (merged['maxScore'] == null && maxScore > 0) {
      merged['maxScore'] = maxScore;
    }
    return merged;
  }

  static QuestionOption _optionFromString(String raw, int index) {
    final text = raw.trim();
    final match = RegExp(r'^([A-Da-d])[\.、．]\s*(.*)$').firstMatch(text);
    if (match != null) {
      return QuestionOption(
        match.group(1)!.toUpperCase(),
        match.group(2)!.trim(),
      );
    }
    return QuestionOption(String.fromCharCode(65 + index), text);
  }

  static List<Question> questionsFromPracticePush(List<dynamic>? raw) {
    if (raw == null) return const [];
    return raw
        .whereType<Map>()
        .map((e) => questionFromJson(Map<String, dynamic>.from(e)))
        .toList();
  }

  static QuestionType _mapQuestionType(String raw) {
    final t = raw.toLowerCase();
    if (t == 'choice' || raw == '选择题' || raw == '单选题') {
      return QuestionType.choice;
    }
    if (t == 'multichoice' || t == 'multi_choice' || raw == '多选题') {
      return QuestionType.multiChoice;
    }
    if (t == 'fill' || raw == '填空题') {
      return QuestionType.fill;
    }
    if (t == 'judge' || raw == '判断题') {
      return QuestionType.judge;
    }
    if (t == 'photo' || raw == '拍照题') {
      return QuestionType.photo;
    }
    if (t == 'audiovideo' || raw == '音视频题' || raw == '朗读题') {
      return QuestionType.audioVideo;
    }
    if (t == 'apply' || raw == '应用题' || raw == '解答题' || raw == '解决问题') {
      return QuestionType.apply;
    }
    if (t == 'handwrite' ||
        raw == '手写题' ||
        raw == '计算题' ||
        raw == '过程题') {
      return QuestionType.handwrite;
    }
    return QuestionType.handwrite;
  }
}
