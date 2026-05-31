import { useRef, useState } from 'react'
import {
  Eraser, Maximize, Trash2, Crop, Monitor, Mic, Settings, Dices,
  LayoutGrid, Maximize2, RotateCcw, Calculator, BookA, Languages, FlaskConical,
  Grid2x2, Square, Lasso, Wrench, Pipette, Palette, Plus,
} from 'lucide-react'
import BallIcon from './icons.jsx'
import {
  STAGE, RINGS, RING1_ANGLES, polarToPoint, describeArc, radialLine, distributeAngles,
} from './geometry.js'
import {
  RING1, PEN_TYPES, PEN_COLORS, ERASER_OPTS, SCREENSHOT_OPTS, MORE_OPTS,
  SETTINGS_OPTS, SUBJECTS, SELECT_MODES,
} from './ballConfig.jsx'

const SUB_ICONS = {
  stroke: Eraser, pixel: Eraser, size: Maximize, clear: Trash2,
  region: Crop, full: Monitor,
  voice: Mic, settings: Settings, rollcall: Dices,
  layout: LayoutGrid, resize: Maximize2, reset: RotateCcw,
  数学: Calculator, 语文: BookA, 英语: Languages, 科学: FlaskConical,
  others: Grid2x2, rect: Square, free: Lasso,
  custom: Plus, eyedropper: Pipette, palette: Palette,
}

function ringItems(fn, sub, subjectCurrent) {
  if (fn === 'pen') return { r2: PEN_TYPES, r3: PEN_COLORS }
  if (fn === 'eraser') return { r2: ERASER_OPTS }
  if (fn === 'screenshot') return { r2: SCREENSHOT_OPTS }
  if (fn === 'more') return { r2: MORE_OPTS, r3: sub === 'settings' ? SETTINGS_OPTS : null }
  if (fn === 'subject') {
    return {
      r2: [{ id: subjectCurrent, label: `${subjectCurrent}工具`, icon: Wrench }, { id: 'others', label: '其它学科' }],
      r3: sub === 'others' ? SUBJECTS : null,
    }
  }
  if (fn === 'select') return { r2: SELECT_MODES }
  return {}
}

