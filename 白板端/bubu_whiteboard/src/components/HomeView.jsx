import {
  Users, Wifi, Mic, MonitorUp, UsersRound, BookOpen, Clock,
  AlertTriangle, ChevronRight, Pencil,
} from 'lucide-react'
import { homeData } from '../data/whiteboardModel.js'
import SideStrip from './SideStrip.jsx'
import BallRadial from './BallRadial.jsx'

const topIconMap = { Users, Wifi, Mic, MonitorUp }
const preIconMap = { UsersRound, BookOpen, Clock }
const cardIconMap = { Wifi, Mic, MonitorUp }

const dots = Array.from({ length: homeData.connection.total }, (_, i) => {
  if (i < homeData.connection.online) return 'online'
  if (i < homeData.connection.online + homeData.connection.weak) return 'weak'
  return 'offline'
})

// W00B01 主页：Windows 桌面壁纸 + 课前检查信息屏（静态复刻）
export default function HomeView() {
  const h = homeData
  return (
    <div className="wb-home">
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

      <SideStrip docked />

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

        <section className="wb-card wb-connection">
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
            <aside className="wb-abnormal">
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
        </section>

        <div className="wb-status-cards">
          {h.statusCards.map((c) => {
            const Icon = cardIconMap[c.icon]
            return (
              <div key={c.id} className="wb-mini-card">
                <span className="wb-mini-title">{c.title}</span>
                <strong className={`wb-mini-value tone-${c.tone}`}><Icon aria-hidden="true" /> {c.value}</strong>
                <small>{c.sub}</small>
              </div>
            )
          })}
          <div className="wb-mini-card wb-notice">
            <span className="wb-mini-title">{h.teacherNotice.title}</span>
            <p>{h.teacherNotice.text}</p>
            <div className="wb-notice-foot"><small>{h.teacherNotice.time}</small><Pencil aria-hidden="true" /></div>
          </div>
        </div>
      </div>

      <BallRadial className="wb-radial--home" />
    </div>
  )
}
