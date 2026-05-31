import { useRef, useState } from 'react'
import {
  Square, Columns2, Columns3, Grid2x2, ArrowLeftRight, Presentation, BookOpen,
  PenSquare, MonitorSmartphone, Camera, Plus, X,
} from 'lucide-react'
import AppView from '../components/AppView.jsx'

const LAYOUTS = [
  { id: '1', label: '单屏', icon: Square, count: 1 },
  { id: '2', label: '两分', icon: Columns2, count: 2 },
  { id: '3', label: '三分', icon: Columns3, count: 3 },
  { id: '4', label: '四分', icon: Grid2x2, count: 4 },
]
const SOURCES = [
  { key: 'courseware', label: '课件', icon: Presentation, color: '#0a84ff' },
  { key: 'textbook', label: '电子课本', icon: BookOpen, color: '#ff9f0a' },
  { key: 'whiteboard', label: '白板', icon: PenSquare, color: '#34c759' },
  { key: 'student', label: '学生投屏', icon: MonitorSmartphone, color: '#bf5af2' },
  { key: 'camera', label: '展台 / 摄像头', icon: Camera, color: '#ff375f' },
]
const sourceOf = (k) => SOURCES.find((s) => s.key === k)

export default function Split({ onBack }) {
  const [layout, setLayout] = useState('2')
  const [panes, setPanes] = useState(['courseware', 'whiteboard', null, null])
  const [ratio, setRatio] = useState(50)
  const [pickerFor, setPickerFor] = useState(null)
  const stageRef = useRef(null)
  const def = LAYOUTS.find((l) => l.id === layout)

  function assign(i, key) { setPanes((p) => p.map((x, idx) => (idx === i ? key : x))); setPickerFor(null) }
  function swap() { setPanes((p) => [p[1], p[0], p[2], p[3]]) }

  function startDrag(e) {
    e.preventDefault()
    const stage = stageRef.current
    const moveTo = (clientX) => {
      const r = stage.getBoundingClientRect()
      setRatio(Math.min(78, Math.max(22, Math.round(((clientX - r.left) / r.width) * 100))))
    }
    const onMove = (ev) => moveTo(ev.clientX)
    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp, { once: true })
  }

  return (
    <AppView
      title="分屏"
      kicker="触摸友好 · 同屏对比"
      onBack={onBack}
      toolbar={
        <div className="row" style={{ gap: 8 }}>
          {layout === '2' && <button className="btn" onClick={swap}><ArrowLeftRight size={15} /> 交换</button>}
        </div>
      }
    >
      <div className="mac-content">
        <div className="mac-toolbar split-toolbar">
          <span className="muted" style={{ fontSize: 13 }}>布局</span>
          <div className="split-layouts">
            {LAYOUTS.map((l) => (
              <button key={l.id} className={`split-layout-btn${layout === l.id ? ' is-active' : ''}`} onClick={() => setLayout(l.id)}>
                <l.icon size={22} />
                <span>{l.label}</span>
              </button>
            ))}
          </div>
          <span className="spacer" />
          <span className="muted" style={{ fontSize: 12 }}>点按任意分屏可更换内容 · 拖动中缝调整比例</span>
        </div>

        <div className="split-stage" ref={stageRef}>
          {layout === '2' ? (
            <div className="split-flex">
              <Pane source={panes[0]} onPick={() => setPickerFor(0)} style={{ flexBasis: `${ratio}%` }} />
              <div className="split-divider" onPointerDown={startDrag}><span /></div>
              <Pane source={panes[1]} onPick={() => setPickerFor(1)} style={{ flex: 1 }} />
            </div>
          ) : (
            <div className={`split-grid split-grid--${layout}`}>
              {Array.from({ length: def.count }).map((_, i) => (
                <Pane key={i} source={panes[i]} onPick={() => setPickerFor(i)} />
              ))}
            </div>
          )}
        </div>
      </div>

      {pickerFor != null && (
        <div className="sheet-backdrop" onClick={() => setPickerFor(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="row"><span className="mac-h2">选择内容</span><span className="spacer" /><button className="btn btn--icon btn--ghost" onClick={() => setPickerFor(null)}><X size={16} /></button></div>
            <div className="split-source-grid">
              {SOURCES.map((s) => (
                <button key={s.key} className="split-source" onClick={() => assign(pickerFor, s.key)}>
                  <span className="split-source__icon" style={{ background: `${s.color}22`, color: s.color }}><s.icon size={24} /></span>
                  <span>{s.label}</span>
                </button>
              ))}
              <button className="split-source" onClick={() => assign(pickerFor, null)}>
                <span className="split-source__icon"><X size={22} /></span>
                <span>留空</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </AppView>
  )
}

function Pane({ source, onPick, style }) {
  const s = sourceOf(source)
  return (
    <div className="split-pane" style={style}>
      {s ? (
        <>
          <div className="split-pane__bar">
            <span className="split-pane__tag" style={{ color: s.color }}><s.icon size={14} /> {s.label}</span>
            <button className="btn btn--icon btn--ghost split-pane__change" onClick={onPick} title="更换"><ArrowLeftRight size={14} /></button>
          </div>
          <PanePreview source={source} color={s.color} />
        </>
      ) : (
        <button className="split-empty" onClick={onPick}>
          <Plus size={28} />
          <span>选择内容</span>
        </button>
      )}
    </div>
  )
}

function PanePreview({ source, color }) {
  if (source === 'courseware') {
    return (
      <div className="pp pp--slide">
        <span className="pp-kicker" style={{ background: `${color}22`, color }}>新知探究</span>
        <div className="pp-title">一个数除以小数</div>
        <div className="pp-line mono">7.65 ÷ 0.85 = 765 ÷ 85 = 9</div>
      </div>
    )
  }
  if (source === 'textbook') {
    return (
      <div className="pp pp--book">
        <div className="pp-book-head">3 小数除法 · 28</div>
        <div className="pp-title">一个数除以小数</div>
        <div className="pp-line">把除数转化成整数再计算。</div>
      </div>
    )
  }
  if (source === 'whiteboard') {
    return (
      <div className="pp pp--board">
        <svg viewBox="0 0 240 140" preserveAspectRatio="none">
          <path d="M30 110 L70 60 L110 95 L150 40 L190 80" fill="none" stroke="#34c759" strokeWidth="4" strokeLinecap="round" />
          <text x="30" y="40" fontSize="18" fill="#1d1d1f">板书演算</text>
        </svg>
      </div>
    )
  }
  if (source === 'student') {
    return (
      <div className="pp pp--student">
        <MonitorSmartphone size={30} />
        <span>李梓萱 · 投屏中</span>
      </div>
    )
  }
  return (
    <div className="pp pp--camera">
      <Camera size={30} />
      <span>展台实物画面</span>
    </div>
  )
}