export default function FloatingBall({ layout, onLayoutChange, angles, sel, layoutMode, onCommand, onLayoutMode }) {
  const A = angles || RING1_ANGLES
  const [open, setOpen] = useState(true)
  const [fn, setFn] = useState(null) // 当前展开二环的一环功能
  const [sub, setSub] = useState(null) // 触发三环的二环项（settings/others）
  const [swapSel, setSwapSel] = useState(null) // 布局模式待交换项
  const [sizePop, setSizePop] = useState(false)
  const [colorPop, setColorPop] = useState(false)
  const shellRef = useRef(null)
  const move = useRef(null)
  const subjectCurrent = sel.subject || '数学'

  const { r2 = null, r3 = null } = open && fn ? ringItems(fn, sub, subjectCurrent) : {}

  // ---- Ai 核心：拖动移动 / 点击开合 ----
  function startDrag(e) {
    if (e.button > 0) return
    e.preventDefault()
    e.currentTarget.setPointerCapture?.(e.pointerId)
    move.current = { x: e.clientX, y: e.clientY, ox: layout.x, oy: layout.y, moved: false }
    const onMove = (ev) => {
      const m = move.current
      if (!m) return
      const dx = ev.clientX - m.x
      const dy = ev.clientY - m.y
      if (Math.abs(dx) + Math.abs(dy) > 4) m.moved = true
      onLayoutChange({ ...layout, x: m.ox + dx, y: m.oy + dy })
    }
    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      if (!move.current?.moved) toggleOpen()
      move.current = null
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp, { once: true })
  }
  function toggleOpen() {
    setOpen((v) => {
      const next = !v
      if (!next) { setFn(null); setSub(null) }
      return next
    })
  }

  // ---- 一环点击 ----
  function clickRing1(item) {
    if (layoutMode === 'layout') {
      if (!swapSel) { setSwapSel(item.id); return }
      if (swapSel !== item.id) onCommand('swapAngles', { a: swapSel, b: item.id })
      setSwapSel(null)
      return
    }
    if (item.id === 'undo') { onCommand('undo'); return }
    if (fn === item.id) { setFn(null); setSub(null); return } // 再次点击收起
    setFn(item.id)
    setSub(null)
    setSizePop(false)
    setColorPop(false)
    if (item.id === 'pen') onCommand('tool', { tool: 'pen' })
    else if (item.id === 'eraser') onCommand('tool', { tool: 'eraser' })
    else if (item.id === 'select') onCommand('tool', { tool: 'none' })
  }

  // ---- 二环点击 ----
  function clickRing2(item) {
    if (fn === 'pen') { onCommand('penType', { id: item.id, width: item.width, alpha: item.alpha }); return }
    if (fn === 'eraser') {
      if (item.id === 'size') { setSizePop((v) => !v); return }
      if (item.id === 'clear') { onCommand('eraser', { action: 'clear' }); return }
      onCommand('eraser', { mode: item.id })
      return
    }
    if (fn === 'screenshot') { onCommand('screenshot', { mode: item.id }); close(); return }
    if (fn === 'select') { onCommand('selectMode', { mode: item.id }); close(); return }
    if (fn === 'more') {
      if (item.id === 'settings') { setSub(sub === 'settings' ? null : 'settings'); return }
      if (item.id === 'voice') { onCommand('voice'); close(); return }
      if (item.id === 'rollcall') { onCommand('rollcall'); close(); return }
    }
    if (fn === 'subject') {
      if (item.id === 'others') { setSub(sub === 'others' ? null : 'others'); return }
      onCommand('subject', { subject: item.id }); close(); return
    }
  }

  // ---- 三环点击 ----
  function clickRing3(item) {
    if (fn === 'pen') {
      if (item.kind === 'color') onCommand('color', { id: item.id, color: item.color })
      else if (item.kind === 'custom') setColorPop((v) => !v)
      else onCommand('colorTool', { id: item.id })
      return
    }
    if (fn === 'more' && sub === 'settings') {
      if (item.id === 'reset') { onCommand('settings', { action: 'reset' }); close(); return }
      onLayoutMode(layoutMode === item.id ? 'none' : item.id)
      return
    }
    if (fn === 'subject') { onCommand('subject', { subject: item.id }); close(); return }
  }

  function close() { setFn(null); setSub(null); setSizePop(false); setColorPop(false) }

  function renderRing(items, ring, level) {
    if (!items) return null
    const angles = distributeAngles(ring, items.length)
    return items.map((item, i) => {
      const pt = polarToPoint(angles[i], ring.radius)
      const selected = isSelected(level, item)
      return (
        <button
          key={item.id}
          className={`wbf-item is-sub${selected ? ' wbf-active-ring' : ''}`}
          style={{ '--item-x': pt.x.toFixed(1), '--item-y': pt.y.toFixed(1) }}
          title={item.label}
          onClick={() => (level === 2 ? clickRing2(item) : clickRing3(item))}
        >
          <span className="wbf-item-inner">
            <span className="wbf-sub-icon">{renderSubGlyph(item)}</span>
            <span className="wbf-sub-cap">{item.label || ''}</span>
          </span>
        </button>
      )
    })
  }

  function renderSubGlyph(item) {
    if (item.kind === 'color') return <span className="wbf-swatch" style={{ '--swatch': item.color }} />
    if (item.icon && typeof item.icon === 'string') return <BallIcon name={item.icon} className="wbf-sub-svg" />
    const Icon = item.icon || SUB_ICONS[item.id]
    if (Icon) return <Icon className="wbf-sub-lucide" strokeWidth={2.2} />
    return <span className="wbf-sub-text">{(item.label || '').slice(0, 2)}</span>
  }

  function isSelected(level, item) {
    if (level === 2) {
      if (fn === 'pen') return sel.penType === item.id
      if (fn === 'eraser') return sel.eraserMode === item.id
      if (fn === 'subject') return sub === item.id || (item.id === subjectCurrent && !sub)
      if (fn === 'more') return sub === item.id
      return false
    }
    if (fn === 'pen') return sel.colorId === item.id
    if (fn === 'more' && sub === 'settings') return layoutMode === item.id
    return false
  }

  const shellStyle = {
    '--wbf-x': `${layout.x}px`,
    '--wbf-y': `${layout.y}px`,
    '--wbf-scale': layout.scale,
  }

  return (
    <div
      ref={shellRef}
      className={`wbf-shell${open ? ' is-open' : ''}${layoutMode === 'resize' ? ' is-resize-mode' : ''}${layoutMode === 'layout' ? ' is-layout-mode' : ''}`}
      style={shellStyle}
    >
      <div className="wbf-stage">
        <Surfaces hasR2={!!r2} hasR3={!!r3} />

        <div className="wbf-items">
          {/* 一环 */}
          {RING1.map((item) => {
            const a = A[item.id]
            const pt = polarToPoint(a, RINGS.r1.radius)
            return (
              <button
                key={item.id}
                className={`wbf-item is-main${fn === item.id ? ' is-selected wbf-active-ring' : ''}${swapSel === item.id ? ' is-swap' : ''}${sel.tool && toolOf(item.id) === sel.tool && sel.tool !== 'none' ? ' is-tool-on' : ''}`}
                style={{ '--item-x': pt.x.toFixed(1), '--item-y': pt.y.toFixed(1) }}
                title={item.label}
                onClick={() => clickRing1(item)}
              >
                <span className="wbf-item-inner">
                  <BallIcon name={item.icon} />
                  <span className="wbf-label">{item.label}</span>
                </span>
              </button>
            )
          })}
          {/* 二环 / 三环 */}
          {renderRing(r2, RINGS.r2, 2)}
          {renderRing(r3, RINGS.r3, 3)}
        </div>

        <button className="wbf-ai-core" type="button" aria-label="AI 悬浮球" onPointerDown={startDrag}>
          <span className="wbf-ai-text">Ai</span>
        </button>

        {sizePop && <EraserSizePop value={sel.eraserSize} onChange={(v) => onCommand('eraser', { size: v })} />}
        {colorPop && <ColorPop onPick={(c) => { onCommand('color', { id: 'custom', color: c }); setColorPop(false) }} />}
      </div>
    </div>
  )
}

