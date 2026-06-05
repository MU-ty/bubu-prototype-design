import '../../features/_shared/handwriting/stroke.dart';
import 'question.dart';

/// 单题作答数据（作答过程中可变）。
class QuestionAnswer {
  AnswerMethod method;
  AnswerStatus status;

  /// 选择/判断题选中的选项 id。
  final List<String> selectedOptions;

  /// 填空题各空文本。
  final List<String> filledBlanks;

  /// 手写题笔迹。
  final List<Stroke> strokes;

  /// 拍照上传的图片引用（原型用占位资源/本地路径）。
  final List<String> photoRefs;

  /// 音视频提交引用。
  String? mediaRef;

  QuestionAnswer({
    required this.method,
    this.status = AnswerStatus.untouched,
    List<String>? selectedOptions,
    List<String>? filledBlanks,
    List<Stroke>? strokes,
    List<String>? photoRefs,
    this.mediaRef,
  }) : selectedOptions = selectedOptions ?? [],
       filledBlanks = filledBlanks ?? [],
       strokes = strokes ?? [],
       photoRefs = photoRefs ?? [];

  /// 该题是否已有有效作答（用于「提交检查」计数与状态点）。
  bool get hasContent =>
      selectedOptions.isNotEmpty ||
      filledBlanks.any((s) => s.trim().isNotEmpty) ||
      strokes.isNotEmpty ||
      photoRefs.isNotEmpty ||
      (mediaRef != null && mediaRef!.isNotEmpty);

  factory QuestionAnswer.initial(Question q) =>
      QuestionAnswer(method: q.type.methods.first);
}
