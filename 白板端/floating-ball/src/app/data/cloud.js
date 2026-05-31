// 云空间数据（mock）：教师课件（只读放映）+ 作业（只讲评）。
// 与教师端主题一致：人教版五上 · 小数除法。白板端不可编辑，仅检索 / 放映 / 讲评。
import { CLASSES } from './session.js'

// ---------------- 课件（只读放映；每页有可投影内容）----------------
export const COURSEWARE = [
  {
    id: 'cw-1',
    name: '一个数除以小数',
    type: 'interactive',
    chapter: '3 小数除法',
    owner: '王思远',
    updatedAt: '2026-05-30 15:30',
    size: '12.4 MB',
    pages: 18,
    slides: [
      { kicker: '复习导入', title: '除数是整数的小数除法', lines: ['22.4 ÷ 4 = 5.6', '商的小数点要和被除数的小数点对齐。'] },
      { kicker: '新知探究', title: '一个数除以小数', lines: ['7.65 ÷ 0.85 = ?', '把除数转化成整数，再计算。', '0.85 → 85，被除数同步扩大 100 倍：765 ÷ 85 = 9'] },
      { kicker: '算理', title: '商不变的规律', lines: ['被除数和除数同时扩大相同的倍数，商不变。', '7.65 ÷ 0.85 = 765 ÷ 85 = 9'] },
      { kicker: '课堂练习', title: '试一试', lines: ['12.6 ÷ 0.28 =', '(14.6 − 2) ÷ 0.28 =', '圈出被除数与除数小数点的移动方向。'] },
    ],
  },
  {
    id: 'cw-2',
    name: '小数除法 · 商的近似数',
    type: 'ppt',
    chapter: '3 小数除法',
    owner: '王思远',
    updatedAt: '2026-05-28 09:12',
    size: '8.1 MB',
    pages: 14,
    slides: [
      { kicker: '情境', title: '保留几位小数？', lines: ['1.984 ÷ 6 ≈ 0.33（保留两位）', '用“四舍五入”法取商的近似数。'] },
      { kicker: '方法', title: '除到比要保留的位数多一位', lines: ['再按四舍五入取值。', '19.4 ÷ 12 ≈ 1.6'] },
    ],
  },
  {
    id: 'cw-3',
    name: '循环小数',
    type: 'pdf',
    chapter: '3 小数除法',
    owner: '教研组',
    updatedAt: '2026-05-26 14:40',
    size: '3.6 MB',
    pages: 9,
    slides: [
      { kicker: '观察', title: '循环小数的认识', lines: ['1 ÷ 3 = 0.333…', '简便记法：在循环节上方点圆点。'] },
    ],
  },
  {
    id: 'cw-4',
    name: '小数乘法单元复习',
    type: 'ppt',
    chapter: '1 小数乘法',
    owner: '王思远',
    updatedAt: '2026-05-20 08:00',
    size: '9.8 MB',
    pages: 16,
    slides: [
      { kicker: '复习', title: '小数乘法的计算法则', lines: ['先按整数乘法算出积，再点小数点。', '0.8 × 0.6 = 0.48'] },
    ],
  },
]

export const getCourseware = () => COURSEWARE
export const getCoursewareById = (id) => COURSEWARE.find((c) => c.id === id) || null

// ---------------- 作业（只讲评）----------------
const QUESTIONS = [
  { id: 1, no: 1, type: '计算题', kp: '小数除法', stem: '脱式计算，能简便的用简便方法。', accuracy: 72 },
  { id: 2, no: 2, type: '计算题', kp: '口算', stem: '直接写出得数。', accuracy: 86 },
  { id: 3, no: 3, type: '解决问题', kp: '逆运算', stem: '破解狼堡密码（流程图 / 还原错算）。', accuracy: 54 },
  { id: 4, no: 4, type: '解决问题', kp: '小数除法的应用', stem: '商品打八折，现价是多少元？', accuracy: 63 },
  { id: 6, no: 5, type: '填空题', kp: '循环小数', stem: '3.6 ÷ 4.5 用循环小数简便记法表示。', accuracy: 48 },
  { id: 7, no: 6, type: '选择题', kp: '被除数与商的关系', stem: '除以小于 1 的数，商比原数（  ）。', accuracy: 67 },
]

export const ERROR_CAUSES = [
  { name: '商的小数点定位错误', pct: 38 },
  { name: '试商不准确', pct: 27 },
  { name: '余数处理错误', pct: 19 },
  { name: '审题不清', pct: 12 },
  { name: '计算粗心', pct: 9 },
]

export const HOMEWORK = [
  {
    id: 'hw-m1',
    name: '小数除法单元过关',
    classId: 'c1',
    publishedAt: '2026-05-23',
    deadline: '2026-05-29',
    submit: 43,
    correctRate: 64,
  },
  {
    id: 'hw-p1',
    name: '小数乘法每日一练',
    classId: 'c1',
    publishedAt: '2026-05-26',
    deadline: '2026-05-28',
    submit: 41,
    correctRate: 78,
  },
  {
    id: 'hw-r1',
    name: '期中复习卷',
    classId: 'c1',
    publishedAt: '2026-05-19',
    deadline: '2026-05-20',
    submit: 45,
    correctRate: 71,
  },
]

export function getHomeworkForReview() {
  return HOMEWORK.map((h) => ({
    ...h,
    className: CLASSES.find((c) => c.id === h.classId)?.name || h.classId,
    total: CLASSES.find((c) => c.id === h.classId)?.studentCount || h.submit,
  }))
}

export function getHomeworkReview(id) {
  const hw = getHomeworkForReview().find((h) => h.id === id)
  if (!hw) return null
  return {
    ...hw,
    items: QUESTIONS,
    causes: ERROR_CAUSES,
    hardest: [...QUESTIONS].sort((a, b) => a.accuracy - b.accuracy).slice(0, 3),
  }
}
