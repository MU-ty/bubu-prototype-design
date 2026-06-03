export const runtimePages = [
  {
    id: 'p-001',
    type: 'courseware',
    title: '例1：解不等式 2x + 3 > 7',
    subtitle: '课件第 09 页 · 一元一次不等式',
    body: ['2x + 3 > 7', '2x > 4', 'x > 2'],
    note: '讲解重点：移项时注意符号方向不变',
    annotations: ['蓝色数轴标注', '红色重点圈画'],
    interactionButtons: [
      { id: 'sync_page', label: '同步学生页', action: 'SYNC_PAGE', kind: 'secondary' },
      { id: 'goto_practice', label: '下一页是随堂练', action: 'NEXT_PAGE', kind: 'ghost' },
    ],
  },
  {
    id: 'p-002',
    type: 'practice',
    title: '随堂练：判断 x ≥ -1 的数轴表示',
    subtitle: '课堂互动 · 自动批阅题',
    body: ['A. 空心点向右', 'B. 实心点向右', 'C. 实心点向左', 'D. 空心点向左'],
    promptNote: '白板端可推送此互动页；回收阶段隐藏正确答案',
    answerNote: '正确答案：B；实心点向右，方向由 ≥ 决定',
    annotations: ['待推送题目', '预批改未开始'],
    interactionButtons: [
      { id: 'push_practice', label: '推送这道随堂练', action: 'PUSH_PRACTICE', kind: 'primary' },
      { id: 'push_random', label: '随机 6 人试做', action: 'PUSH_RANDOM', kind: 'secondary' },
    ],
  },
  {
    id: 'p-003',
    type: 'explain',
    title: '错因讲解：端点实心 / 空心',
    subtitle: '批阅后讲解白板',
    body: ['≥ / ≤ 使用实心点', '> / < 使用空心点', '方向由不等号决定'],
    note: '典型错因：把 x ≥ -1 画成空心点',
    annotations: ['错因标签', '典型答案对比'],
  },
]

const baseRuntimeStudents = [
  { id: 's-01', name: '林予安', status: 'graded', review: 'correct', correct: true },
  { id: 's-02', name: '陈小满', status: 'graded', review: 'correct', correct: true },
  { id: 's-03', name: '周星河', status: 'submitted', review: 'wrong', correct: false },
  { id: 's-04', name: '沈听雨', status: 'submitted', review: 'partial', correct: false },
  { id: 's-05', name: '顾北辰', status: 'pending', review: 'pending', correct: false },
  { id: 's-06', name: '许知夏', status: 'offline', review: 'pending', correct: false },
  { id: 's-07', name: '唐一禾', status: 'graded', review: 'correct', correct: true },
  { id: 's-08', name: '宋安宁', status: 'graded', review: 'wrong', correct: false },
  { id: 's-09', name: '叶清越', status: 'submitted', review: 'correct', correct: true },
  { id: 's-10', name: '何嘉树', status: 'pending', review: 'pending', correct: false },
  { id: 's-11', name: '苏念', status: 'graded', review: 'correct', correct: true },
  { id: 's-12', name: '陆远', status: 'submitted', review: 'wrong', correct: false },
]

export const runtimeStudents = [
  ...baseRuntimeStudents,
  ...Array.from({ length: 30 }, (_, index) => {
    const order = index + 13
    const status = index % 7 === 0 ? 'pending' : index % 5 === 0 ? 'submitted' : 'graded'
    const review = status === 'pending' ? 'pending' : index % 6 === 0 ? 'wrong' : index % 4 === 0 ? 'partial' : 'correct'
    return {
      id: `s-${String(order).padStart(2, '0')}`,
      name: `第${order}组同学`,
      status,
      review,
      correct: review === 'correct',
    }
  }),
]

export const runtimeTools = [
  { id: 'pen', label: '笔', tone: 'blue' },
  { id: 'eraser', label: '板擦', tone: 'amber' },
  { id: 'capture', label: '截屏', tone: 'cyan' },
  { id: 'select', label: '选择', tone: 'violet' },
  { id: 'more', label: '更多', tone: 'slate' },
  { id: 'undo', label: '撤销', tone: 'green' },
]

export const voiceActions = [
  {
    id: 'prev_page',
    phrase: '上一页',
    label: '翻到上一页',
    risk: 'normal',
    action: 'PREV_PAGE',
  },
  {
    id: 'next_page',
    phrase: '下一页',
    label: '翻到下一页',
    risk: 'normal',
    action: 'NEXT_PAGE',
  },
  {
    id: 'push_exercise',
    phrase: '把这题发给全班',
    label: '推送随堂练',
    risk: 'light',
    action: 'PUSH_PRACTICE',
    payload: { targetType: 'all' },
  },
  {
    id: 'push_random',
    phrase: '随机抽六个人做这题',
    label: '随机推送随堂练',
    risk: 'light',
    action: 'PUSH_PRACTICE',
    payload: { targetType: 'random' },
  },
  {
    id: 'push_selected',
    phrase: '发给我选中的同学',
    label: '推送给指定学生',
    risk: 'light',
    action: 'PUSH_PRACTICE',
    payload: { targetType: 'selected' },
  },
  {
    id: 'send_capture',
    phrase: '把截图发给全班',
    label: '发送当前截图',
    risk: 'light',
    action: 'SEND_CAPTURE',
  },
  {
    id: 'random_student',
    phrase: '随机点一名同学',
    label: '随机点名',
    risk: 'normal',
    action: 'RANDOM_STUDENT',
  },
  {
    id: 'clear_board',
    phrase: '清空当前白板',
    label: '清空当前页',
    risk: 'strong',
    action: 'CLEAR_PAGE',
  },
  {
    id: 'end_cast',
    phrase: '结束投屏',
    label: '结束投屏',
    risk: 'strong',
    action: 'END_CAST',
  },
  {
    id: 'unknown',
    phrase: '把这个变得更聪明一点',
    label: '未知命令兜底',
    risk: 'unsupported',
    action: 'UNKNOWN',
  },
]

export const pushTargets = [
  { id: 'all', label: '全班', description: '42 人全部接收', count: 42 },
  { id: 'random', label: '随机 6 人', description: '系统从在线学生随机抽取', count: 6 },
  { id: 'selected', label: '指定学生', description: '只推送给已勾选学生', count: 4 },
]

export const mockPractice = {
  total: 42,
  submitted: 36,
  graded: 31,
  correctRate: 76,
  failedReceipts: 3,
  topStudents: ['林予安', '陈小满', '唐一禾'],
  feedback: {
    understood: 30,
    needAgain: 8,
    caseRequests: 4,
  },
}

export const confirmCopy = {
  SEND_CAPTURE: {
    level: 'light',
    title: '发送截图给全班？',
    message: '会把当前截图推送到 42 名学生端；失败学生可重试。',
    confirmText: '确认发送',
  },
  PUSH_PRACTICE: {
    level: 'light',
    title: '推送随堂练？',
    message: '学生会进入答题页，白板端开始回收与预批改。',
    confirmText: '确认推送',
  },
  CLEAR_PAGE: {
    level: 'strong',
    title: '强确认：清空当前页？',
    message: '只清空上层白板对象与批注，不回写课件/课本底层；可在本节课内恢复。',
    confirmText: '清空当前页',
  },
  END_CLASS: {
    level: 'strong',
    title: '强确认：结束授课？',
    message: '将保存板书、停止投屏、同步课堂记录，并断开学生投白板权限。',
    confirmText: '结束授课',
  },
}
