// 白板端「真后端」API 客户端：登录 + 云空间课件列表 + 课件详情（页图）。
// 与 services/whiteboardMockApi.js 并存：mock 仍服务于原型复刻态，本文件用于真后端闭环。
const DEFAULT_BASE = 'http://127.0.0.1:3000'
const TOKEN_KEY = 'bubu:wb-token'
const USER_KEY = 'bubu:wb-user'
const BASE_KEY = 'bubu:wb-base'

function getBase() {
  try {
    return localStorage.getItem(BASE_KEY) || DEFAULT_BASE
  } catch {
    return DEFAULT_BASE
  }
}

export function getToken() {
  try { return localStorage.getItem(TOKEN_KEY) || '' } catch { return '' }
}

function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {}
}

export function getUser() {
  try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null') } catch { return null }
}

function setUser(user) {
  try {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user))
    else localStorage.removeItem(USER_KEY)
  } catch {}
}

export function mediaUrl(path) {
  if (!path) return ''
  if (/^https?:\/\//i.test(path) || path.startsWith('data:')) return path
  return `${getBase()}${path.startsWith('/') ? '' : '/'}${path}`
}

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (auth) {
    const token = getToken()
    if (token) headers.Authorization = `Bearer ${token}`
  }
  let resp
  try {
    resp = await fetch(`${getBase()}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch (e) {
    throw new Error('无法连接后端，请确认后端已在 ' + getBase() + ' 运行')
  }
  const text = await resp.text()
  let data = null
  try { data = text ? JSON.parse(text) : null } catch { data = text }
  if (!resp.ok) {
    const detail = data && typeof data === 'object' ? data.detail : null
    const msg = (detail && (detail.message || detail.msg))
      || (data && data.message)
      || (typeof detail === 'string' ? detail : '')
      || `请求失败(${resp.status})`
    const err = new Error(msg)
    err.status = resp.status
    throw err
  }
  return data
}

export const whiteboardApi = {
  base: DEFAULT_BASE,
  getBase,
  getToken,
  getUser,

  async login(account, password) {
    const res = await request('/api/whiteboard/teachers/login', {
      method: 'POST',
      auth: false,
      body: { account, password },
    })
    setToken(res.accessToken)
    setUser(res.user)
    return res.user
  },

  logout() {
    setToken('')
    setUser(null)
  },

  async listCoursewares(query = '') {
    const user = getUser()
    const teacherId = user?.id || ''
    const qs = new URLSearchParams({ teacherId, tab: 'courseware', q: query || '' }).toString()
    const res = await request(`/api/whiteboard/cloud/resources?${qs}`)
    return res?.items || []
  },

  async getCourseware(coursewareId) {
    return await request(`/api/whiteboard/courseware/${coursewareId}`)
  },

  // ---- 课堂会话 / 随堂练 ----
  async getCurrentSession() {
    return await request('/api/whiteboard/sessions/current')
  },

  async setCoursewarePage(coursewareId, pageNo) {
    return await request(`/api/whiteboard/courseware/${coursewareId}/page`, {
      method: 'POST',
      body: { pageNo },
    })
  },

  async pushPracticeLive({ targetMode = 'all', targetStudentIds = null, questions = [] } = {}) {
    return await request('/api/whiteboard/practices/live/push', {
      method: 'POST',
      body: { targetMode, targetStudentIds, questions },
    })
  },

  async getPracticeProgress(sessionId) {
    return await request(`/api/whiteboard/practices/${sessionId}/progress`)
  },

  async reviewPractice(sessionId, { studentId, isCorrect = null, score = null }) {
    return await request(`/api/whiteboard/practices/${sessionId}/review`, {
      method: 'POST',
      body: { studentId, isCorrect, score },
    })
  },

  async lecturePractice(sessionId, { studentId = null, phase = 'explaining' } = {}) {
    return await request(`/api/whiteboard/practices/${sessionId}/lecture`, {
      method: 'POST',
      body: { studentId, phase },
    })
  },

  // WebSocket 房间地址（房间键=课堂会话 id）。
  wsUrl(sessionId) {
    const base = getBase()
    const ws = base.startsWith('https') ? base.replace('https', 'wss') : base.replace('http', 'ws')
    const token = getToken()
    const qs = new URLSearchParams({ token: token || '', clientId: 'whiteboard' }).toString()
    return `${ws}/ws/v1/sessions/${sessionId}?${qs}`
  },

  mediaUrl,
}
