import { createContext, useContext, useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { api, getToken, setToken } from './api'

const USER_KEY = 'bubu:teacher-user'
const AuthContext = createContext(null)

function readStoredUser() {
  try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null') } catch { return null }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser)
  const [token, setTok] = useState(() => getToken())

  useEffect(() => {
    const onUnauthorized = () => {
      setUser(null)
      setTok('')
      try { localStorage.removeItem(USER_KEY) } catch {}
    }
    window.addEventListener('bubu:unauthorized', onUnauthorized)
    return () => window.removeEventListener('bubu:unauthorized', onUnauthorized)
  }, [])

  const login = async (account, password) => {
    const res = await api.login(account, password)
    setToken(res.accessToken)
    setTok(res.accessToken)
    setUser(res.user)
    try { localStorage.setItem(USER_KEY, JSON.stringify(res.user)) } catch {}
    return res.user
  }

  const logout = () => {
    setToken('')
    setTok('')
    setUser(null)
    try { localStorage.removeItem(USER_KEY) } catch {}
  }

  return (
    <AuthContext.Provider value={{ user, token, isAuthed: !!token, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

export function RequireAuth({ children }) {
  const { isAuthed } = useAuth()
  const location = useLocation()
  if (!isAuthed) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return children
}