function toolOf(id) {
  if (id === 'pen') return 'pen'
  if (id === 'eraser') return 'eraser'
  return null
}

function Surfaces({ hasR2, hasR3 }) {
  const mainLines = [-90, -38, 14, 66, 118, 170, 222].map((a) => {
    const l = radialLine(a, 0, STAGE.mainRadius)
    return <line key={a} className="wbf-divider" x1={STAGE.cx} y1={STAGE.cy} x2={l.x2.toFixed(1)} y2={l.y2.toFixed(1)} />
  })
  return (
    <svg className="wbf-surfaces" viewBox={`0 0 ${STAGE.width} ${STAGE.height}`} aria-hidden="true">
      <defs>
        <radialGradient id="wbfPaper" cx="34%" cy="25%" r="78%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.64" stopColor="#fbfbfa" />
          <stop offset="1" stopColor="#e7ebe6" />
        </radialGradient>
        <linearGradient id="wbfArcPaper" x1="160" x2="720" y1="90" y2="750" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.72" stopColor="#fbfbfa" />
          <stop offset="1" stopColor="#e8ede8" />
        </linearGradient>
        <filter id="wbfSoftShadow" x="-22%" y="-22%" width="144%" height="144%">
          <feDropShadow dx="0" dy="9" stdDeviation="11" floodColor="#0a1416" floodOpacity="0.22" />
        </filter>
      </defs>
      <g className="wbf-panel-surface">
        {hasR3 && <path className="wbf-arc wbf-tool-arc" d={describeArc(RINGS.r3.radius, RINGS.r3.min, RINGS.r3.max)} style={{ strokeWidth: RINGS.r3.stroke }} />}
        {hasR2 && <path className="wbf-arc wbf-color-arc" d={describeArc(RINGS.r2.radius, RINGS.r2.min, RINGS.r2.max)} style={{ strokeWidth: RINGS.r2.stroke }} />}
        <circle className="wbf-paper" cx={STAGE.cx} cy={STAGE.cy} r={STAGE.mainRadius} />
        <circle className="wbf-main-sheen" cx={STAGE.cx} cy={STAGE.cy} r={STAGE.mainRadius - 2} />
        {mainLines}
      </g>
    </svg>
  )
}

function EraserSizePop({ value = 18, onChange }) {
  return (
    <div className="wbf-pop wbf-size-pop">
      <span>板擦大小</span>
      <input type="range" min="6" max="60" value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <span className="wbf-size-preview" style={{ width: value, height: value }} />
    </div>
  )
}

function ColorPop({ onPick }) {
  const swatches = ['#ff9f0a', '#34c759', '#bf5af2', '#ff375f', '#5ac8fa', '#ffd60a', '#8e8e93', '#000000']
  return (
    <div className="wbf-pop wbf-color-pop">
      <div className="wbf-color-grid">
        {swatches.map((c) => (
          <button key={c} className="wbf-color-cell" style={{ background: c }} onClick={() => onPick(c)} aria-label={c} />
        ))}
      </div>
      <input type="color" onChange={(e) => onPick(e.target.value)} />
    </div>
  )
}
