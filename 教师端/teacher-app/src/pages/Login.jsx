import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function Login() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [account, setAccount] = useState('wangsy')
  const [password, setPassword] = useState('bubu123')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const onSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(account.trim(), password)
      navigate('/home', { replace: true })
    } catch (err) {
      setError(err.message || '登录失败')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f5f8fc] flex items-center justify-center p-6">
      <div className="card w-full max-w-md p-8">
        <h1 className="text-2xl font-bold text-slate-900">教师登录</h1>
        <p className="mt-2 text-sm text-slate-500">登录后使用后端真实数据（题库、作业、课件）</p>
        <p className="mt-1 text-xs text-slate-400">演示账号：wangsy / bubu123（需 backend 在 3000 端口运行）</p>

        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          <label className="block">
            <span className="text-sm text-slate-600">账号</span>
            <input
              value={account}
              onChange={(e) => setAccount(e.target.value)}
              className="input w-full mt-1.5"
              placeholder="wangsy"
              autoComplete="username"
            />
          </label>
          <label className="block">
            <span className="text-sm text-slate-600">密码</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input w-full mt-1.5"
              placeholder="bubu123"
              autoComplete="current-password"
            />
          </label>

          {error && <div className="text-sm text-rose-600 bg-rose-50 rounded-lg px-3 py-2">{error}</div>}

          <button type="submit" disabled={submitting} className="btn-primary w-full h-11 disabled:opacity-50">
            {submitting ? '登录中…' : '登录'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          还没有账号？
          <Link to="/register" className="text-brand-600 font-medium ml-1 hover:underline">注册教师账号</Link>
        </p>
      </div>
    </div>
  )
}
