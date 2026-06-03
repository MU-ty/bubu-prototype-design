import { X, ArrowLeftRight, UserPlus, LogOut } from 'lucide-react'
import { teacherAccountData } from '../data/whiteboardModel.js'

// W00B05 登录头像弹窗（深色：切换教师账号）
export default function TeacherAccountPopover() {
  const d = teacherAccountData
  return (
    <div className="wb-popover wb-popover--dark wb-account">
      <header className="wb-dark-head">
        <strong>教师账号</strong>
        <button type="button" className="wb-pop-close"><X aria-hidden="true" /></button>
      </header>

      <div className="wb-acc-current">
        <span className="wb-acc-avatar">张</span>
        <div className="wb-acc-cur-info">
          <strong>{d.current.name} · {d.current.info} <span className="wb-acc-badge">已登录</span></strong>
          <small>{d.current.lesson}</small>
        </div>
      </div>

      <div className="wb-acc-actions">
        <button type="button"><ArrowLeftRight aria-hidden="true" /> 切换账号</button>
        <button type="button"><UserPlus aria-hidden="true" /> 添加教师账号</button>
        <button type="button" className="wb-acc-logout"><LogOut aria-hidden="true" /> 退出登录</button>
      </div>

      <small className="wb-cc-label">其他账号</small>
      {d.others.map((o) => (
        <div key={o.name} className="wb-acc-other">
          <span className="wb-acc-avatar sm">{o.name[0]}</span>
          <span className="wb-acc-other-name">{o.name} · {o.subject}</span>
          <button type="button" className="wb-btn-switch">切换</button>
        </div>
      ))}

      <footer className="wb-acc-foot">后续可按课表自动切换</footer>
    </div>
  )
}
