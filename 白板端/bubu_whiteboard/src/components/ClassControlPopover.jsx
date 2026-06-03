import {
  X, MonitorCheck, Lock, Unlock, MonitorSmartphone, BellRing,
  MessageSquareText, BarChart3, Maximize2, Trash2, User,
} from 'lucide-react'
import { classControlData } from '../data/whiteboardModel.js'

// W00B04 课堂控制弹窗（深色：投屏与同步）
export default function ClassControlPopover() {
  const d = classControlData
  return (
    <div className="wb-popover wb-popover--dark wb-classctrl">
      <header className="wb-dark-head">
        <strong>课堂控制</strong>
        <button type="button" className="wb-pop-close"><X aria-hidden="true" /></button>
      </header>

      <section className="wb-cc-block">
        <div className="wb-cc-block-head">
          <span>学生投屏申请 <b>({d.requests.length})</b></span>
          <button type="button" className="wb-cc-clear"><Trash2 aria-hidden="true" /> 清空</button>
        </div>
        {d.requests.map((r) => (
          <div key={r.name} className="wb-cc-req">
            <span className="wb-cc-avatar"><User aria-hidden="true" /></span>
            <div className="wb-cc-req-info"><strong>{r.name}</strong><small>{r.cls}</small></div>
            <button type="button" className="wb-btn-allow">允许</button>
            <button type="button" className="wb-btn-later">稍后</button>
            <button type="button" className="wb-btn-reject">拒绝</button>
          </div>
        ))}
      </section>

      <section className="wb-cc-card">
        <MonitorCheck aria-hidden="true" />
        <div className="wb-cc-cast-info"><strong>全班观看 {d.boardCast.watch}</strong><small>{d.boardCast.note}</small></div>
        <button type="button" className="wb-btn-primary">开始投屏</button>
      </section>

      <section className="wb-cc-sync">
        <small className="wb-cc-label">课堂同步</small>
        <div className="wb-cc-syncbtns">
          <button type="button"><Lock aria-hidden="true" /> 全班锁屏</button>
          <button type="button"><Unlock aria-hidden="true" /> 解除锁屏</button>
          <button type="button"><MonitorSmartphone aria-hidden="true" /> 同步学生页</button>
          <button type="button" className="wb-warn"><BellRing aria-hidden="true" /> 提醒未连接</button>
        </div>
      </section>

      <div className="wb-cc-two">
        <div className="wb-cc-card2">
          <span><MessageSquareText aria-hidden="true" /> 消息回执</span>
          <strong>已读 {d.receipt.read} · 未读 {d.receipt.unread}</strong>
        </div>
        <div className="wb-cc-card2">
          <span><BarChart3 aria-hidden="true" /> 投屏状态</span>
          <button type="button" className="wb-btn-end">结束投屏</button>
          <small>{d.castStatus.note}</small>
        </div>
      </div>

      <section className="wb-cc-preview">
        <small className="wb-cc-label">学生端预览</small>
        <div className="wb-cc-preview-row">
          <div className="wb-cc-thumb" />
          <div className="wb-cc-preview-info"><span>学生看到的画面</span><em>已投屏 {d.castStatus.time}</em></div>
          <button type="button" className="wb-cc-expand"><Maximize2 aria-hidden="true" /></button>
        </div>
      </section>
    </div>
  )
}
