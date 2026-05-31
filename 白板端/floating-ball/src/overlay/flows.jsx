import { useEffect, useRef, useState } from 'react'
import {
  Save, Send, Trash2, Check, RotateCcw, X, Sparkles, Wand2, Move,
} from 'lucide-react'
import { AI_MENU, SUBJECT_TOOLS } from './ballConfig.jsx'

const now = () => new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })

/* ============ ③ 截屏：iPhone 式缩图 + 三向拖拽（右存/下发/左删）============ */
export function ScreenshotFlow({ mode, source, onClose }) {
  const [pos, setPos] = useState({ x: 0, y: 0 }) // 相对中心偏移
  const [target, setTarget] = useState(null) // 'save'|'send'|'delete'|null（吸附高亮）
  const [phase, setPhase] = useState('capture') // capture -> idle -> leaving
  const [result, setResult] = useState(null)
  const drag = useRef(null)
  const TH = 150

  useEffect(() => {
    const t = setTimeout(() => setPhase('idle'), 420)
    return () => clearTimeout(t)
  }, [])

  function zoneOf(p) {
    if (p.x > TH && p.x > Math.abs(p.y)) return 'save'
    if (p.x < -TH && -p.x > Math.abs(p.y)) return 'delete'
    if (p.y > TH && p.y > Math.abs(p.x)) return 'send'
    return null
  }
  function down(e) {
    if (phase !== 'idle') return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY, lastX: e.clientX, lastY: e.clientY, vx: 0, vy: 0 }
  }
  function move(e) {
    if (!drag.current) return
    const d = drag.current
    d.vx = e.clientX - d.lastX
    d.vy = e.clientY - d.lastY
    d.lastX = e.clientX
    d.lastY = e.clientY
    const p = { x: e.clientX - d.x, y: e.clientY - d.y }
    setPos(p)
    setTarget(zoneOf({ x: p.x + d.vx * 6, y: p.y + d.vy * 6 })) // 惯性预测吸附
  }
  function up() {
    const d = drag.current
    drag.current = null
    const predicted = { x: pos.x + (d?.vx || 0) * 8, y: pos.y + (d?.vy || 0) * 8 }
    const zone = zoneOf(predicted)
    if (zone) fly(zone)
    else { setPos({ x: 0, y: 0 }); setTarget(null) } // 未拖到目标 → 回弹
  }
  function fly(zone) {
    setPhase('leaving')
    const dest = zone === 'save' ? { x: 900, y: 0 } : zone === 'delete' ? { x: -900, y: 0 } : { x: 0, y: 700 }
    setPos(dest)
    setTimeout(() => {
      if (zone === 'send') setResult({ sent: 42, failed: 3 })
      else { onClose(zone) }
    }, 360)
  }

  return (
    <div className="ss-flow">
      <Zone side="left" active={target === 'delete'} icon={<Trash2 />} label="删除" />
      <Zone side="right" active={target === 'save'} icon={<Save />} label="保存到本地" />
      <Zone side="bottom" active={target === 'send'} icon={<Send />} label="发送给学生" />

      {!result ? (
        <div
          className={`ss-card ss-card--${phase}${target ? ' is-targeting' : ''}`}
          style={{ transform: `translate(calc(-50% + ${pos.x}px), calc(-50% + ${pos.y}px)) rotate(${pos.x * 0.02}deg)` }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
        >
          <div className="ss-card__shot">
            <div className="ss-shot-bar"><span /><span /><span /></div>
            <div className="ss-shot-body">{mode === 'full' ? '全屏截图' : '选区截图'}</div>
          </div>
          <div className="ss-card__meta">
            <span className="tag tag--blue">来源 · {source}</span>
            <span className="muted">{now()}</span>
          </div>
          {phase === 'idle' && <div className="ss-hint">{target ? hintText(target) : '向右保存 · 向下发送 · 向左删除'}</div>}
        </div>
      ) : (
        <div className="ss-result">
          <span className="ss-result__icon"><Send /></span>
          <div className="mac-h2" style={{ color: '#fff' }}>已发送给学生</div>
          <div className="ss-result__nums">已送达 <b>{result.sent}</b> 人 · 失败 <b className="ss-fail">{result.failed}</b> 人</div>
          <div className="row" style={{ gap: 10 }}>
            <button className="btn" onClick={() => onClose('send')}>完成</button>
            <button className="btn btn--accent" onClick={() => setResult({ ...result, failed: 0 })}><RotateCcw size={15} /> 重试失败项</button>
          </div>
        </div>
      )}
      <button className="ss-close" onClick={() => onClose(null)}><X size={18} /></button>
    </div>
  )
}
const hintText = (t) => (t === 'save' ? '松手保存到本地' : t === 'send' ? '松手发送给学生' : '松手删除')
function Zone({ side, active, icon, label }) {
  return (
    <div className={`ss-zone ss-zone--${side}${active ? ' is-active' : ''}`}>
      <span className="ss-zone__icon">{icon}</span>
      <span className="ss-zone__label">{label}</span>
    </div>
  )
}

