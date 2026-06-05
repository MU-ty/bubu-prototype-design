import { useEffect, useRef, useState } from 'react'

// 笔型渲染参数：opacity 透明度、mult 相对三环粗细的倍率、cap 线帽、straight 直线、laser 激光(临时红)
const PEN_STYLE = {
  hard: { opacity: 1, mult: 1, cap: 'round' },
  fluor: { opacity: 0.32, mult: 4.5, cap: 'butt' },
  brush: { opacity: 0.95, mult: 2.2, cap: 'round' },
  shape: { opacity: 1, mult: 1, cap: 'round', straight: true },
  laser: { opacity: 0.95, mult: 1.4, cap: 'round', laser: true, laserColor: '#ff3b30' },
}
// 板擦各模式命中半径（局部/整笔/仅批注/框选/按色）
const ERASER_RADIUS = { local: 16, whole: 22, upper: 16, box: 42, color: 20 }

// 就地墨迹层：当悬浮球选中「笔/板擦」且环已收起时，直接在「当前教学背景」上真实书写/擦除。
// 笔型(penType)/板擦模式(eraserMode)/清空信号(clearSignal) 由二环子工具真实驱动。
export default function RuntimeInkLayer({ tool = 'none', color = '#2f6bff', width = 3, penType = 'hard', eraserMode = 'local', clearSignal = 0 }) {
  const active = tool === 'pen' || tool === 'eraser'
  const [strokes, setStrokes] = useState([])
  const drawingRef = useRef(false)
  const currentIdRef = useRef(null)
  const svgRef = useRef(null)

  // 板擦「清空当前页」：clearSignal 递增即清空全部笔迹
  useEffect(() => {
    if (clearSignal > 0) setStrokes([])
  }, [clearSignal])

  const toPoint = (event) => {
    const rect = svgRef.current?.getBoundingClientRect()
    return { x: event.clientX - (rect?.left ?? 0), y: event.clientY - (rect?.top ?? 0) }
  }

  const eraseAt = (point) => {
    const r = ERASER_RADIUS[eraserMode] ?? 16
    setStrokes((prev) => prev.filter((stroke) => {
      const hit = stroke.points.some((p) => Math.hypot(p.x - point.x, p.y - point.y) < r)
      if (!hit) return true
      if (eraserMode === 'color') return stroke.baseColor !== color // 按颜色擦：仅擦同色
      return false
    }))
  }

  const handleDown = (event) => {
    if (!active || event.button !== 0) return
    try { event.currentTarget.setPointerCapture?.(event.pointerId) } catch {}
    drawingRef.current = true
    const point = toPoint(event)
    if (tool === 'eraser') { eraseAt(point); return }
    const style = PEN_STYLE[penType] ?? PEN_STYLE.hard
    const id = `ink-${Date.now()}`
    currentIdRef.current = id
    setStrokes((prev) => [...prev, {
      id,
      baseColor: color,
      color: style.laser ? style.laserColor : color,
      width: Math.max(1, width * style.mult),
      opacity: style.opacity,
      cap: style.cap,
      straight: Boolean(style.straight),
      start: point,
      points: [point],
    }])
  }

  const handleMove = (event) => {
    if (!drawingRef.current) return
    const point = toPoint(event)
    if (tool === 'eraser') { eraseAt(point); return }
    setStrokes((prev) => {
      if (!prev.length) return prev
      const last = prev[prev.length - 1]
      const points = last.straight ? [last.start, point] : [...last.points, point]
      return [...prev.slice(0, -1), { ...last, points }]
    })
  }

  const handleUp = (event) => {
    drawingRef.current = false
    try { event.currentTarget.releasePointerCapture?.(event.pointerId) } catch {}
    // 激光笔：抬手后短暂停留即消失，不留存
    const id = currentIdRef.current
    currentIdRef.current = null
    if (tool === 'pen' && penType === 'laser' && id) {
      setTimeout(() => setStrokes((prev) => prev.filter((s) => s.id !== id)), 850)
    }
  }

  return (
    <svg
      ref={svgRef}
      className={`wb-runtime-ink ${active ? 'is-active' : ''} is-${tool}`}
      data-ink-tool={tool}
      data-pen-type={penType}
      data-eraser-mode={eraserMode}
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
          strokeOpacity={stroke.opacity ?? 1}
          strokeLinecap={stroke.cap ?? 'round'}
          strokeLinejoin="round"
        />
      ))}
    </svg>
  )
}
