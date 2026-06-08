import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { BookOpen, Loader2, AlertCircle, GraduationCap } from 'lucide-react'
import { useAuth } from '../lib/auth.jsx'
import { api } from '../lib/api.js'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from || '/home'

  const [mode, setMode] = useState('login') // login | register
  const [account, setAccount] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [schoolName, setSchoolName] = useState('光明中学')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const inputCls = 'w-full h-10 px-3 rounded-lg border border-slate-200 text-sm outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100 transition'

  const submit = async (event) => {
    event.preventDefault()
    if (busy) return
    setError('')
    setBusy(true)
    try {
      if (mode === 'register') {
        await api.register({ account, password, name, phone: account, schoolName })
      }
      await login(account, password)
      navigate(from, { replace: true })
    } catch (e) {
      setError(e.message || (mode === 'register' ? '注册失败' : '登录失败'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-brand-50 via-white to-slate-100 p-6">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center gap-2 mb-6">
          <div className="w-10 h-10 rounded-xl bg-brand-600 text-white flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
          <div className="text-xl font-bold text-slate-800">步步教师工作台</div>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-slate-100 p-6">
          <div className="flex rounded-lg bg-slate-100 p-1 mb-5 text-sm">
            <button
              type="button"
              onClick={() => { setMode('login'); setError('') }}
              className={`flex-1 h-9 rounded-md font-medium transition ${mode === 'login' ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-500'}`}
            >登录</button>
            <button
              type="button"
              onClick={() => { setMode('register'); setError('') }}
              className={`flex-1 h-9 rounded-md font-medium transition ${mode === 'register' ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-500'}`}
            >注册</button>
          </div>

          <form onSubmit={submit} className="space-y-3.5">
            {mode === 'register' && (
              <Field label="姓名">
                <input value={name} onChange={(e) => setName(e.target.value)} required
                  className={inputCls} placeholder="请输入姓名" />
              </Field>
            )}
            <Field label="手机号 / 账号">
              <input value={account} onChange={(e) => setAccount(e.target.value)} required
                className={inputCls} placeholder="手机号或账号" autoFocus />
            </Field>
            <Field label="密码">
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required
                className={inputCls} placeholder="请输入密码" />
            </Field>
            {mode === 'register' && (
              <Field label="学校">
                <input value={schoolName} onChange={(e) => setSchoolName(e.target.value)}
                  className={inputCls} placeholder="学校名称" />
              </Field>
            )}

            {error && (
              <div className="flex items-start gap-1.5 text-xs text-red-500">
                <AlertCircle className="w-3.5 h-3.5 flex-none mt-0.5" /> {error}
              </div>
            )}

            <button type="submit" disabled={busy}
              className="w-full h-11 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-60 transition">
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <GraduationCap className="w-4 h-4" />}
              {busy ? '处理中…' : mode === 'register' ? '注册并登录' : '登录'}
            </button>
          </form>

          <div className="mt-4 text-[11px] text-slate-400 text-center leading-relaxed">
            演示账号：<span className="font-mono text-slate-500">wangsy</span> / <span className="font-mono text-slate-500">bubu123</span>
            <br />后端需运行于 {api.base}
          </div>
        </div>
      </div>
    </div>
  )
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="block text-xs font-medium text-slate-600 mb-1.5">{label}</span>
      {children}
    </label>
  )
}
