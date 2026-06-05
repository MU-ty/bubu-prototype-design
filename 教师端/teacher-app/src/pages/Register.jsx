import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function Register() {
  const navigate = useNavigate()
  const { register } = useAuth()
  const [name, setName] = useState('')
  const [account, setAccount] = useState('')
  const [password, setPassword] = useState('')
  const [schoolName, setSchoolName] = useState('光明中学')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const onSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await register({ name: name.trim(), account: account.trim(), password, schoolName: schoolName.trim() })
      navigate('/home', { replace: true })
    } catch (err) {
      setError(err.message || '注册失败')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f5f8fc] flex items-center justify-center p-6">
      <div className="card w-full max-w-md p-8">
        <h1 className="text-2xl font-bold text-slate-900">注册教师账号</h1>
        <p className="mt-2 text-sm text-slate-500">注册后自动登录并关联演示学校班级</p>
        <p className="mt-1 text-xs text-slate-400">密码至少 6 位；账号至少 2 个字符</p>

        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          <label className="block">
            <span className="text-sm text-slate-600">姓名</span>
            <input value={name} onChange={(e) => setName(e.target.value)} className="input w-full mt-1.5" required />
          </label>
          <label className="block">
            <span className="text-sm text-slate-600">账号</span>
            <input value={account} onChange={(e) => setAccount(e.target.value)} className="input w-full mt-1.5" minLength={2} required />
          </label>
          <label className="block">
            <span className="text-sm text-slate-600">密码</span>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="input w-full mt-1.5" minLength={6} required />
          </label>
          <label className="block">
            <span className="text-sm text-slate-600">学校</span>
            <input value={schoolName} onChange={(e) => setSchoolName(e.target.value)} className="input w-full mt-1.5" />
          </label>

          {error && <div className="text-sm text-rose-600 bg-rose-50 rounded-lg px-3 py-2">{error}</div>}

          <button type="submit" disabled={submitting} className="btn-primary w-full h-11 disabled:opacity-50">
            {submitting ? '注册中…' : '注册并登录'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          已有账号？
          <Link to="/login" className="text-brand-600 font-medium ml-1 hover:underline">返回登录</Link>
        </p>
      </div>
    </div>
  )
}
