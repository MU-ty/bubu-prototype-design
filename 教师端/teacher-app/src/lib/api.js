export const apiEnabled = import.meta.env.VITE_USE_API === 'true'

function resolveApiBase() {
  if (import.meta.env.VITE_API_BASE) return import.meta.env.VITE_API_BASE
  if (typeof window !== 'undefined' && window.location.protocol === 'file:') {
    return 'http://127.0.0.1:3000/api/v1'
  }
  return '/api/v1'
}

const API_BASE = resolveApiBase()
const TOKEN_KEY = 'bubu:accessToken'

function extractErrorMessage(data, res) {
  const detail = data?.detail
  if (detail && typeof detail === 'object' && !Array.isArray(detail) && detail.message) {
    return detail.message
  }
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail) && detail.length) {
    return detail.map((item) => item?.msg || item?.message).filter(Boolean).join('；') || '请求参数错误'
  }
  return data?.message || res?.statusText || '请求失败'
}

export function getAccessToken() {
  if (typeof window === 'undefined') return null
  return window.localStorage.getItem(TOKEN_KEY)
}

export function setAccessToken(token) {
  if (typeof window !== 'undefined') window.localStorage.setItem(TOKEN_KEY, token)
}

export function clearAccessToken() {
  if (typeof window !== 'undefined') window.localStorage.removeItem(TOKEN_KEY)
}

function buildUrl(path, params) {
  let url = `${API_BASE}${path}`
  if (params) {
    const qs = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value != null && value !== '') qs.set(key, String(value))
    })
    const query = qs.toString()
    if (query) url += `?${query}`
  }
  return url
}

async function parseResponse(res) {
  const text = await res.text()
  if (!text) return null
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

async function request(path, options = {}) {
  const { method = 'GET', body, auth = true, params, headers: extraHeaders } = options
  const headers = { ...(extraHeaders || {}) }
  if (body != null && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
  }
  if (auth && getAccessToken()) {
    headers.Authorization = `Bearer ${getAccessToken()}`
  }

  let res
  try {
    res = await fetch(buildUrl(path, params), {
      method,
      headers,
      body: body == null ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    })
  } catch {
    throw new Error('无法连接后端，请确认 backend 已在 127.0.0.1:3000 启动（cd backend && uvicorn app.main:app --host 127.0.0.1 --port 3000）')
  }

  const data = await parseResponse(res)

  if (res.status === 401 && auth) {
    clearAccessToken()
    if (typeof window !== 'undefined') window.location.hash = '#/login'
    throw new Error('登录已过期，请重新登录')
  }

  if (!res.ok) {
    throw new Error(extractErrorMessage(data, res))
  }

  return data
}

export const api = {
  get: (path, options) => request(path, { ...options, method: 'GET' }),
  post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
  put: (path, body, options) => request(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options) => request(path, { ...options, method: 'PATCH', body }),
  delete: (path, options) => request(path, { ...options, method: 'DELETE' }),
}

export { API_BASE }
