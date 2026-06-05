import 'models/homework.dart';
import 'models/question.dart';

/// 课堂互动 + 作业模块的 Mock 数据。
///
/// 题目内容对齐设计图（`S06/02_随堂练`、`S07/05_作答_选择题` 等），
/// 保证 1:1 复刻页面与截图一致。后续真实题库由后端/CODEX 提供。
class MockQuiz {
  MockQuiz._();

  // ============ 数学作业：一元一次不等式基础练习（对齐 S07/05）============
  static const _mathHomeworkQuestions = <Question>[
    Question(
      id: 'm-q1',
      type: QuestionType.choice,
      stem: '若 a > b，则下列不等式一定成立的是（　）',
      options: [
        QuestionOption('A', 'a + 2 > b + 2'),
        QuestionOption('B', 'a − 2 < b − 2'),
        QuestionOption('C', '−a > −b'),
        QuestionOption('D', '2 − a > 2 − b'),
      ],
      score: 5,
      knowledge: '不等式性质',
      correctOptions: ['A'],
      explanation: '不等式两边同时加同一个数，方向不变，故 a+2 > b+2。',
    ),
    Question(
      id: 'm-q2',
      type: QuestionType.fill,
      stem: '不等式 3x − 6 ≥ 0 的解集是 ______。',
      blanks: 1,
      score: 5,
      knowledge: '解一元一次不等式',
      correctBlanks: ['x ≥ 2'],
    ),
    Question(
      id: 'm-q3',
      type: QuestionType.choice,
      stem: '不等式 2x + 3 > 7 的解集是（　）',
      options: [
        QuestionOption('A', 'x > 2'),
        QuestionOption('B', 'x < 2'),
        QuestionOption('C', 'x > 5'),
        QuestionOption('D', 'x < 5'),
      ],
      score: 5,
      knowledge: '解一元一次不等式',
      correctOptions: ['A'],
      explanation: '移项得 2x > 4，两边同除以 2（正数，方向不变）得 x > 2。',
    ),
    Question(
      id: 'm-q4',
      type: QuestionType.handwrite,
      stem: '解不等式 5x − 2 ≤ 3x + 6，并写出每一步依据。',
      score: 10,
      knowledge: '解一元一次不等式',
      referenceAnswer: '移项：5x − 3x ≤ 6 + 2；合并：2x ≤ 8；系数化 1：x ≤ 4。',
    ),
    Question(
      id: 'm-q5',
      type: QuestionType.photo,
      stem: '在数轴上表示不等式 −2x < 6 的解集，拍照上传你的数轴。',
      score: 10,
      knowledge: '数轴表示解集',
      referenceAnswer: 'x > −3，空心圆点向右。',
    ),
    Question(
      id: 'm-q6',
      type: QuestionType.apply,
      stem: '某商品原价 x 元，打八折后不超过 120 元，列出不等式并求 x 的范围。',
      score: 10,
      knowledge: '不等式的实际应用',
      referenceAnswer: '0.8x ≤ 120，解得 x ≤ 150。',
    ),
  ];

  // ============ 随堂练：一元一次不等式·过程题（对齐白板端 P5 随堂练）============
  // 题目与解析对齐教师/白板端讲解参考图：
  // 「比较 2x+3 与 7 的大小关系，并说明理由」——分类讨论过程题。
  static const classroomQuizQuestions = <Question>[
    Question(
      id: 'c-q1',
      type: QuestionType.handwrite,
      stem: '比较 2x + 3 与 7 的大小关系，并说明理由。',
      score: 10,
      knowledge: '一元一次不等式',
      subject: '数学',
      referenceAnswer: '当 x > 2 时，2x + 3 > 7；当 x = 2 时，2x + 3 = 7；当 x < 2 时，'
          '2x + 3 < 7。综上，2x + 3 与 7 的大小关系取决于 x 与 2 的关系。',
      explanation: '分类讨论 x 与 2 的关系：当 x > 2 时 2x + 3 > 7；当 x = 2 时 2x + 3 = 7；'
          '当 x < 2 时 2x + 3 < 7。',
    ),
    Question(
      id: 'c-q2',
      type: QuestionType.choice,
      stem: '若 −3x < 6，则 x 的取值范围是（　）',
      options: [
        QuestionOption('A', 'x > −2'),
        QuestionOption('B', 'x < −2'),
        QuestionOption('C', 'x > 2'),
        QuestionOption('D', 'x < 2'),
      ],
      score: 5,
      knowledge: '不等式性质·乘除负数',
      subject: '数学',
      correctOptions: ['A'],
      explanation: '两边同除以 −3（负数），不等号方向改变，得 x > −2。',
    ),
    Question(
      id: 'c-q3',
      type: QuestionType.handwrite,
      stem: '写出不等式 x + 4 > 2x − 1 的解题过程与解集。',
      score: 10,
      knowledge: '解一元一次不等式',
      subject: '数学',
      referenceAnswer: '移项 x − 2x > −1 − 4；−x > −5；x < 5。',
    ),
  ];

