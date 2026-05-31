import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import FloatingBall from './FloatingBall.jsx'
import InkLayer from './InkLayer.jsx'
import { ScreenshotFlow, SelectionFlow, SubjectWindow } from './flows.jsx'
import { RING1_ANGLES } from './geometry.js'
import { PEN_TYPES } from './ballConfig.jsx'
import { getActiveClass, getStudents } from '../app/data/session.js'

const LAYOUT_KEY = 'bubu-whiteboard-floating-ball-desktop'
const bridge = typeof window !== 'undefined' ? window.whiteboard : undefined

// 空闲态下仍可点击的元素（其余区域鼠标穿透到桌面/其它窗口）
const INTERACTIVE = '.floating-strip-host, .wbf-shell, .wbf-pop, .subj-win, .ov-modebar, .toast, [data-interactive]'

function defaultLayout() {
  const scale = 0.66
  return {
    x: Math.round((window.innerWidth || 1280) * 0.5 - 265 * scale),
    y: Math.round((window.innerHeight || 720) * 0.5 - 545 * scale),
    scale,
  }
}
function readLayout() {
  try {
    const raw = localStorage.getItem(LAYOUT_KEY)
    if (raw) return { ...defaultLayout(), ...JSON.parse(raw) }
  } catch { /* noop */ }
  return defaultLayout()
}

export default function OverlayApp() {
  const [sel, setSel] = useState({
    tool: 'none', penType: 'fountain', colorId: 'black', color: '#1d1d1f',
    eraserMode: 'stroke', eraserSize: 18, subject: '数学',
  })
  const [strokes, setStrokes] = useState([])
  const [layout, setLayout] = useState(readLayout)
  const [angles, setAngles] = useState({ ...RING1_ANGLES })
  const [layoutMode, setLayoutMode] = useState('none') // none | layout | resize
  const [flow, setFlow] = useState(null) // {type:'screenshot'|'select'|'subject', ...}
  const [toast, setToast] = useState('')

  const penType = useMemo(() => PEN_TYPES.find((p) => p.id === sel.penType) || PEN_TYPES[0], [sel.penType])
  const brush = { color: sel.color, width: penType.width, alpha: penType.alpha ?? 1 }
  const eraser = { mode: sel.eraserMode, size: sel.eraserSize }

  function flash(msg) { setToast(msg); window.clearTimeout(flash._t); flash._t = window.setTimeout(() => setToast(''), 1700) }

  // 持久化布局
  useEffect(() => { try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout)) } catch { /* noop */ } }, [layout])

  // 鼠标穿透：捕获态（笔/擦/选择/截图/布局模式）全程可交互；空闲态按命中元素判断
  const captureActive = sel.tool === 'pen' || sel.tool === 'eraser' || layoutMode !== 'none' ||
    (flow && (flow.type === 'select' || flow.type === 'screenshot'))
  useEffect(() => {
    if (!bridge) return undefined
    if (captureActive) { bridge.setMousePassthrough(false); return undefined }
    const onMove = (e) => {
      const hit = e.target?.closest?.(INTERACTIVE)
      bridge.setMousePassthrough(!hit)
    }
    window.addEventListener('pointermove', onMove, true)
    window.addEventListener('mousemove', onMove, true)
    bridge.setMousePassthrough(true)
    return () => {
      window.removeEventListener('pointermove', onMove, true)
      window.removeEventListener('mousemove', onMove, true)
    }
  }, [captureActive, flow])

  const onCommand = useCallback((type, payload = {}) => {
    switch (type) {
      case 'tool':
        setSel((s) => ({ ...s, tool: payload.tool }))
        break
      case 'penType':
        setSel((s) => ({ ...s, tool: 'pen', penType: payload.id }))
        break
      case 'color':
        setSel((s) => ({ ...s, tool: 'pen', colorId: payload.id, color: payload.color }))
        break
      case 'colorTool':
        flash(payload.id === 'eyedropper' ? '取色器：在屏幕上点击取色（示意）' : '调色盘（示意）')
        break
      case 'eraser':
        if (payload.action === 'clear') { setStrokes([]); flash('已清屏') }
        else if (payload.size != null) setSel((s) => ({ ...s, eraserSize: payload.size }))
        else setSel((s) => ({ ...s, tool: 'eraser', eraserMode: payload.mode }))
        break
      case 'undo':
        setStrokes((st) => st.slice(0, -1))
        flash('已撤销')
        break
      case 'screenshot':
        setSel((s) => ({ ...s, tool: 'none' }))
        setFlow({ type: 'screenshot', mode: payload.mode, source: payload.mode === 'full' ? '白板 / 屏幕' : '选区' })
        break
      case 'selectMode':
        setFlow({ type: 'select', mode: payload.mode })
        break
      case 'subject':
        setSel((s) => ({ ...s, subject: payload.subject }))
        setFlow({ type: 'subject', subject: payload.subject })
        break
      case 'voice':
        flash('语音助手已唤醒（示意）')
        break
      case 'rollcall': {
        const list = getStudents(getActiveClass().id).filter((s) => s.online)
        const pick = list[Math.floor(Math.random() * list.length)]
        flash(pick ? `随机点名：${pick.name}` : '暂无在线学生')
        break
      }
      case 'settings':
        if (payload.action === 'reset') { setLayout(defaultLayout()); setAngles({ ...RING1_ANGLES }); setLayoutMode('none'); flash('已重置悬浮球') }
        break
      case 'swapAngles':
        setAngles((a) => ({ ...a, [payload.a]: a[payload.b], [payload.b]: a[payload.a] }))
        break
      default:
        break
    }
  }, [])

  return (
    <>
      <InkLayer tool={sel.tool} brush={brush} eraser={eraser} strokes={strokes} onChange={setStrokes} />

      <FloatingBall
        layout={layout}
        onLayoutChange={setLayout}
        angles={angles}
        sel={sel}
        layoutMode={layoutMode}
        onLayoutMode={setLayoutMode}
        onCommand={onCommand}
      />

      {flow?.type === 'screenshot' && (
        <ScreenshotFlow
          mode={flow.mode}
          source={flow.source}
          onClose={(action) => {
            setFlow(null)
            if (action === 'save') flash('已保存截图到本地')
            else if (action === 'delete') flash('已删除截图')
          }}
        />
      )}
      {flow?.type === 'select' && <SelectionFlow mode={flow.mode} subject={sel.subject} onClose={() => setFlow(null)} />}
      {flow?.type === 'subject' && <SubjectWindow subject={flow.subject} onClose={() => setFlow(null)} />}

      {layoutMode === 'resize' && (
        <div className="ov-modebar">
          <span>悬浮球大小</span>
          <input type="range" min="0.4" max="1.1" step="0.01" value={layout.scale} onChange={(e) => setLayout((l) => ({ ...l, scale: Number(e.target.value) }))} />
          <span className="mono">{Math.round(layout.scale * 100)}%</span>
          <button className="btn btn--accent" onClick={() => setLayoutMode('none')}>完成</button>
        </div>
      )}
      {layoutMode === 'layout' && (
        <div className="ov-modebar">
          <span>布局模式 · 点两个功能点可交换位置</span>
          <button className="btn btn--accent" onClick={() => setLayoutMode('none')}>完成</button>
        </div>
      )}

      <div className={`ov-toast toast${toast ? ' is-visible' : ''}`}>{toast}</div>
    </>
  )
}
