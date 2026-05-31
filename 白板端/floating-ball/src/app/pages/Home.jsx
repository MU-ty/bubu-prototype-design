import { useEffect, useState } from 'react'
import {
  Wifi, Mic, Tv, Volume2, Check, AlertTriangle, Users, CalendarClock,
  ChevronRight, Image, Presentation, BookOpen, MonitorSmartphone, PenSquare, Columns2, Pin,
} from 'lucide-react'
import { TrafficLights } from '../components/MacWindow.jsx'
import Avatar from '../components/Avatar.jsx'
import {
  getCurrentAccount, getActiveClass, attendanceOf, getStudents,
  getCurrentPeriod, getNextPeriod, getDeviceStatus, getMessages, getSchedule,
} from '../data/session.js'

const bridge = typeof window !== 'undefined' ? window.whiteboard : undefined
const DEVICE_ICON = { network: Wifi, mic: Mic, projector: Tv, speaker: Volume2 }
const DOCK = [
  { id: 'cloud', label: '云空间', icon: Presentation },
  { id: 'textbook', label: '电子课本', icon: BookOpen },
  { id: 'classroom', label: '课堂控制', icon: MonitorSmartphone },
  { id: 'whiteboard', label: '白板', icon: PenSquare },
  { id: 'split', label: '分屏', icon: Columns2 },
]

