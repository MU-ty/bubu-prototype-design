import { useRef, useState } from 'react'

// 就地墨迹层：当悬浮球选中「笔/板擦」且环已收起时，直接在「当前教学背景」上真实书写/擦除。
// 纯演示用笔迹状态，不改变 WSF 静态壳视觉；非绘制态 pointer-events:none，不干扰边栏/球/弹层。
export default function RuntimeInkLayer({ tool = 'none', color = '#2f6bff', width = 3 }) {
  const active = tool === 'pen' || tool === 'eraser'
  const [strokes, setStrokes] = useState([])
  const drawingRef = useRef(false)
  const svgRef = useRef(null)

  const toPoint = (event) => {
    const rect = svgRef.current?.getBoundingClientRect()
    return { x: event.clientX - (rect?.left ?? 0), y: event.clientY - (rect?.top ?? 0) }
  }

  const eraseAt = (point) => {
    setStrokes((prev) => prev.filter((stroke) => !stroke.points.some((p) => Math.hypot(p.x - point.x, p.y - point.y) < 18)))
  }

  const handleDown = (event) => {
    if (!active || event.button !== 0) return
    try { event.currentTarget.setPointerCapture?.(event.pointerId) } catch {}
    drawingRef.current = true
    const point = toPoint(event)
    if (tool === 'eraser') { eraseAt(point); return }
    setStrokes((prev) => [...prev, { id: `ink-${Date.now()}`, color, width, points: [point] }])
  }

  const handleMove = (event) => {
    if (!drawingRef.current) return
    const point = toPoint(event)
    if (tool === 'eraser') { eraseAt(point); return }
    setStrokes((prev) => {
      if (!prev.length) return prev
      const last = prev[prev.length - 1]
      return [...prev.slice(0, -1), { ...last, points: [...last.points, point] }]
    })
  }

  const handleUp = (event) => {
    drawingRef.current = false
    try { event.currentTarget.releasePointerCapture?.(event.pointerId) } catch {}
  }

  return (
    <svg
      ref={svgRef}
      className={`wb-runtime-ink ${active ? 'is-active' : ''} is-${tool}`}
      data-ink-tool={tool}
      data-stroke-count={strokes.length}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleUp}
      onPointerCancel={handleUp}
    >
      {strokes.map((stroke) => (
        <polyline
          key={stroke.id}
          points={stroke.points.map((p) => `${p.x},${p.y}`).join(' ')}
          fill="none"
          stroke={stroke.color}
          strokeWidth={stroke.width}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  )
}
