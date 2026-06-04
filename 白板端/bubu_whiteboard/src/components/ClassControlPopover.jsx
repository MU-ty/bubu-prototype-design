import {
  X, MonitorCheck, Lock, Unlock, MonitorSmartphone, BellRing,
  MessageSquareText, BarChart3, Maximize2, Trash2, User,
} from 'lucide-react'
import { classControlData } from '../data/whiteboardModel.js'

// W00B04 课堂控制弹窗（深色：投屏与同步）
export default function ClassControlPopover({ data = classControlData, uiState = {}, callbacks = {} }) {
  const d = data
  const syncButtons = d.syncButtons ?? [
    { id: 'lockClass', label: '全班锁屏', icon: 'Lock' },
    { id: 'unlockClass', label: '解除锁屏', icon: 'Unlock' },
    { id: 'syncPage', label: '同步学生页', icon: 'MonitorSmartphone' },
    { id: 'remindUnconnected', label: '提醒未连接', icon: 'BellRing', warn: true },
  ]
  const iconMap = { Lock, Unlock, MonitorSmartphone, BellRing }
  return (
    <div className="wb-popover wb-popover--dark wb-classctrl" data-runtime-source={uiState.source}>
      <header className="wb-dark-head">
        <strong>课堂控制</strong>
        <button type="button" className="wb-pop-close" data-action="closeClassControl" onClick={() => callbacks.onClose?.()}><X aria-hidden="true" /></button>
      </header>

      <section className="wb-cc-block">
        <div className="wb-cc-block-head">
          <span>学生投屏申请 <b>({d.requests.length})</b></span>
          <button type="button" className="wb-cc-clear" onClick={() => callbacks.onClearRequests?.()}><Trash2 aria-hidden="true" /> 清空</button>
        </div>
        {d.requests.map((r) => (
          <div key={r.id ?? r.name} className="wb-cc-req" data-request-id={r.id ?? r.name} data-request-source={r.source ?? 'fixture'}>
            <span className="wb-cc-avatar"><User aria-hidden="true" /></span>
            <div className="wb-cc-req-info"><strong>{r.name}</strong><small>{r.cls}</small></div>
            <button type="button" className="wb-btn-allow" onClick={() => callbacks.onAllowStudentCast?.(r.id)}>允许</button>
            <button type="button" className="wb-btn-later" onClick={() => callbacks.onDeferStudentCast?.(r.id)}>稍后</button>
            <button type="button" className="wb-btn-reject" onClick={() => callbacks.onRejectStudentCast?.(r.id)}>拒绝</button>
          </div>
        ))}
      </section>

      <section className="wb-cc-card">
        <MonitorCheck aria-hidden="true" />
        <div className="wb-cc-cast-info"><strong>全班观看 {d.boardCast.watch}</strong><small>{d.boardCast.note}</small></div>
        <button type="button" className="wb-btn-primary" onClick={() => callbacks.onStartCast?.()}>
          {d.boardCast.actionLabel ?? '开始投屏'}
        </button>
      </section>

      <section className="wb-cc-sync">
        <small className="wb-cc-label">课堂同步</small>
        <div className="wb-cc-syncbtns">
          {syncButtons.map((button) => {
            const Icon = iconMap[button.icon] ?? BellRing
            return (
              <button
                key={button.id}
                type="button"
                className={button.warn ? 'wb-warn' : undefined}
                data-action={button.id}
                onClick={() => callbacks.onSyncAction?.(button.id)}
              >
                <Icon aria-hidden="true" /> {button.label}
              </button>
            )
          })}
        </div>
      </section>

      <div className="wb-cc-two">
        <div className="wb-cc-card2">
          <span><MessageSquareText aria-hidden="true" /> 消息回执</span>
          <strong>已读 {d.receipt.read} · 未读 {d.receipt.unread}</strong>
          {d.receipt.last && <small>{d.receipt.last}</small>}
          <button type="button" className="wb-btn-receipt" data-action="loadReceipts" onClick={() => callbacks.onLoadReceipts?.()}>查看回执</button>
        </div>
        <div className="wb-cc-card2">
          <span><BarChart3 aria-hidden="true" /> 投屏状态</span>
          <button type="button" className="wb-btn-end" onClick={() => callbacks.onEndCast?.()}>结束投屏</button>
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
      {uiState.source === 'runtime' && (
        <div className="wb-cc-runtime-note" data-shared-state={uiState.sharedStateReady ? 'ready' : 'pending'}>
          <strong>{uiState.lastAction ?? '共享状态已接入'}</strong>
          <span>{uiState.apiStatus ?? 'B01 与 B04 使用同一批学生连接 / 回执 / 投屏状态'}</span>
        </div>
      )}
    </div>
  )
}
