import { useEffect, useMemo, useRef, useState } from 'react'
import {
  MonitorUp, MonitorDown, Lock, Unlock, Vote, Users, Bell, MailCheck,
  ShieldCheck, Layers, User, Hand, Check, X, Play, Square, Crown, RefreshCw,
  MonitorSmartphone,
} from 'lucide-react'
import AppView from '../components/AppView.jsx'
import { getActiveClass, getStudents, attendanceOf, getMessages } from '../data/session.js'
import { emit } from '../lib/bus.js'

const SECTIONS = [
  { id: 'cast', label: '投屏控制', icon: MonitorUp },
  { id: 'vote', label: '投票互动', icon: Vote },
  { id: 'students', label: '学生状态', icon: Users },
  { id: 'receipts', label: '消息回执', icon: MailCheck },
  { id: 'rules', label: '协同规则', icon: ShieldCheck },
]

const CONTROL_TABS = [
  { id: 'cast', label: '投屏', icon: MonitorUp },
  { id: 'vote', label: '投票', icon: Vote },
  { id: 'students', label: '连接', icon: Users },
  { id: 'receipts', label: '回执', icon: MailCheck },
  { id: 'rules', label: '规则', icon: ShieldCheck },
]

const CAST_RULES = [
  '教师白板投到学生端时，默认只读跟随；标注、保存、自由翻页都需要单独授权。',
  '学生投屏到白板时，默认由教师点名；开启申请后进入队列，同一时刻只允许一名学生投屏。',
  '教师拥有最高控制权，可随时中断学生投屏并切回自己的白板或课本页面。',
  '学生投屏只采集课堂容器，自动隐藏桌面、通知和其他应用，避免隐私泄露。',
  '断线重连后自动恢复到教师当前页面、投屏范围和已授权权限。',
]

function Toggle({ on, onClick }) {
  return <button className={`switch${on ? ' is-on' : ''}`} type="button" role="switch" aria-checked={on} onClick={onClick} />
}

function MiniPerm({ label, value, onClick }) {
  return (
    <div className="cr-mini-perm">
      <span>{label}</span>
      <span className="spacer" />
      <Toggle on={value} onClick={onClick} />
    </div>
  )
}

