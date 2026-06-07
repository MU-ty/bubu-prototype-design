import { useState } from 'react'
import {
  X,
  ArrowLeftRight,
  UserPlus,
  LogOut,
  CalendarDays,
  ShieldCheck,
} from 'lucide-react'
import { teacherAccountData } from '../data/whiteboardModel.js'

// W00B05 教师账号弹窗：当前账号展示与账号切换在同一小窗内完成。
export default function TeacherAccountPopover({ data = teacherAccountData, uiState = {}, callbacks = {} }) {
  const d = data
  const currentAvatar = d.current.avatar ?? d.current.name?.[0] ?? '师'
  const loggedOut = uiState.loginState === 'logged-out'
  const [panel, setPanel] = useState('overview')
  const [subjectName = '数学', className = ''] = String(d.current.info ?? '').split(/\s*[·|]\s*/)

  const handleSwitchTeacher = (teacherId) => {
    callbacks.onSwitchTeacher?.(teacherId)
    setPanel('overview')
  }

  const handleAddTeacher = () => {
    callbacks.onAddTeacher?.()
    setPanel('overview')
  }

  const handleLogout = () => {
    callbacks.onLogout?.()
    setPanel('overview')
  }

  return (
    <div className="wb-popover wb-popover--dark wb-account" data-runtime-source={uiState.source} data-account-panel={panel}>
      <header className="wb-dark-head">
        <div>
          <strong>教师账号</strong>
          <small>账号与课表同步</small>
        </div>
        <button type="button" className="wb-pop-close" data-action="closeTeacherAccount" onClick={() => callbacks.onClose?.()}><X aria-hidden="true" /></button>
      </header>

      <section className="wb-acc-hero">
        <span className="wb-acc-avatar">{currentAvatar}</span>
        <div className="wb-acc-cur-info">
          <div className="wb-acc-name-line">
            <strong>{d.current.name}</strong>
            <span className={`wb-acc-badge${loggedOut ? ' is-out' : ''}`}>{loggedOut ? '未登录' : '已登录'}</span>
          </div>
          <small>{d.current.info}</small>
          <p>当前科目：{subjectName}</p>
        </div>
      </section>

      <div className="wb-acc-tabs" role="tablist" aria-label="教师账号操作">
        <button type="button" className={panel === 'overview' ? 'is-active' : ''} onClick={() => setPanel('overview')}>当前账号</button>
        <button type="button" className={panel === 'switch' ? 'is-active' : ''} onClick={() => setPanel('switch')}>切换账号</button>
      </div>

      {panel === 'overview' && (
        <section className="wb-acc-panel wb-acc-overview">
          <div className="wb-acc-status-card">
            <span><CalendarDays aria-hidden="true" /> 授课科目</span>
            <strong>{subjectName}</strong>
            <small>{className || '课表已同步'}</small>
          </div>
          <div className="wb-acc-overview-actions">
            <button type="button" onClick={() => setPanel('switch')}><ArrowLeftRight aria-hidden="true" /> 切换账号</button>
            <button type="button" className="wb-acc-logout" onClick={handleLogout}><LogOut aria-hidden="true" /> 退出账号</button>
          </div>
        </section>
      )}

      {panel === 'switch' && (
        <section className="wb-acc-panel wb-acc-switch-panel">
          <div className="wb-acc-panel-head">
            <span><ArrowLeftRight aria-hidden="true" /> 账号切换</span>
            <small>在这个小窗内完成切换，不离开当前课堂</small>
          </div>
          <div className="wb-acc-current-row">
            <span className="wb-acc-avatar sm">{currentAvatar}</span>
            <div>
              <strong>{d.current.name}</strong>
              <small>{d.current.info}</small>
            </div>
            <em>当前</em>
          </div>
          <div className="wb-acc-other-list">
            {d.others.map((teacher) => (
              <button key={teacher.id ?? teacher.name} type="button" className="wb-acc-other" onClick={() => handleSwitchTeacher(teacher.id ?? teacher.name)}>
                <span className="wb-acc-avatar sm">{teacher.name[0]}</span>
                <span className="wb-acc-other-name">{teacher.name} · {teacher.subject}</span>
                <b>切换</b>
              </button>
            ))}
          </div>
          <div className="wb-acc-actions">
            <button type="button" onClick={handleAddTeacher}><UserPlus aria-hidden="true" /> 添加教师账号</button>
            <button type="button" className="wb-acc-logout" onClick={handleLogout}><LogOut aria-hidden="true" /> 退出账号</button>
          </div>
          <footer className="wb-acc-foot"><ShieldCheck aria-hidden="true" /> 切换后自动同步账号课表</footer>
        </section>
      )}
    </div>
  )
}
