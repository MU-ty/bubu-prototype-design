import {
  Users, Wifi, Mic, MonitorUp, UsersRound, BookOpen, Clock,
  AlertTriangle, ChevronRight, Pencil, RefreshCcw, Bell, ReceiptText,
} from 'lucide-react'
import { homeData } from '../data/whiteboardModel.js'
import SideStrip from './SideStrip.jsx'
import BallRadial from './BallRadial.jsx'

const topIconMap = { Users, Wifi, Mic, MonitorUp }
const preIconMap = { UsersRound, BookOpen, Clock }
const cardIconMap = { Wifi, Mic, MonitorUp }

// W00B01 主页：Windows 桌面壁纸 + 课前检查信息屏（静态复刻）
export default function HomeView({ data = homeData, uiState = {}, callbacks = {}, stripProps = {}, stripSlot = null }) {
  const h = data
  const isRuntime = uiState.source === 'runtime'
  const dots = Array.from({ length: h.connection.total }, (_, i) => {
    if (i < h.connection.online) return 'online'
    if (i < h.connection.online + h.connection.weak) return 'weak'
    return 'offline'
  })
  const runtimeActions = h.actionBar ?? []
  const receiptList = h.receiptList ?? {}
  const latestReceipt = h.lastReminderReceipt ?? receiptList.receipts?.[0]
  const activeOverlay = uiState.activeOverlay ?? (latestReceipt ? 'receipt' : 'abnormal')
  const showReceipt = activeOverlay === 'receipt' && latestReceipt
  const abnormalStudents = h.connection.abnormalStudents ?? []
  const runtimePanelTone = showReceipt && latestReceipt?.failedCount ? 'warn' : 'ok'

  function handleAction(actionId) {
    if (actionId === 'refreshHome') callbacks.onRefresh?.()
    if (actionId === 'refreshConnections') callbacks.onRefreshConnections?.()
    if (actionId === 'remindUnconnected') callbacks.onRemindUnconnected?.()
    if (actionId === 'loadReceipts') callbacks.onLoadReceipts?.()
  }

  function renderMiniCard(card) {
    const Icon = cardIconMap[card.icon]
    const content = (
      <>
        <span className="wb-mini-title">{card.title}</span>
        <strong className={`wb-mini-value tone-${card.tone}`}><Icon aria-hidden="true" /> {card.value}</strong>
        <small>{card.sub}</small>
      </>
    )
    if (!isRuntime || !card.device) {
      return <div key={card.id} className="wb-mini-card">{content}</div>
    }
    return (
      <button
        key={card.id}
        type="button"
        className="wb-mini-card wb-mini-card--button"
        data-device={card.device}
        onClick={() => callbacks.onToggleDevice?.(card.device)}
      >
        {content}
      </button>
    )
  }

  return (
    <div className="wb-home" data-runtime-source={uiState.source}>
      <div className="wb-home-clock">
        <strong>{h.clock}</strong>
        <span>{h.date}</span>
      </div>

      <header className="wb-home-status">
        <div className="wb-home-status-teacher">
          <span className="wb-home-avatar">张</span>
          <span>{h.teacher}</span>
        </div>
        <span className="wb-home-course">{h.courseTitle}</span>
        <div className="wb-home-status-items">
          {h.topStatus.map((s) => {
            const Icon = topIconMap[s.icon]
            return <span key={s.label}><Icon aria-hidden="true" /> {s.label}</span>
          })}
        </div>
        <span className="wb-home-rclock">{h.rightClock}</span>
      </header>

      {stripSlot ?? <SideStrip docked activeId="home" {...stripProps} />}

      <div className="wb-home-body">
        <section className="wb-card wb-precheck">
          <h3>课前检查</h3>
          <p className="wb-card-sub">请确认班级、课节和设备状态</p>
          {h.precheck.map((item) => {
            const Icon = preIconMap[item.icon]
            return (
              <div key={item.title} className="wb-precheck-item">
                <span className="wb-precheck-ico"><Icon aria-hidden="true" /></span>
                <div>
                  <small>{item.title}</small>
                  <strong>{item.main}</strong>
                  {item.sub && <em>{item.sub}</em>}
                </div>
              </div>
            )
          })}
        </section>

        <section className="wb-card wb-connection" data-receipt-status={receiptList.status ?? 'idle'}>
          <div className="wb-conn-head">
            <span className="wb-conn-title"><UsersRound aria-hidden="true" /> 学生连接</span>
            <span className="wb-conn-selected">已选择 {h.connection.selected}</span>
          </div>
          <div className="wb-conn-main">
            <div className="wb-dot-grid">
              {dots.map((status, i) => (
                <span key={i} className={`wb-dot is-${status}`} />
              ))}
            </div>
            <aside
              className="wb-abnormal"
              onClick={() => callbacks.onShowAbnormal?.()}
              data-abnormal-count={h.connection.abnormal}
            >
              <AlertTriangle aria-hidden="true" />
              <small>异常学生</small>
              <strong>{h.connection.abnormal} 人</strong>
              {h.connection.abnormalDetail.map((d) => (
                <p key={d}>{d} <ChevronRight aria-hidden="true" /></p>
              ))}
            </aside>
          </div>
          <div className="wb-conn-legend">
            <span><i className="dot-online" /> 在线({h.connection.online})</span>
            <span><i className="dot-weak" /> 网络较弱({h.connection.weak})</span>
            <span><i className="dot-offline" /> 离线({h.connection.offline})</span>
          </div>
          {isRuntime && (
            <div className="wb-home-actions" data-last-action={uiState.lastAction ?? 'idle'}>
              {runtimeActions.map((action) => {
                const Icon = action.icon === 'RefreshCcw' ? RefreshCcw : action.icon === 'Bell' ? Bell : ReceiptText
                return (
                  <button
                    key={action.id}
                    type="button"
                    className={`wb-home-action tone-${action.tone ?? 'blue'}`}
                    data-action={action.id}
                    onClick={() => handleAction(action.id)}
                  >
                    <Icon aria-hidden="true" />
                    {action.label}
                  </button>
                )
              })}
            </div>
          )}
          {isRuntime && (
            <div className={`wb-home-runtime-panel tone-${runtimePanelTone}`} data-panel={showReceipt ? 'receipt' : 'abnormal'}>
              <div>
                <strong>{showReceipt ? '消息回执' : '异常详情'}</strong>
                <span>{uiState.apiStatus ?? '课前检查已同步'}</span>
              </div>
              {showReceipt ? (
                <p>
                  {latestReceipt.title ?? '提醒未连接'}：
                  成功 {latestReceipt.successCount ?? 0} 人 · 失败 {latestReceipt.failedCount ?? 0} 人 ·
                  可重试 {latestReceipt.retryableStudentIds?.length ?? 0} 人
                </p>
              ) : (
                <p>
                  {abnormalStudents.slice(0, 3).map((student) => `${student.name}(${student.connectionStatus}/${student.deviceType})`).join('、') || '暂无异常学生'}
                </p>
              )}
            </div>
          )}
        </section>

        <div className="wb-status-cards">
          {h.statusCards.map(renderMiniCard)}
          <div className="wb-mini-card wb-notice">
            <span className="wb-mini-title">{h.teacherNotice.title}</span>
            <p>{h.teacherNotice.text}</p>
            <div className="wb-notice-foot">
              <small>{h.teacherNotice.time}</small>
              {isRuntime && h.homeSync ? <small>{h.homeSync}</small> : <Pencil aria-hidden="true" />}
            </div>
          </div>
        </div>
      </div>

      {!isRuntime && <BallRadial className="wb-radial--home" />}
    </div>
  )
}
