import { useState } from 'react'
import { LogIn, UserPlus, Check, ChevronLeft, LogOut, GraduationCap } from 'lucide-react'
import MacWindow from '../components/MacWindow.jsx'
import Avatar from '../components/Avatar.jsx'
import {
  isFirstUse,
  getCurrentAccount,
  getBoardAccounts,
  ALL_ACCOUNTS,
  login,
  switchAccount,
  logout,
} from '../data/session.js'

const bridge = typeof window !== 'undefined' ? window.whiteboard : undefined

export default function Account() {
  const firstUse = isFirstUse()
  const [mode, setMode] = useState(firstUse ? 'login' : 'switch') // login | switch
  const [account, setAccount] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState('')

  const current = getCurrentAccount()
  const board = getBoardAccounts()

  function finishAndClose(msg) {
    setDone(msg)
    setTimeout(() => bridge?.closeWindow(), 700)
  }

  function handleLogin(e) {
    e.preventDefault()
    const res = login(account.trim(), password)
    if (!res.ok) {
      setError(res.error || '登录失败')
      return
    }
    finishAndClose(`已登录：${res.account.name}`)
  }

  function handleSwitch(id) {
    switchAccount(id)
    const acc = ALL_ACCOUNTS.find((a) => a.id === id)
    finishAndClose(`已切换到：${acc?.name || ''}`)
  }

  return (
    <MacWindow title={mode === 'login' ? '登录教师账号' : '切换教师账号'} kicker="步步白板">
      <div className="account-wrap">
        <div className="account-brand">
          <span className="account-logo">
            <GraduationCap />
          </span>
          <div className="mac-h1">步步数字课堂 · 白板端</div>
          <div className="muted">登录后即可使用云空间、电子课本与课堂控制</div>
        </div>

        {done ? (
          <div className="account-done">
            <span className="account-done__icon">
              <Check />
            </span>
            <div className="mac-h2">{done}</div>
            <div className="muted">窗口即将关闭…</div>
          </div>
        ) : mode === 'login' ? (
          <form className="account-card" onSubmit={handleLogin}>
            {!firstUse && (
              <button className="btn btn--plain account-back" type="button" onClick={() => setMode('switch')}>
                <ChevronLeft /> 返回切换
              </button>
            )}
            <label className="account-field">
              <span>教师账号 / 手机号</span>
              <input
                className="input"
                autoFocus
                value={account}
                placeholder="如 wangsy"
                onChange={(e) => { setAccount(e.target.value); setError('') }}
              />
            </label>
            <label className="account-field">
              <span>密码</span>
              <input
                className="input"
                type="password"
                value={password}
                placeholder="演示版任意密码"
                onChange={(e) => { setPassword(e.target.value); setError('') }}
              />
            </label>
            {error && <div className="account-error">{error}</div>}
            <button className="btn btn--accent btn--lg" type="submit" disabled={!account.trim()}>
              <LogIn /> 登 录
            </button>
            <div className="account-hint">
              演示账号：<b>wangsy</b>（数学）· <b>liwq</b>（语文）· <b>zhangm</b>（英语）
            </div>
          </form>
        ) : (
          <div className="account-card">
            {current && (
              <div className="account-current">
                <Avatar account={current} size={52} ring />
                <div className="col" style={{ gap: 2 }}>
                  <div className="mac-h2">{current.name}</div>
                  <div className="muted">{current.title} · 当前登录</div>
                </div>
                <button className="btn btn--plain account-logout" type="button" onClick={() => { logout(); setMode('login') }}>
                  <LogOut /> 退出
                </button>
              </div>
            )}

            <div className="mac-sidebar__label" style={{ margin: '6px 2px' }}>本机已登录</div>
            <div className="group-list">
              {board.map((acc) => (
                <button
                  className="group-row account-row"
                  type="button"
                  key={acc.id}
                  onClick={() => handleSwitch(acc.id)}
                  disabled={acc.id === current?.id}
                >
                  <Avatar account={acc} size={36} />
                  <div className="col" style={{ gap: 1, alignItems: 'flex-start' }}>
                    <span className="group-row__title">{acc.name}</span>
                    <span className="group-row__sub">{acc.title}</span>
                  </div>
                  <span className="spacer" />
                  {acc.id === current?.id ? (
                    <Check className="account-check" />
                  ) : (
                    <span className="tag tag--blue">切换</span>
                  )}
                </button>
              ))}
            </div>

            <button className="btn btn--tinted btn--lg" type="button" onClick={() => { setMode('login'); setAccount(''); setPassword('') }}>
              <UserPlus /> 添加其它教师账号
            </button>
            <div className="account-hint">后续可按课表自动切换教师账号</div>
          </div>
        )}
      </div>
    </MacWindow>
  )
}