/* ============ ⑦ 选择：矩形/自由 + 智能选择 + AI 菜单 ============ */
export function SelectionFlow({ mode, subject = '数学', onClose }) {
  const [box, setBox] = useState(null) // {x,y,w,h}
  const [smart, setSmart] = useState(true) // 智能选择是否生效（可撤销=强制手动）
  const [tab, setTab] = useState('通用')
  const [toast, setToast] = useState('')
  const draft = useRef(null)
  const manual = useRef(null) // 记录手动框，用于撤销智能选择

  function flash(msg) { setToast(msg); clearTimeout(flash._t); flash._t = setTimeout(() => setToast(''), 1500) }

  function bgDown(e) {
    if (box) return
    draft.current = { x: e.clientX, y: e.clientY }
    setBox({ x: e.clientX, y: e.clientY, w: 0, h: 0 })
  }
  function bgMove(e) {
    if (!draft.current) return
    const s = draft.current
    setBox({ x: Math.min(s.x, e.clientX), y: Math.min(s.y, e.clientY), w: Math.abs(e.clientX - s.x), h: Math.abs(e.clientY - s.y) })
  }
  function bgUp() {
    if (!draft.current) return
    draft.current = null
    setBox((b) => {
      if (!b || b.w < 20 || b.h < 20) return null
      manual.current = b
      // 智能选择：把框向四周扩展，自动包住邻近内容
      const pad = 26
      return { x: b.x - pad, y: b.y - pad, w: b.w + pad * 2, h: b.h + pad * 2 }
    })
  }
  function toggleSmart() {
    setSmart((v) => {
      const next = !v
      if (!next && manual.current) setBox(manual.current) // 撤销 → 回到手动框
      else if (next && manual.current) setBox({ x: manual.current.x - 26, y: manual.current.y - 26, w: manual.current.w + 52, h: manual.current.h + 52 })
      return next
    })
  }

  function startBoxDrag(e, kind) {
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    const start = { x: e.clientX, y: e.clientY, box: { ...box } }
    const onMove = (ev) => {
      const dx = ev.clientX - start.x
      const dy = ev.clientY - start.y
      if (kind === 'move') setBox({ ...start.box, x: start.box.x + dx, y: start.box.y + dy })
      else setBox({ ...start.box, w: Math.max(40, start.box.w + dx), h: Math.max(40, start.box.h + dy) })
    }
    const onUp = () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp) }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp, { once: true })
  }

  const menuItems = AI_MENU[tab] || []
  const menuStyle = box ? menuPosition(box) : {}

  return (
    <div className="sel-flow">
      <svg className="sel-bg" onPointerDown={bgDown} onPointerMove={bgMove} onPointerUp={bgUp}>
        {!box && <text x="50%" y="48%" className="sel-tip">{mode === 'free' ? '自由圈选有效内容' : '拖拽框选有效内容'} · 含智能选择</text>}
      </svg>

      {box && (
        <>
          <div className="sel-box" style={{ left: box.x, top: box.y, width: box.w, height: box.h }} onPointerDown={(e) => startBoxDrag(e, 'move')}>
            <span className="sel-move"><Move size={16} /></span>
            <span className="sel-handle" onPointerDown={(e) => startBoxDrag(e, 'resize')} />
            {smart && <span className="sel-smart-badge"><Wand2 size={12} /> 智能选择</span>}
          </div>

          <div className="sel-menu" style={menuStyle}>
            <div className="sel-menu__tabs">
              {['通用', '数学', '语文', '英语'].map((t) => (
                <button key={t} className={tab === t ? 'is-active' : ''} onClick={() => setTab(t)}>{t}</button>
              ))}
              <span className="spacer" />
              <button className={`sel-smart-toggle${smart ? ' is-on' : ''}`} onClick={toggleSmart} title="撤销/恢复智能选择">
                <RotateCcw size={13} /> {smart ? '撤销智能' : '恢复智能'}
              </button>
            </div>
            <div className="sel-menu__items">
              {menuItems.map((m) => (
                <button key={m} className="sel-action" onClick={() => flash(`已执行：${m}`)}>
                  <Sparkles size={13} /> {m}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      <button className="ss-close" onClick={onClose}><X size={18} /></button>
      <div className={`toast${toast ? ' is-visible' : ''}`}>{toast}</div>
    </div>
  )
}
function menuPosition(box) {
  const belowRoom = window.innerHeight - (box.y + box.h)
  if (belowRoom > 220) return { left: box.x, top: box.y + box.h + 12 }
  if (box.y > 240) return { left: box.x, top: box.y - 12, transform: 'translateY(-100%)' }
  return { left: box.x + box.w + 12, top: box.y }
}

/* ============ ⑤ 学科工具方形小窗 ============ */
export function SubjectWindow({ subject, onClose }) {
  const tools = SUBJECT_TOOLS[subject] || []
  const [pos, setPos] = useState({ x: window.innerWidth / 2 - 170, y: window.innerHeight / 2 - 170 })
  const [picked, setPicked] = useState(null)
  const drag = useRef(null)
  function down(e) {
    drag.current = { x: e.clientX, y: e.clientY, ox: pos.x, oy: pos.y }
    e.currentTarget.setPointerCapture(e.pointerId)
    const onMove = (ev) => setPos({ x: drag.current.ox + ev.clientX - drag.current.x, y: drag.current.oy + ev.clientY - drag.current.y })
    const onUp = () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp) }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp, { once: true })
  }
  return (
    <div className="subj-win" style={{ left: pos.x, top: pos.y }}>
      <div className="subj-win__bar" onPointerDown={down}>
        <span className="subj-win__title">{subject} · 学科工具</span>
        <button className="btn btn--icon btn--ghost" onClick={onClose}><X size={15} /></button>
      </div>
      <div className="subj-win__grid">
        {tools.map((t) => (
          <button key={t} className={`subj-tool${picked === t ? ' is-on' : ''}`} onClick={() => setPicked(t)}>
            <span className="subj-tool__dot"><Wand2 size={15} /></span>
            <span>{t}</span>
          </button>
        ))}
      </div>
      {picked && <div className="subj-win__hint"><Check size={14} /> 已选择「{picked}」，在屏幕上点击放置</div>}
    </div>
  )
}
