export const apiEnabled = import.meta.env.VITE_USE_API === 'true'
const TOKEN_KEY = 'bubu:accessToken'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

export async function apiFetch(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(path, { ...options, headers })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const msg = data?.detail?.message || data?.message || res.statusText || '请求失败'
    throw new Error(msg)
  }
  return data
}

export async function loginTeacher(account, password) {
  const data = await apiFetch('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify({ account, password, deviceType: 'teacher' }),
  })
  setToken(data.accessToken)
  return data
}
