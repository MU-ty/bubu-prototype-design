import { X, ArrowLeftRight, UserPlus, LogOut } from 'lucide-react'
import { teacherAccountData } from '../data/whiteboardModel.js'

// W00B05 登录头像弹窗（深色：切换教师账号）
export default function TeacherAccountPopover({ data = teacherAccountData, uiState = {}, callbacks = {} }) {
  const d = data
  const isRuntime = uiState.source === 'runtime'
  const currentAvatar = d.current.avatar ?? d.current.name?.[0] ?? '师'
  const loginForm = d.loginForm ?? {}
  const loggedOut = uiState.loginState === 'logged-out'
  return (
    <div className="wb-popover wb-popover--dark wb-account" data-runtime-source={uiState.source}>
      <header className="wb-dark-head">
        <strong>教师账号</strong>
        <button type="button" className="wb-pop-close" data-action="closeTeacherAccount" onClick={() => callbacks.onClose?.()}><X aria-hidden="true" /></button>
      </header>

      <div className="wb-acc-current">
        <span className="wb-acc-avatar">{currentAvatar}</span>
        <div className="wb-acc-cur-info">
          <strong>{d.current.name} · {d.current.info} <span className={`wb-acc-badge${loggedOut ? ' is-out' : ''}`}>{loggedOut ? '未登录' : '已登录'}</span></strong>
          <small>{d.current.lesson}</small>
        </div>
      </div>

      {isRuntime && (
        <div className="wb-acc-login" data-login-state={uiState.loginState ?? 'logged-in'}>
          <label>
            <span>教师端账号</span>
            <input
              value={loginForm.account ?? ''}
              onChange={(event) => callbacks.onLoginFieldChange?.('account', event.target.value)}
              placeholder="请输入教师端账号"
            />
          </label>
          <label>
            <span>密码</span>
            <input
              value={loginForm.password ?? ''}
              onChange={(event) => callbacks.onLoginFieldChange?.('password', event.target.value)}
              placeholder="首次登录需要密码"
              type="password"
            />
          </label>
          <button type="button" onClick={() => callbacks.onLoginSubmit?.()}>登录并同步课表</button>
          {uiState.loginState === 'login-form-error' && <small className="wb-acc-error">请输入账号和密码</small>}
        </div>
      )}

      {isRuntime && d.cloudSummary && (
        <div className="wb-acc-sync-summary">
          <strong>云空间已同步</strong>
          <span>{d.cloudSummary.latestCourseware}</span>
          <small>课件 {d.cloudSummary.courseware} · 作业 {d.cloudSummary.homework} · 课堂记录 {d.cloudSummary.records}</small>
        </div>
      )}

      <div className="wb-acc-actions">
        <button type="button" onClick={() => callbacks.onSwitchRequest?.()}><ArrowLeftRight aria-hidden="true" /> 切换账号</button>
        <button type="button" onClick={() => callbacks.onAddTeacher?.()}><UserPlus aria-hidden="true" /> 添加教师账号</button>
        <button type="button" className="wb-acc-logout" onClick={() => callbacks.onLogout?.()}><LogOut aria-hidden="true" /> 退出登录</button>
      </div>

      <small className="wb-cc-label">其他账号</small>
      {d.others.map((o) => (
        <div key={o.name} className="wb-acc-other">
          <span className="wb-acc-avatar sm">{o.name[0]}</span>
          <span className="wb-acc-other-name">{o.name} · {o.subject}</span>
          <button type="button" className="wb-btn-switch" onClick={() => callbacks.onSwitchTeacher?.(o.id ?? o.name)}>切换</button>
        </div>
      ))}

      <footer className="wb-acc-foot">后续可按课表自动切换</footer>
    </div>
  )
}
