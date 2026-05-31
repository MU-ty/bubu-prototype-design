// 白板端数据层（mock，单一事实来源）。
// 与教师端保持一致：班级 五(1)/(2)/(3) 45/43/44、学科数学·人教版五上·小数除法、确定性花名册。
import { load, save, emit } from '../lib/bus.js'

const SESSION_KEY = 'bubu.wb.session.v1'
const LIVE_KEY = 'bubu.wb.live.v1'

// ---------- 班级（人数的单一来源）----------
export const CLASSES = [
  { id: 'c1', name: '五 (1) 班', studentCount: 45 },
  { id: 'c2', name: '五 (2) 班', studentCount: 43 },
  { id: 'c3', name: '五 (3) 班', studentCount: 44 },
]
export const classById = (id) => CLASSES.find((c) => c.id === id)

export const TEXTBOOK = { press: '人教版（2012）', grade: '五年级上册', subject: '数学', unit: '小数除法' }

// ---------- 教师账号 ----------
const ACCOUNTS_SEED = [
  { id: 't-wang', name: '王思远', title: '数学教师', subject: '数学', account: 'wangsy', initials: '王', color: '#0a84ff' },
  { id: 't-li', name: '李文清', title: '语文教师', subject: '语文', account: 'liwq', initials: '李', color: '#ff9f0a' },
  { id: 't-zhang', name: '张敏', title: '英语教师', subject: '英语', account: 'zhangm', initials: '张', color: '#bf5af2' },
]
export const ALL_ACCOUNTS = ACCOUNTS_SEED

// ---------- 确定性随机（与教师端同算法，名字风格一致）----------
const SURNAMES = '李王张刘陈杨黄赵周吴徐孙马朱胡郭何高林郑谢罗梁宋唐许韩冯邓曹彭曾'
const GIVEN = ['浩然', '子涵', '宇航', '梓萱', '欣怡', '思琪', '俊杰', '雨萱', '明轩', '佳怡',
  '梓豪', '语桐', '一诺', '若曦', '子墨', '诗涵', '梦琪', '皓宇', '可昕', '天佑',
  '嘉怡', '伊然', '泽宇', '雅静', '博文', '欣妍', '子睿', '紫萱', '志远', '梓晴']