export default function Home() {
  const account = getCurrentAccount()
  const cls = getActiveClass()
  const att = attendanceOf(cls.id)
  const students = getStudents(cls.id)
  const period = getCurrentPeriod()
  const next = getNextPeriod()
  const devices = getDeviceStatus()
  const messages = getMessages()
  const schedule = getSchedule()
  const abnormal = students.filter((s) => !s.online || s.weakSignal)
  const classMatches = period ? period.class === cls.name : true

  const [clock, setClock] = useState(() => new Date())
  const [toast, setToast] = useState('')
  useEffect(() => {
    const t = setInterval(() => setClock(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  function flash(msg) { setToast(msg); window.clearTimeout(flash._t); flash._t = window.setTimeout(() => setToast(''), 2000) }
  const hh = String(clock.getHours()).padStart(2, '0')
  const mm = String(clock.getMinutes()).padStart(2, '0')

  async function applyWallpaper() {
    const url = makeWallpaper()
    if (!bridge?.setWallpaper) { flash('壁纸设置仅在 Electron 中可用'); return }
    const res = await bridge.setWallpaper(url)
    flash(res?.ok ? '已设为 Windows 桌面壁纸' : '设置壁纸失败：' + (res?.reason || ''))
  }

  const checks = [
    { id: 'class', label: '班级核对', value: cls.name, ok: classMatches, hint: classMatches ? '与课表一致' : '与课表不一致' },
    { id: 'period', label: '当前课节', value: period ? `第${period.no}节 · ${period.subject}` : '—', ok: true, hint: period?.time || '' },
    { id: 'next', label: '下一节课', value: next ? `${next.subject} · ${next.class}` : '今日已结束', ok: true, hint: next?.time || '' },
    { id: 'conn', label: '学生连接', value: `${att.online}/${att.total}`, ok: att.online >= att.total * 0.8, hint: `出勤 ${att.rate}%` },
    { id: 'abn', label: '异常学生', value: `${abnormal.length} 人`, ok: abnormal.length === 0, hint: abnormal.slice(0, 3).map((s) => s.name).join('、') || '无' },
  ]

  return (
    <div className="home-desktop">
      <div className="home-menubar">
        <TrafficLights />
        <span className="home-brand">步步数字课堂 · 白板端</span>
        <span className="spacer" />
        {account && <span className="home-acc"><Avatar account={account} size={22} /> {account.name}</span>}
        <span className="home-clock-mini mono">{hh}:{mm}</span>
      </div>

      <div className="home-body">
        {/* 顶部 Hero：时间 + 出勤 + 班级 */}
        <section className="home-hero">
          <div className="home-time">
            <div className="home-time__big mono">{hh}<span className="home-colon">:</span>{mm}</div>
            <div className="home-date">{schedule.date}</div>
          </div>
          <div className="home-hero__cards">
            <div className="home-stat">
              <AttRing rate={att.rate} />
              <div>
                <div className="home-stat__num">{att.online}<span>/{att.total}</span></div>
                <div className="home-stat__label">学生在线 · 出勤 {att.rate}%</div>
              </div>
            </div>
            <div className="home-class">
              <span className="tag tag--blue">{cls.name}</span>
              <div className="home-class__period">{period ? `第 ${period.no} 节 · ${period.subject}` : '课间'}</div>
              <div className="muted">{period?.time}</div>
            </div>
          </div>
        </section>

        <div className="home-grid">
          {/* 课前检查 */}
          <section className="glass-card">
            <div className="glass-card__head"><CalendarClock size={16} /> 课前检查</div>
            <div className="home-checks">
              {checks.map((c) => (
                <div className="home-check" key={c.id}>
                  <span className={`home-check__icon ${c.ok ? 'ok' : 'warn'}`}>{c.ok ? <Check size={14} /> : <AlertTriangle size={14} />}</span>
                  <div className="home-check__main">
                    <span className="home-check__label">{c.label}</span>
                    <span className="home-check__hint">{c.hint}</span>
                  </div>
                  <span className="home-check__value">{c.value}</span>
                </div>
              ))}
            </div>
            <div className="home-devices">
              {devices.map((d) => {
                const Icon = DEVICE_ICON[d.id] || Wifi
                return (
                  <div className={`home-device ${d.ok ? 'ok' : 'warn'}`} key={d.id} title={d.detail}>
                    <Icon size={16} />
                    <span>{d.label}</span>
                    <b>{d.value}</b>
                  </div>
                )
              })}
            </div>
          </section>

          {/* 学生白板连接态 */}
          <section className="glass-card">
            <div className="glass-card__head"><Users size={16} /> 学生白板 · 在线 {att.online}/{att.total}</div>
            <div className="home-boards">
              {students.map((s) => (
                <div className={`home-board${s.online ? (s.weakSignal ? ' is-weak' : ' is-on') : ' is-off'}`} key={s.id} title={`${s.name}${s.online ? (s.weakSignal ? ' · 信号弱' : ' · 已连接') : ' · 未连接'}`}>
                  <span className="home-board__no">{s.seat}</span>
                  <span className="home-board__name">{s.name}</span>
                </div>
              ))}
            </div>
            <div className="home-legend">
              <span><i className="dot dot--green" /> 已连接</span>
              <span><i className="dot dot--orange" /> 信号弱</span>
              <span><i className="dot dot--gray" /> 未连接</span>
            </div>
          </section>

          {/* 课前消息 */}
          <section className="glass-card">
            <div className="glass-card__head"><Pin size={16} /> 课前消息</div>
            <div className="home-msgs">
              {messages.map((m) => (
                <div className={`home-msg${m.pinned ? ' is-pinned' : ''}`} key={m.id}>
                  <div className="home-msg__top">
                    <b>{m.title}</b>
                    <span className="muted">{m.from} · {m.time}</span>
                  </div>
                  <div className="home-msg__body">{m.body}</div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* 底部 Dock：打开各子页面 + 设壁纸 */}
      <div className="home-dock">
        {DOCK.map((d) => (
          <button key={d.id} className="dock-item" onClick={() => bridge?.openWindow(d.id)} title={d.label}>
            <d.icon size={26} />
            <span>{d.label}</span>
          </button>
        ))}
        <span className="dock-sep" />
        <button className="dock-item" onClick={applyWallpaper} title="设为 Windows 桌面壁纸">
          <Image size={26} />
          <span>设壁纸</span>
        </button>
      </div>

      <div className={`toast${toast ? ' is-visible' : ''}`}>{toast}</div>
    </div>
  )
}

function AttRing({ rate }) {
  const r = 26
  const c = 2 * Math.PI * r
  return (
    <svg className="att-ring" viewBox="0 0 64 64">
      <circle cx="32" cy="32" r={r} className="att-ring__bg" />
      <circle cx="32" cy="32" r={r} className="att-ring__fg" strokeDasharray={c} strokeDashoffset={c * (1 - rate / 100)} />
    </svg>
  )
}

// 生成与主页一致的渐变壁纸（canvas → dataURL）
function makeWallpaper() {
  const w = window.screen?.width || 1920
  const h = window.screen?.height || 1080
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  const g = ctx.createLinearGradient(0, 0, w, h)
  g.addColorStop(0, '#10243f')
  g.addColorStop(0.45, '#1e4e8c')
  g.addColorStop(1, '#3f7fd6')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  const blob = (x, y, rad, col) => {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, rad)
    rg.addColorStop(0, col)
    rg.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = rg
    ctx.fillRect(0, 0, w, h)
  }
  blob(w * 0.2, h * 0.25, w * 0.34, 'rgba(120,180,255,0.45)')
  blob(w * 0.82, h * 0.7, w * 0.4, 'rgba(80,120,220,0.4)')
  blob(w * 0.6, h * 0.1, w * 0.3, 'rgba(180,210,255,0.25)')
  return c.toDataURL('image/png')
}
