import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, apiEnabled, clearAccessToken, getAccessToken, setAccessToken } from '../lib/api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(apiEnabled)

  const refreshUser = useCallback(async () => {
    if (!apiEnabled || !getAccessToken()) {
      setUser(null)
      setLoading(false)
      return
    }

    try {
      const me = await api.get('/me')
      setUser(me)
    } catch {
      clearAccessToken()
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshUser()
  }, [refreshUser])

  const login = useCallback(async (account, password) => {
    const res = await api.post('/auth/login', { account, password, deviceType: 'teacher' }, { auth: false })
    if (!res?.accessToken) throw new Error('登录响应异常，未返回 accessToken')
    setAccessToken(res.accessToken)
    try {
      const me = await api.get('/me')
      setUser(me)
      setLoading(false)
      return me
    } catch (err) {
      clearAccessToken()
      setUser(null)
      throw err
    }
  }, [])

  const register = useCallback(async ({ account, password, name, schoolName }) => {
    const res = await api.post('/auth/register', {
      account,
      password,
      name,
      role: 'teacher',
      schoolName,
    }, { auth: false })
    if (!res?.accessToken) throw new Error('注册响应异常，未返回 accessToken')
    setAccessToken(res.accessToken)
    try {
      const me = await api.get('/me')
      setUser(me)
      setLoading(false)
      return me
    } catch (err) {
      clearAccessToken()
      setUser(null)
      throw err
    }
  }, [])

  const logout = useCallback(() => {
    clearAccessToken()
    setUser(null)
    setLoading(false)
  }, [])

  const value = useMemo(() => ({
    user,
    loading,
    login,
    register,
    logout,
    apiEnabled,
    refreshUser,
  }), [user, loading, login, register, logout, refreshUser])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
