// 教师端后端 API 客户端。默认后端 http://127.0.0.1:3000，可用 VITE_API_BASE 覆盖。
const API_BASE = (import.meta.env.VITE_API_BASE || 'http://127.0.0.1:3000').replace(/\/$/, '')
const TOKEN_KEY = 'bubu:teacher-token'

export function getToken() {
  try { return localStorage.getItem(TOKEN_KEY) || '' } catch { return '' }
}
export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {}
}

// 把后端返回的相对资源路径(/storage/...)补成绝对地址，供 <img> 使用。
export function mediaUrl(path) {
  if (!path) return ''
  if (/^(https?:|data:|blob:)/.test(path)) return path
  return `${API_BASE}${path.startsWith('/') ? '' : '/'}${path}`
}

async function request(path, { method = 'GET', body, auth = true, headers = {} } = {}) {
  const h = { ...headers }
  let payload = body
  if (body !== undefined && !(body instanceof FormData)) {
    h['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }
  if (auth) {
    const t = getToken()
    if (t) h['Authorization'] = `Bearer ${t}`
  }
  let res
  try {
    res = await fetch(`${API_BASE}${path}`, { method, headers: h, body: payload })
  } catch (networkErr) {
    const err = new Error('无法连接后端服务，请确认后端已在 127.0.0.1:3000 运行')
    err.code = 'NETWORK'
    err.cause = networkErr
    throw err
  }
  if (res.status === 401) {
    setToken('')
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('bubu:unauthorized'))
  }
  const text = await res.text()
  let data
  try { data = text ? JSON.parse(text) : null } catch { data = text }
  if (!res.ok) {
    const detail = data && typeof data === 'object' ? data.detail : null
    const msg = (detail && (detail.message || detail)) || (data && data.message) || `请求失败 (${res.status})`
    const err = new Error(typeof msg === 'string' ? msg : `请求失败 (${res.status})`)
    err.status = res.status
    err.data = data
    throw err
  }
  return data
}

export const api = {
  base: API_BASE,
  mediaUrl,
  request,

  // ---- auth ----
  login: (account, password) =>
    request('/api/v1/auth/login', { method: 'POST', auth: false, body: { account, password, deviceType: 'teacher' } }),
  register: (payload) =>
    request('/api/v1/auth/register', { method: 'POST', auth: false, body: { ...payload, role: 'teacher' } }),

  // ---- coursewares ----
  listCoursewares: (params = {}) => {
    const qs = new URLSearchParams({ page: 1, pageSize: 50, ...params })
    return request(`/api/v1/coursewares?${qs.toString()}`)
  },
  getCourseware: (id) => request(`/api/v1/coursewares/${id}`),
  saveCourseware: (payload) => request('/api/v1/coursewares', { method: 'POST', body: payload }),
  updateCourseware: (id, payload) => request(`/api/v1/coursewares/${id}`, { method: 'PATCH', body: payload }),
  distributeCourseware: (id, payload) =>
    request(`/api/v1/coursewares/${id}/distribute`, { method: 'POST', body: payload }),

  // ---- classes ----
  listClasses: () => request('/api/v1/me/classes'),

  // ---- question bank ----
  listQuestions: (params = {}) => {
    const qs = new URLSearchParams({ page: 1, pageSize: 20, ...params })
    return request(`/api/v1/questions?${qs.toString()}`)
  },

  // ---- homeworks ----
  listHomeworks: (params = {}) => {
    const qs = new URLSearchParams({ page: 1, pageSize: 50, ...params })
    return request(`/api/v1/homeworks?${qs.toString()}`)
  },
  getHomework: (id) => request(`/api/v1/homeworks/${id}`),
  createHomework: (payload) => request('/api/v1/homeworks', { method: 'POST', body: payload }),
  updateHomework: (id, payload) => request(`/api/v1/homeworks/${id}`, { method: 'PATCH', body: payload }),
  setHomeworkQuestions: (id, questionIds, mode = 'replace') =>
    request(`/api/v1/homeworks/${id}/questions?mode=${mode}`, { method: 'PUT', body: { questionIds } }),
  publishHomework: (id) => request(`/api/v1/homeworks/${id}/publish`, { method: 'POST' }),
  deleteHomework: (id) => request(`/api/v1/homeworks/${id}`, { method: 'DELETE' }),
  listHomeworkSubmissions: (id) => request(`/api/v1/homeworks/${id}/submissions`),
  batchAutoGrade: (id) => request(`/api/v1/homeworks/${id}/reviews/batch-auto`, { method: 'POST' }),
  getHomeworkErrorAnalysis: (id) => request(`/api/v1/homeworks/${id}/error-analysis`),
  getSubmissionReview: (submissionId, questionNo = 1) =>
    request(`/api/v1/submissions/${submissionId}/review?questionNo=${questionNo}`),
  gradeSubmissionQuestion: (submissionId, questionNo, payload) =>
    request(`/api/v1/submissions/${submissionId}/grade?questionNo=${questionNo}`, { method: 'POST', body: payload }),
}

export default api
