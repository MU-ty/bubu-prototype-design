import { useRef } from 'react'

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
const pathOf = (pts) => (pts.length ? 'M ' + pts.map((p) => `${p.x} ${p.y}`).join(' L ') : '')

// 全屏笔迹层：受悬浮球工具状态驱动。pen 画线；eraser 笔迹/像素擦除。
export default function InkLayer({ tool, brush, eraser, strokes, onChange }) {
  const drawing = useRef(null)
  const active = tool === 'pen' || tool === 'eraser'

  function down(e) {
    if (!active) return
    e.target.setPointerCapture?.(e.pointerId)
    const p = { x: e.clientX, y: e.clientY }
    if (tool === 'pen') {
      drawing.current = { id: uid(), color: brush.color, width: brush.width, alpha: brush.alpha ?? 1, points: [p] }
      onChange([...strokes, drawing.current])
    } else {
      drawing.current = { erasing: true }
      onChange(erase(strokes, p, eraser))
    }
  }
  function move(e) {
    if (!drawing.current) return
    const p = { x: e.clientX, y: e.clientY }
    if (drawing.current.erasing) { onChange(erase(strokes, p, eraser)); return }
    drawing.current.points.push(p)
    onChange([...strokes.slice(0, -1), { ...drawing.current }])
  }
  function up() { drawing.current = null }

  return (
    <svg
      className={`ink-layer${active ? ' is-active' : ''}`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      {strokes.map((s) => (
        <path
          key={s.id}
          d={pathOf(s.points)}
          stroke={s.color}
          strokeWidth={s.width}
          strokeOpacity={s.alpha ?? 1}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  )
}

function erase(strokes, p, eraser) {
  const R = eraser.size || 18
  if (eraser.mode === 'stroke') {
    // 笔迹擦除：触到一笔就整笔擦掉
    return strokes.filter((s) => !s.points.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < R + s.width))
  }
  // 像素擦除：擦除范围内的点，把一笔切成多段
  const out = []
  strokes.forEach((s) => {
    let seg = []
    s.points.forEach((q) => {
      if (Math.hypot(q.x - p.x, q.y - p.y) < R + s.width / 2) {
        if (seg.length > 1) out.push({ ...s, id: `${s.id}-${out.length}`, points: seg })
        seg = []
      } else {
        seg.push(q)
      }
    })
    if (seg.length > 1) out.push({ ...s, id: `${s.id}-${out.length}`, points: seg })
    else if (seg.length === 1 && s.points.length === 1) out.push(s)
  })
  return out
}