  static const classroomQuizTitle = '一元一次不等式';

  // ============ 作业列表 ============
  static final List<Homework> homeworks = [
    // —— 待完成 ——
    Homework(
      id: 'hw-math-1',
      title: '一元一次不等式基础练习',
      subject: Subject.math,
      status: HomeworkStatus.todo,
      deadline: DateTime.now().copyWith(hour: 20, minute: 0),
      questions: _mathHomeworkQuestions,
      submitWays: '手写 / 拍照',
    ),
    Homework(
      id: 'hw-en-1',
      title: 'Unit 3 Reading 朗读',
      subject: Subject.english,
      status: HomeworkStatus.todo,
      deadline: DateTime.now().add(const Duration(days: 1)).copyWith(hour: 18, minute: 0),
      recordOriented: true,
      submitWays: '录音 / 录像',
      questions: const [
        Question(
          id: 'en-q1',
          type: QuestionType.audioVideo,
          stem: '朗读 Unit 3 Reading 全文，注意语音语调，录音提交。',
          score: 100,
          knowledge: '朗读',
          subject: '英语',
        ),
      ],
    ),
    Homework(
      id: 'hw-cn-2',
      title: '古诗二首',
      subject: Subject.chinese,
      status: HomeworkStatus.todo,
      deadline: DateTime.now().add(const Duration(days: 1)).copyWith(hour: 19, minute: 0),
      recordOriented: true,
      submitWays: '录音 / 录像',
      questions: const [
        Question(
          id: 'cn-q1',
          type: QuestionType.audioVideo,
          stem: '背诵《古诗二首》，录音提交。',
          score: 100,
          knowledge: '背诵',
          subject: '语文',
        ),
      ],
    ),
    // —— 正在批改 ——
    Homework(
      id: 'hw-math-2',
      title: '分数的意义与性质',
      subject: Subject.math,
      status: HomeworkStatus.submitted,
      deadline: DateTime.now().subtract(const Duration(days: 1)).copyWith(hour: 18, minute: 0),
      submittedAt: DateTime.now().copyWith(hour: 19, minute: 42),
    ),
    // —— 已批改 ——
    Homework(
      id: 'hw-en-2',
      title: 'Unit 2 朗读',
      subject: Subject.english,
      status: HomeworkStatus.corrected,
      deadline: DateTime.now().subtract(const Duration(days: 1)).copyWith(hour: 18, minute: 0),
      submittedAt: DateTime.now().subtract(const Duration(days: 1)).copyWith(hour: 18, minute: 10),
      score: 92,
    ),
    Homework(
      id: 'hw-cn-1',
      title: '第一单元词语默写',
      subject: Subject.chinese,
      status: HomeworkStatus.corrected,
      deadline: DateTime.now().subtract(const Duration(days: 1)).copyWith(hour: 18, minute: 0),
      submittedAt: DateTime.now().subtract(const Duration(days: 1)).copyWith(hour: 17, minute: 30),
      score: 88,
    ),
    // —— 待订正（有错题）——
    Homework(
      id: 'hw-math-3',
      title: '随堂练 · 因数与倍数',
      subject: Subject.math,
      status: HomeworkStatus.needFix,
      deadline: DateTime.now().subtract(const Duration(days: 2)).copyWith(hour: 18, minute: 0),
      submittedAt: DateTime.now().subtract(const Duration(days: 2)).copyWith(hour: 16, minute: 25),
      score: 76,
      hasWrong: true,
    ),
  ];

  /// 今日概览四数（对齐 S07/01）。
  static const overviewTodo = 2;
  static const overviewSubmitted = 4;
  static const overviewNeedFix = 1;
  static const overviewDueSoon = 1;
}
