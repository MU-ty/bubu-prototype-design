import { useRef } from 'react'

// 受控的自由批注层（SVG 折线）。strokes 为 [{ color, width, d }]。
export default function AnnotateSurface({ active, color = '#ff453a', width = 3, strokes, onChange, className = '' }) {
  const ref = useRef(null)
  const cur = useRef(null)

  function pt(e) {
    const r = ref.current.getBoundingClientRect()
    return { x: Math.round(e.clientX - r.left), y: Math.round(e.clientY - r.top) }
  }
  function down(e) {
    if (!active) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const p = pt(e)
    cur.current = { color, width, d: `M ${p.x} ${p.y}` }
    onChange([...strokes, cur.current])
  }
  function move(e) {
    if (!active || !cur.current) return
    const p = pt(e)
    cur.current.d += ` L ${p.x} ${p.y}`
    onChange([...strokes.slice(0, -1), { ...cur.current }])
  }
  function up() {
    cur.current = null
  }

  return (
    <svg
      ref={ref}
      className={`annotate-layer${active ? ' is-active' : ''} ${className}`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      {strokes.map((s, i) => (
        <path key={i} d={s.d} stroke={s.color} strokeWidth={s.width} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  )
}