const hashStr = (s) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}
const mulberry32 = (seed) => {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const pick = (rnd, arr) => arr[Math.floor(rnd() * arr.length)]

// 学生花名册 + 连接/设备状态（确定性，约 88% 在线）
function buildStudents(cls) {
  const rnd = mulberry32(hashStr('stu-' + cls.id))
  return Array.from({ length: cls.studentCount }, (_, i) => {
    const r = rnd()
    const online = r > 0.12
    const battery = Math.round(35 + rnd() * 64)
    return {
      id: `${cls.id}-${1001 + i}`,
      no: 1001 + i,
      seat: i + 1,
      name: pick(rnd, SURNAMES.split('')) + pick(rnd, GIVEN),
      classId: cls.id,
      tier: i % 5 === 0 ? 'C' : i % 2 === 0 ? 'A' : 'B',
      online,
      battery,
      weakSignal: online && r < 0.2,
      handRaised: false,
    }
  })
}

const studentCache = {}
export function getStudents(classId) {
  if (!studentCache[classId]) {
    const cls = classById(classId)
    studentCache[classId] = cls ? buildStudents(cls) : []
  }
  const overrides = load(LIVE_KEY, {})[classId] || {}
  return studentCache[classId].map((s) => ({ ...s, ...(overrides[s.id] || {}) }))
}

export function setStudentLive(classId, studentId, patch) {
  const live = load(LIVE_KEY, {})
  live[classId] = live[classId] || {}
  live[classId][studentId] = { ...(live[classId][studentId] || {}), ...patch }
  save(LIVE_KEY, live)
  emit('students:changed', { classId })
}

export function attendanceOf(classId) {
  const list = getStudents(classId)
  const online = list.filter((s) => s.online).length
  return { online, total: list.length, rate: list.length ? Math.round((online / list.length) * 100) : 0 }
}

// ---------- 会话（当前账号 / 本机已登录账号 / 当前班级）----------
function readSession() {
  return load(SESSION_KEY, { currentAccountId: null, accountsOnBoard: [], activeClassId: 'c1' })
}
function writeSession(next) {
  save(SESSION_KEY, next)
  emit('session:changed', next)
  return next
}

export function getSession() {
  return readSession()
}
export function getCurrentAccount() {
  const s = readSession()
  return ALL_ACCOUNTS.find((a) => a.id === s.currentAccountId) || null
}
export function getBoardAccounts() {
  const s = readSession()
  return s.accountsOnBoard.map((id) => ALL_ACCOUNTS.find((a) => a.id === id)).filter(Boolean)
}
export function isFirstUse() {
  return !readSession().currentAccountId
}

// 登录：账号名/手机号 + 任意密码（mock）
export function login(accountKey, _password) {
  const acc = ALL_ACCOUNTS.find(
    (a) => a.account === accountKey || a.name === accountKey,
  )
  if (!acc) return { ok: false, error: '账号不存在，可用：wangsy / liwq / zhangm' }
  const s = readSession()
  const accountsOnBoard = Array.from(new Set([...s.accountsOnBoard, acc.id]))
  writeSession({ ...s, currentAccountId: acc.id, accountsOnBoard })
  return { ok: true, account: acc }
}

export function switchAccount(accountId) {
  const s = readSession()
  if (!ALL_ACCOUNTS.find((a) => a.id === accountId)) return { ok: false }
  const accountsOnBoard = Array.from(new Set([...s.accountsOnBoard, accountId]))
  writeSession({ ...s, currentAccountId: accountId, accountsOnBoard })
  return { ok: true }
}

export function logout() {
  const s = readSession()
  writeSession({ ...s, currentAccountId: null })
}

export function getActiveClass() {
  return classById(readSession().activeClassId) || CLASSES[0]
}
export function setActiveClass(classId) {
  const s = readSession()
  writeSession({ ...s, activeClassId: classId })
}

// ---------- 课表 / 设备 / 课前消息 ----------
export function getSchedule() {
  return {
    date: '2026 年 6 月 1 日 · 周一',
    periods: [
      { no: 1, time: '08:00–08:40', subject: '语文', class: '五 (1) 班', teacher: '李文清' },
      { no: 2, time: '08:50–09:30', subject: '数学', class: '五 (1) 班', teacher: '王思远', current: true },
      { no: 3, time: '09:50–10:30', subject: '英语', class: '五 (2) 班', teacher: '张敏', next: true },
      { no: 4, time: '10:40–11:20', subject: '数学', class: '五 (3) 班', teacher: '王思远' },
    ],
  }
}
export function getCurrentPeriod() {
  return getSchedule().periods.find((p) => p.current) || null
}
export function getNextPeriod() {
  return getSchedule().periods.find((p) => p.next) || null
}

export function getDeviceStatus() {
  return [
    { id: 'network', label: '网络', value: '校园网 · 良好', ok: true, detail: '12ms · 上行 86Mbps' },
    { id: 'mic', label: '麦克风', value: '已就绪', ok: true, detail: '无线领夹麦 · 电量 78%' },
    { id: 'projector', label: '投屏', value: '主屏已连接', ok: true, detail: '4K · 60Hz' },
    { id: 'speaker', label: '扬声器', value: '音量 60%', ok: true, detail: '教室音响' },
  ]
}

const MESSAGES_KEY = 'bubu.wb.messages.v1'
export function getMessages() {
  return load(MESSAGES_KEY, [
    {
      id: 'm1',
      from: '王思远',
      title: '课前提醒',
      body: '请同学们准备好课本与练习本，今天我们学习《一个数除以小数》。',
      time: '08:30',
      pinned: true,
    },
    {
      id: 'm2',
      from: '教务处',
      title: '设备检查',
      body: '上课前请确认平板已连接教室网络并完成签到。',
      time: '08:10',
    },
  ])
}