export function ClassroomControlPanel({ onClose }) {
  const cls = getActiveClass()
  const students = useMemo(() => getStudents(cls.id), [cls.id])
  const att = attendanceOf(cls.id)
  const offline = students.filter((s) => !s.online)
  const onlineStudents = students.filter((s) => s.online)
  const messages = useMemo(() => getMessages(), [])

  const [tab, setTab] = useState('cast')
  const [locked, setLocked] = useState(false)
  const [toast, setToast] = useState('')
  const toastTimer = useRef(null)

  const [castScope, setCastScope] = useState('all')
  const [perms, setPerms] = useState({ annotate: false, save: false, page: false })
  const [autoRestore, setAutoRestore] = useState(true)
  const [casting, setCasting] = useState(false)
  const [requestMode, setRequestMode] = useState('pick')
  const [containerOnly, setContainerOnly] = useState(true)
  const [queue, setQueue] = useState(() =>
    students.filter((s) => s.online).slice(2, 6).map((s, i) => ({
      id: s.id,
      name: s.name,
      time: `09:${20 + i}`,
    })),
  )
  const [activeCaster, setActiveCaster] = useState(null)
  const [vote, setVote] = useState(null)

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  const activeCasterName = students.find((s) => s.id === activeCaster)?.name

  function flash(msg) {
    setToast(msg)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 1800)
  }

  function toggleLock() {
    const next = !locked
    setLocked(next)
    emit('class:lock', { locked: next })
    flash(next ? '已锁定全班屏幕' : '已解锁全班屏幕')
  }

  function syncStudents() {
    emit('textbook:sync-page', { from: 'classroom-flyout' })
    flash('已同步学生页面')
  }

  function remindOffline() {
    emit('class:remind', { ids: offline.map((s) => s.id) })
    flash(offline.length ? `已提醒 ${offline.length} 名未连接学生` : '当前没有未连接学生')
  }

  function startCast() {
    setCasting(true)
    emit('cast:board-to-students', { scope: castScope, perms, autoRestore })
    flash(`已投屏到${castScope === 'all' ? '全班' : castScope === 'group' ? '分组' : '指定学生'}`)
  }

  function stopCast() {
    setCasting(false)
    emit('cast:board-stop', {})
    flash('已停止投屏')
  }

  function approve(id) {
    const stu = queue.find((q) => q.id === id)
    setActiveCaster(id)
    setQueue((q) => q.filter((x) => x.id !== id))
    emit('cast:student-to-board', { studentId: id })
    flash(`${stu?.name || '学生'} 正在投屏`)
  }

  function reject(id) {
    setQueue((q) => q.filter((x) => x.id !== id))
    flash('已移出申请队列')
  }

  function interrupt() {
    setActiveCaster(null)
    emit('cast:interrupt', {})
    flash('已中断学生投屏')
  }

  function pickRandom() {
    const s = onlineStudents[Math.floor(Math.random() * onlineStudents.length)]
    if (!s) {
      flash('当前没有在线学生')
      return
    }
    setActiveCaster(s.id)
    emit('cast:student-to-board', { studentId: s.id, picked: true })
    flash(`点名 ${s.name} 投屏`)
  }

  function startVote(kind) {
    const options = kind === 'tf'
      ? [{ key: 'T', label: '正确', count: 0 }, { key: 'F', label: '错误', count: 0 }]
      : ['A', 'B', 'C', 'D'].map((k) => ({ key: k, label: k, count: 0 }))
    setVote({ active: true, question: '本题答案', options, total: 0 })
    emit('vote:start', { kind })
    flash('已发起投票')
  }

  function simulateVotes() {
    setVote((v) => {
      if (!v) return v
      const options = v.options.map((o) => ({ ...o, count: o.count + Math.floor(Math.random() * 6) }))
      return { ...v, options, total: options.reduce((sum, o) => sum + o.count, 0) }
    })
  }

  function endVote() {
    setVote((v) => (v ? { ...v, active: false } : v))
    emit('vote:end', {})
    flash('投票已结束')
  }

  return (
    <aside className="classroom-flyout" role="dialog" aria-label="课堂控制">
      <header className="cr-fly-head">
        <span className="cr-fly-head__icon"><MonitorSmartphone size={18} /></span>
        <div className="cr-fly-title">
          <span>课堂控制</span>
          <b>{cls.name} · 在线 {att.online}/{att.total}</b>
        </div>
        <button className="cr-fly-btn cr-fly-btn--icon" type="button" onClick={onClose} aria-label="关闭课堂控制">
          <X size={16} />
        </button>
      </header>

      <div className="cr-fly-summary" aria-label="课堂状态">
        <span><Users size={14} /> {att.rate}% 在线</span>
        <span><MonitorUp size={14} /> 队列 {queue.length}</span>
        {locked && <span className="is-danger"><Lock size={14} /> 已锁屏</span>}
        {casting && <span className="is-live"><Play size={14} /> 投屏中</span>}
      </div>

      <div className="cr-fly-actions">
        <button className={`cr-fly-btn ${locked ? 'cr-fly-btn--danger' : 'cr-fly-btn--primary'}`} type="button" onClick={toggleLock}>
          {locked ? <Unlock size={15} /> : <Lock size={15} />}
          {locked ? '解锁全班' : '锁屏全班'}
        </button>
        <button className="cr-fly-btn" type="button" onClick={syncStudents}>
          <RefreshCw size={15} /> 同步页面
        </button>
        <button className="cr-fly-btn" type="button" onClick={remindOffline} disabled={!offline.length}>
          <Bell size={15} /> 提醒未连接
        </button>
      </div>

      <nav className="cr-fly-tabs" aria-label="课堂控制分区">
        {CONTROL_TABS.map((item) => (
          <button
            key={item.id}
            className={tab === item.id ? 'is-active' : ''}
            type="button"
            onClick={() => setTab(item.id)}
          >
            <item.icon size={15} />
            <span>{item.label}</span>
            {item.id === 'cast' && queue.length > 0 && <b>{queue.length}</b>}
            {item.id === 'students' && offline.length > 0 && <b>{offline.length}</b>}
          </button>
        ))}
      </nav>

      <div className="cr-fly-body">
        {tab === 'cast' && (
          <>
            <section className="cr-fly-section">
              <div className="cr-fly-section__head">
                <MonitorUp size={16} />
                <span>白板投到学生</span>
                <em>{casting ? '进行中' : '待开始'}</em>
              </div>
              <div className="cr-scope-row" role="group" aria-label="投送范围">
                {[['all', '全班', Users], ['group', '分组', Layers], ['student', '个人', User]].map(([id, label, Icon]) => (
                  <button key={id} className={castScope === id ? 'is-active' : ''} type="button" onClick={() => setCastScope(id)}>
                    <Icon size={13} /> {label}
                  </button>
                ))}
              </div>
              <MiniPerm label="标注" value={perms.annotate} onClick={() => setPerms((p) => ({ ...p, annotate: !p.annotate }))} />
              <MiniPerm label="保存/截图" value={perms.save} onClick={() => setPerms((p) => ({ ...p, save: !p.save }))} />
              <MiniPerm label="自由翻页" value={perms.page} onClick={() => setPerms((p) => ({ ...p, page: !p.page }))} />
              <MiniPerm label="断线恢复" value={autoRestore} onClick={() => setAutoRestore((v) => !v)} />
              {casting ? (
                <button className="cr-fly-btn cr-fly-btn--danger cr-fly-btn--wide" type="button" onClick={stopCast}>
                  <Square size={15} /> 停止投屏
                </button>
              ) : (
                <button className="cr-fly-btn cr-fly-btn--primary cr-fly-btn--wide" type="button" onClick={startCast}>
                  <Play size={15} /> 开始投屏
                </button>
              )}
            </section>

            <section className="cr-fly-section">
              <div className="cr-fly-section__head">
                <MonitorDown size={16} />
                <span>学生投到白板</span>
                <em>{requestMode === 'pick' ? '教师点名' : '学生申请'}</em>
              </div>
              <div className="cr-scope-row" role="group" aria-label="学生投屏模式">
                <button className={requestMode === 'pick' ? 'is-active' : ''} type="button" onClick={() => setRequestMode('pick')}>点名</button>
                <button className={requestMode === 'apply' ? 'is-active' : ''} type="button" onClick={() => setRequestMode('apply')}>申请队列</button>
              </div>
              {activeCaster ? (
                <div className="cr-active cr-active--mini">
                  <Crown size={15} />
                  <b>{activeCasterName}</b>
                  <span>正在投屏</span>
                  <button type="button" onClick={interrupt}>中断</button>
                </div>
              ) : (
                <button className="cr-fly-btn cr-fly-btn--soft cr-fly-btn--wide" type="button" onClick={pickRandom}>
                  <Hand size={15} /> 点名一名在线学生
                </button>
              )}
              <div className="cr-queue-head">
                <span>申请队列</span>
                <b>{queue.length}</b>
              </div>
              {queue.length === 0 ? (
                <div className="cr-empty">暂无投屏申请</div>
              ) : (
                <div className="cr-queue-list">
                  {queue.map((item, index) => (
                    <div className="cr-queue-item" key={item.id}>
                      <strong>{index + 1}</strong>
                      <span>{item.name}</span>
                      <em>{item.time}</em>
                      <button className="cr-icon-action" type="button" onClick={() => reject(item.id)} aria-label={`拒绝 ${item.name}`}>
                        <X size={14} />
                      </button>
                      <button className="cr-fly-btn cr-fly-btn--primary" type="button" onClick={() => approve(item.id)}>
                        <Check size={14} /> 通过
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <MiniPerm label="仅投课堂容器" value={containerOnly} onClick={() => setContainerOnly((v) => !v)} />
            </section>
          </>
        )}

        {tab === 'vote' && (
          <section className="cr-fly-section">
            <div className="cr-fly-section__head">
              <Vote size={16} />
              <span>投票</span>
              <em>{vote?.active ? '进行中' : vote ? '已结束' : '未开始'}</em>
            </div>
            {!vote ? (
              <div className="cr-vote-start">
                <button className="cr-fly-btn cr-fly-btn--primary" type="button" onClick={() => startVote('tf')}>正确 / 错误</button>
                <button className="cr-fly-btn cr-fly-btn--primary" type="button" onClick={() => startVote('abcd')}>A / B / C / D</button>
              </div>
            ) : (
              <>
                <div className="cr-vote-title">{vote.question}</div>
                <div className="cr-vote-list">
                  {vote.options.map((option) => {
                    const pct = vote.total ? Math.round((option.count / vote.total) * 100) : 0
                    return (
                      <div className="cr-vote-row" key={option.key}>
                        <span>{option.label}</span>
                        <i><b style={{ width: `${pct}%` }} /></i>
                        <em>{option.count} · {pct}%</em>
                      </div>
                    )
                  })}
                </div>
                <div className="cr-vote-actions">
                  {vote.active && <button className="cr-fly-btn" type="button" onClick={simulateVotes}>收票</button>}
                  {vote.active ? (
                    <button className="cr-fly-btn cr-fly-btn--danger" type="button" onClick={endVote}>结束投票</button>
                  ) : (
                    <button className="cr-fly-btn cr-fly-btn--soft" type="button" onClick={() => setVote(null)}>再投一次</button>
                  )}
                </div>
              </>
            )}
          </section>
        )}

        {tab === 'students' && (
          <section className="cr-fly-section">
            <div className="cr-fly-section__head">
              <Users size={16} />
              <span>学生连接</span>
              <em>{offline.length} 未连接</em>
            </div>
            <div className="cr-connect-grid">
              <div><b>{att.online}</b><span>在线</span></div>
              <div><b>{offline.length}</b><span>未连接</span></div>
              <div><b>{students.filter((s) => s.weakSignal).length}</b><span>弱信号</span></div>
            </div>
            <button className="cr-fly-btn cr-fly-btn--wide" type="button" onClick={remindOffline} disabled={!offline.length}>
              <Bell size={15} /> 提醒未连接学生
            </button>
            <div className="cr-student-strip">
              {students.slice(0, 18).map((s) => (
                <span className={s.online ? (s.weakSignal ? 'is-weak' : 'is-online') : 'is-offline'} key={s.id} title={s.name}>
                  {s.name}
                </span>
              ))}
            </div>
          </section>
        )}

        {tab === 'receipts' && (
          <section className="cr-fly-section">
            <div className="cr-fly-section__head">
              <MailCheck size={16} />
              <span>消息回执</span>
              <em>{messages.length} 条</em>
            </div>
            <div className="cr-receipt-list">
              {messages.map((message, index) => {
                const read = Math.min(att.total, Math.round(att.online * (0.78 + index * 0.06)))
                const unread = students.filter((s) => !s.online).slice(0, Math.max(0, att.total - read))
                return (
                  <div className="cr-receipt-item" key={message.id}>
                    <div>
                      <strong>{message.title}</strong>
                      <span>{message.from} · {message.time}</span>
                    </div>
                    <b>已读 {read}/{att.total}</b>
                    {unread.length > 0 && <em>未读：{unread.slice(0, 3).map((s) => s.name).join('、')}</em>}
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {tab === 'rules' && (
          <section className="cr-fly-section">
            <div className="cr-fly-section__head">
              <ShieldCheck size={16} />
              <span>投屏协同规则</span>
              <em>教师优先</em>
            </div>
            <div className="cr-rule-list">
              {CAST_RULES.map((rule) => (
                <div className="cr-rule-item" key={rule}>
                  <Check size={14} />
                  <span>{rule}</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      <div className={`cr-fly-toast${toast ? ' is-visible' : ''}`}>{toast}</div>
    </aside>
  )
}

export default function Classroom({ onBack }) {
  const cls = getActiveClass()
  const students = useMemo(() => getStudents(cls.id), [cls.id])
  const att = attendanceOf(cls.id)
  const offline = students.filter((s) => !s.online)

  const [section, setSection] = useState('cast')
  const [locked, setLocked] = useState(false)
  const [toast, setToast] = useState('')

  // 投屏：白板 -> 学生
  const [castScope, setCastScope] = useState('all')
  const [perms, setPerms] = useState({ annotate: false, save: false, page: false })
  const [autoRestore, setAutoRestore] = useState(true)
  const [casting, setCasting] = useState(false)

  // 投屏：学生 -> 白板
  const [requestMode, setRequestMode] = useState('pick') // pick(点名) | apply(申请)
  const [containerOnly, setContainerOnly] = useState(true)
  const [queue, setQueue] = useState(() =>
    students.filter((s) => s.online).slice(2, 6).map((s, i) => ({ id: s.id, name: s.name, time: `09:${20 + i}` })),
  )
  const [activeCaster, setActiveCaster] = useState(null)

  // 投票
  const [vote, setVote] = useState(null)

  function flash(msg) {
    setToast(msg)
    window.clearTimeout(flash._t)
    flash._t = window.setTimeout(() => setToast(''), 1800)
  }
  function toggleLock() {
    const next = !locked
    setLocked(next)
    emit('class:lock', { locked: next })
    flash(next ? '已锁定全班屏幕' : '已解锁全班屏幕')
  }
  function startCast() {
    setCasting(true)
    emit('cast:board-to-students', { scope: castScope, perms, autoRestore })
    flash(`已投屏到${castScope === 'all' ? '全班' : castScope === 'group' ? '分组' : '指定学生'}`)
  }
  function stopCast() { setCasting(false); emit('cast:board-stop', {}); flash('已停止投屏') }
  function approve(id) {
    const stu = queue.find((q) => q.id === id)
    setActiveCaster(id)
    setQueue((q) => q.filter((x) => x.id !== id))
    emit('cast:student-to-board', { studentId: id })
    flash(`${stu?.name} 正在投屏到白板`)
  }
  function reject(id) { setQueue((q) => q.filter((x) => x.id !== id)) }
  function interrupt() { setActiveCaster(null); emit('cast:interrupt', {}); flash('已中断学生投屏，切回白板') }
  function pickRandom() {
    const pool = students.filter((s) => s.online)
    const s = pool[Math.floor(Math.random() * pool.length)]
    if (s) { setActiveCaster(s.id); emit('cast:student-to-board', { studentId: s.id, picked: true }); flash(`点名 ${s.name} 上台投屏`) }
  }
  function remindOffline() {
    emit('class:remind', { ids: offline.map((s) => s.id) })
    flash(`已提醒 ${offline.length} 名未连接学生`)
  }
  function startVote(kind) {
    const options = kind === 'tf'
      ? [{ key: 'T', label: '正确', count: 0 }, { key: 'F', label: '错误', count: 0 }]
      : ['A', 'B', 'C', 'D'].map((k) => ({ key: k, label: k, count: 0 }))
    setVote({ active: true, question: '本题的答案是？', options, total: 0 })
    emit('vote:start', { kind })
    flash('已发起投票')
  }
  function simulateVotes() {
    setVote((v) => {
      if (!v) return v
      const options = v.options.map((o) => ({ ...o, count: o.count + Math.floor(Math.random() * 6) }))
      return { ...v, options, total: options.reduce((s, o) => s + o.count, 0) }
    })
  }
  function endVote() { setVote((v) => (v ? { ...v, active: false } : v)); emit('vote:end', {}); flash('投票已结束') }

  const activeCasterName = students.find((s) => s.id === activeCaster)?.name

  return (
    <AppView
      title="课堂控制"
      kicker={`${cls.name} · 在线 ${att.online}/${att.total}`}
      onBack={onBack}
      toolbar={
        <button className={`btn ${locked ? 'btn--danger' : 'btn--accent'}`} type="button" onClick={toggleLock}>
          {locked ? <Lock size={15} /> : <Unlock size={15} />} {locked ? '解锁全班' : '锁屏全班'}
        </button>
      }
    >
      <div className="mac-sidebar">
        <div className="mac-sidebar__label">课堂</div>
        {SECTIONS.map((s) => (
          <button key={s.id} className={`side-item${section === s.id ? ' is-active' : ''}`} type="button" onClick={() => setSection(s.id)}>
            <s.icon /> <span>{s.label}</span>
            {s.id === 'cast' && queue.length > 0 && <span className="side-item__badge">{queue.length}</span>}
            {s.id === 'students' && offline.length > 0 && <span className="side-item__badge">{offline.length}</span>}
          </button>
        ))}
        <div className="spacer" />
        {locked && <div className="cr-locked"><Lock size={14} /> 全班锁屏中</div>}
      </div>

      <div className="mac-content">
        <div className="mac-scroll">
          {section === 'cast' && (
            <div className="col" style={{ gap: 16 }}>
              {/* 白板 -> 学生 */}
              <div className="card card--pad col" style={{ gap: 12 }}>
                <div className="row"><MonitorUp size={18} /><span className="mac-h2">白板投学生</span><span className="spacer" />
                  {casting ? <span className="tag tag--green">投屏中</span> : <span className="tag">未投屏</span>}
                </div>
                <div className="row wrap" style={{ gap: 10 }}>
                  <span className="muted" style={{ fontSize: 13, width: 64 }}>投送范围</span>
                  <div className="seg">
                    {[['all', '全班', Users], ['group', '分组', Layers], ['student', '个人', User]].map(([k, label, Icon]) => (
                      <button key={k} className={castScope === k ? 'is-active' : ''} onClick={() => setCastScope(k)}><Icon size={13} /> {label}</button>
                    ))}
                  </div>
                </div>
                <PermRow label="允许学生标注" hint="标注仅本地，不回传白板" on={perms.annotate} onClick={() => setPerms((p) => ({ ...p, annotate: !p.annotate }))} />
                <PermRow label="允许学生保存 / 截图" hint="默认禁止，授权后存入个人笔记" on={perms.save} onClick={() => setPerms((p) => ({ ...p, save: !p.save }))} />
                <PermRow label="允许学生自行翻页" hint="关闭即强制跟随教师页" on={perms.page} onClick={() => setPerms((p) => ({ ...p, page: !p.page }))} />
                <PermRow label="断线自动恢复" hint="重连后回到教师当前页与权限" on={autoRestore} onClick={() => setAutoRestore((v) => !v)} />
                <div className="row" style={{ gap: 10 }}>
                  {casting
                    ? <button className="btn btn--danger btn--lg" onClick={stopCast}><Square size={15} /> 停止投屏</button>
                    : <button className="btn btn--accent btn--lg" onClick={startCast}><Play size={15} /> 开始投屏</button>}
                  <button className="btn btn--lg" onClick={() => { emit('textbook:sync-page', { from: 'classroom' }); flash('已同步当前页到学生') }}>
                    <RefreshCw size={15} /> 同步学生页面
                  </button>
                </div>
              </div>

              {/* 学生 -> 白板 */}
              <div className="card card--pad col" style={{ gap: 12 }}>
                <div className="row"><MonitorDown size={18} /><span className="mac-h2">学生投白板</span><span className="spacer" />
                  <div className="seg">
                    <button className={requestMode === 'pick' ? 'is-active' : ''} onClick={() => setRequestMode('pick')}>老师点名</button>
                    <button className={requestMode === 'apply' ? 'is-active' : ''} onClick={() => setRequestMode('apply')}>学生申请</button>
                  </div>
                </div>

                {activeCaster ? (
                  <div className="cr-active">
                    <Crown size={16} /> <b>{activeCasterName}</b> 正在投屏到白板
                    <span className="spacer" />
                    <button className="btn btn--danger" onClick={interrupt}>中断</button>
                  </div>
                ) : (
                  <div className="muted" style={{ fontSize: 13 }}>当前无人投屏 · 同一时刻仅允许一名学生在投</div>
                )}

                {requestMode === 'pick' ? (
                  <button className="btn btn--tinted btn--lg" onClick={pickRandom}><Hand size={15} /> 随机点名一名学生上台</button>
                ) : (
                  <>
                    <div className="mac-h3">申请队列（{queue.length}）</div>
                    {queue.length === 0 ? (
                      <div className="muted" style={{ fontSize: 13 }}>暂无申请</div>
                    ) : (
                      <div className="group-list">
                        {queue.map((q, i) => (
                          <div className="group-row" key={q.id}>
                            <span className="cr-queue-no">{i + 1}</span>
                            <span className="group-row__title">{q.name}</span>
                            <span className="group-row__sub">{q.time}</span>
                            <span className="spacer" />
                            <button className="btn btn--icon btn--ghost" onClick={() => reject(q.id)}><X size={15} /></button>
                            <button className="btn btn--accent" onClick={() => approve(q.id)}><Check size={15} /> 通过</button>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
                <PermRow label="仅投课堂容器" hint="隐藏平板桌面、通知与其它应用" on={containerOnly} onClick={() => setContainerOnly((v) => !v)} />
              </div>
            </div>
          )}

          {section === 'vote' && (
            <div className="card card--pad col" style={{ gap: 14, maxWidth: 560 }}>
              <div className="row"><Vote size={18} /><span className="mac-h2">投票互动</span></div>
              {!vote ? (
                <>
                  <div className="muted" style={{ fontSize: 13 }}>快速发起一次课堂投票，学生在平板上作答。</div>
                  <div className="row" style={{ gap: 10 }}>
                    <button className="btn btn--accent btn--lg" onClick={() => startVote('tf')}>对 / 错 投票</button>
                    <button className="btn btn--accent btn--lg" onClick={() => startVote('abcd')}>A / B / C / D 选择</button>
                  </div>
                </>
              ) : (
                <>
                  <div className="row"><b>{vote.question}</b><span className="spacer" />{vote.active ? <span className="tag tag--green">进行中</span> : <span className="tag">已结束</span>}</div>
                  <div className="col" style={{ gap: 10 }}>
                    {vote.options.map((o) => {
                      const pct = vote.total ? Math.round((o.count / vote.total) * 100) : 0
                      return (
                        <div className="vote-row" key={o.key}>
                          <span className="vote-key">{o.label}</span>
                          <span className="vote-bar"><span style={{ width: `${pct}%` }} /></span>
                          <span className="mono vote-pct">{o.count} 票 · {pct}%</span>
                        </div>
                      )
                    })}
                  </div>
                  <div className="row" style={{ gap: 10 }}>
                    {vote.active && <button className="btn" onClick={simulateVotes}>模拟收票</button>}
                    {vote.active
                      ? <button className="btn btn--danger" onClick={endVote}>结束投票</button>
                      : <button className="btn btn--tinted" onClick={() => setVote(null)}>再发起一次</button>}
                  </div>
                </>
              )}
            </div>
          )}

          {section === 'students' && (
            <div className="col" style={{ gap: 14 }}>
              <div className="row">
                <span className="mac-h2">学生状态</span><span className="spacer" />
                <button className="btn btn--accent" onClick={remindOffline} disabled={!offline.length}><Bell size={15} /> 提醒未连接（{offline.length}）</button>
              </div>
              <div className="stu-grid">
                {students.map((s) => (
                  <div className={`stu-chip${s.online ? '' : ' is-off'}`} key={s.id} title={s.name}>
                    <span className={`dot ${s.online ? (s.weakSignal ? 'dot--orange' : 'dot--green') : 'dot--gray'}`} />
                    <span className="stu-chip__name">{s.name}</span>
                    {s.online && <span className="stu-chip__bat">{s.battery}%</span>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === 'receipts' && (
            <div className="col" style={{ gap: 14 }}>
              <span className="mac-h2">消息回执</span>
              {getMessages().map((m) => {
                const read = Math.round(att.online * 0.84)
                return (
                  <div className="card card--pad col" key={m.id} style={{ gap: 8 }}>
                    <div className="row"><b>{m.title}</b><span className="muted" style={{ fontSize: 12 }}>{m.from} · {m.time}</span><span className="spacer" /><span className="tag tag--blue">已读 {read}/{att.total}</span></div>
                    <div className="muted" style={{ fontSize: 13 }}>{m.body}</div>
                    <div className="row wrap" style={{ gap: 6 }}>
                      {students.slice(0, att.total - read + 2).filter((s) => !s.online).slice(0, 6).map((s) => (
                        <span className="tag tag--orange" key={s.id}>未读 · {s.name}</span>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {section === 'rules' && <CastingRules />}
        </div>
      </div>

      <div className={`toast${toast ? ' is-visible' : ''}`}>{toast}</div>
    </AppView>
  )
}

function PermRow({ label, hint, on, onClick }) {
  return (
    <div className="perm-row">
      <div className="col" style={{ gap: 1 }}>
        <span className="group-row__title">{label}</span>
        <span className="group-row__sub">{hint}</span>
      </div>
      <span className="spacer" />
      <Toggle on={on} onClick={onClick} />
    </div>
  )
}

function CastingRules() {
  return (
    <div className="col" style={{ gap: 14, maxWidth: 680 }}>
      <span className="mac-h2">投屏协同规则</span>
      <div className="card card--pad col" style={{ gap: 8 }}>
        <div className="row"><MonitorUp size={16} /><span className="mac-h3">白板投学生</span></div>
        <Rule>范围：支持<b>全班 / 分组 / 个人</b>三种投送（默认全班）。</Rule>
        <Rule>标注：默认<b>只读跟随</b>，学生不可标注；可单独授权，标注仅本地、不回传白板。</Rule>
        <Rule>保存：默认<b>禁止保存 / 截图</b>，授权后才能存入个人笔记。</Rule>
        <Rule>翻页：强制跟随时<b>禁止自行翻页</b>；切到“自由浏览”后允许，教师可一键拉回。</Rule>
        <Rule>断线：学生重连后<b>自动恢复</b>到教师当前页（含范围与权限）。</Rule>
      </div>
      <div className="card card--pad col" style={{ gap: 8 }}>
        <div className="row"><MonitorDown size={16} /><span className="mac-h3">学生投白板</span></div>
        <Rule>发起：支持<b>老师点名</b>与<b>学生申请</b>两种（默认老师点名，课堂更可控）。</Rule>
        <Rule>排队：多人申请进入<b>申请队列</b>按时间排序，逐个通过；同一时刻仅一名学生在投。</Rule>
        <Rule>中断：教师可<b>随时中断</b>并切回自己的白板，被中断学生回到跟随态。</Rule>
        <Rule>安全：仅投送<b>课堂容器</b>，自动隐藏平板桌面、通知与其它应用，杜绝隐私泄露与干扰。</Rule>
      </div>
    </div>
  )
}
function Rule({ children }) {
  return <div className="rule-row"><Check size={15} /> <span>{children}</span></div>
}
