import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'

// 选区菜单动作（功能为演示占位，按用户要求只需可见可点）
const MENU = ['板书工整化', '内容整理', '重点提取', '生成练习', '降低难度', '朗读']
const HANDLES = [[0, 0], [0.5, 0], [1, 0], [1, 0.5], [1, 1], [0.5, 1], [0, 1], [0, 0.5]]

// 就地选区层：选择二环选「矩形/自由/智能补齐」后激活，用户在当前画面上框选 → 真实选区框 + 手柄 + 操作菜单。
export default function RuntimeSelectionLayer({ mode = 'none', onAction, onClear }) {
  const active = mode !== 'none'
  const [box, setBox] = useState(null)
  const [path, setPath] = useState(null)
  const [done, setDone] = useState(false)
  const drawingRef = useRef(false)
  const startRef = useRef(null)
  const rootRef = useRef(null)
  const boxRef = useRef(null)
  const pathRef = useRef(null)

  // 切换模式或退出时清空本地选区
  useEffect(() => {
    boxRef.current = null; pathRef.current = null
    setBox(null); setPath(null); setDone(false)
  }, [mode])

  const toPoint = (e) => {
    const r = rootRef.current?.getBoundingClientRect()
    return { x: e.clientX - (r?.left ?? 0), y: e.clientY - (r?.top ?? 0) }
  }

  const down = (e) => {
    if (!active || e.button !== 0) return
    if (done) {
      // 已完成选区：点菜单交给菜单处理；点选区外即消除并退出（无需点悬浮球）
      if (e.target?.closest?.('.wb-rt-selmenu')) return
      clearAll()
      return
    }
    try { e.currentTarget.setPointerCapture?.(e.pointerId) } catch {}
    drawingRef.current = true
    const p = toPoint(e)
    startRef.current = p
    if (mode === 'free') { pathRef.current = [p]; setPath([p]) }
    else { boxRef.current = { x: p.x, y: p.y, w: 0, h: 0 }; setBox(boxRef.current) }
  }
  const move = (e) => {
    if (!drawingRef.current) return
    const p = toPoint(e)
    if (mode === 'free') { pathRef.current = [...(pathRef.current || []), p]; setPath(pathRef.current); return }
    const s = startRef.current
    boxRef.current = { x: Math.min(s.x, p.x), y: Math.min(s.y, p.y), w: Math.abs(p.x - s.x), h: Math.abs(p.y - s.y) }
    setBox(boxRef.current)
  }
  const up = (e) => {
    if (!drawingRef.current) return
    drawingRef.current = false
    try { e.currentTarget.releasePointerCapture?.(e.pointerId) } catch {}
    if (mode === 'free') { if ((pathRef.current?.length ?? 0) > 3) setDone(true) }
    else if (boxRef.current && boxRef.current.w > 20 && boxRef.current.h > 20) setDone(true)
  }

  const bbox = mode === 'free' && path?.length
    ? (() => {
        const xs = path.map((p) => p.x), ys = path.map((p) => p.y)
        const x = Math.min(...xs), y = Math.min(...ys)
        return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }
      })()
    : box

  const clearAll = () => { boxRef.current = null; pathRef.current = null; setDone(false); setBox(null); setPath(null); onClear?.() }

  return (
    <div
      ref={rootRef}
      className={`wb-runtime-select ${active && !done ? 'is-active' : ''} ${active && done ? 'is-committed' : ''}`}
      data-select-mode={mode}
      data-select-done={String(done)}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      {active && bbox && (
        <svg className="wb-runtime-select-svg" aria-hidden="true">
          {mode === 'free' && path && (
            <polyline points={path.map((p) => `${p.x},${p.y}`).join(' ')} className="wb-rt-lasso" fill="none" />
          )}
          <rect x={bbox.x} y={bbox.y} width={bbox.w} height={bbox.h} className="wb-rt-selbox" rx="6" />
        </svg>
      )}
      {active && done && bbox && (
        <>
          {HANDLES.map(([fx, fy], i) => (
            <span key={i} className="wb-rt-handle" style={{ left: `${bbox.x + bbox.w * fx}px`, top: `${bbox.y + bbox.h * fy}px` }} />
          ))}
          {mode === 'smart' && (
            <span className="wb-rt-smarttag" style={{ left: `${bbox.x}px`, top: `${Math.max(4, bbox.y - 30)}px` }}>
              ✦ 智能补齐：已识别并补齐数轴与解集表达
            </span>
          )}
          <div className="wb-rt-selmenu" style={{ left: `${bbox.x}px`, top: `${bbox.y + bbox.h + 10}px` }}>
            {MENU.map((l) => (
              <button key={l} type="button" onClick={() => onAction?.(l)}>{l}</button>
            ))}
            <button type="button" className="wb-rt-selclose" aria-label="退出选择" onClick={clearAll}>
              <X aria-hidden="true" />
            </button>
          </div>
        </>
      )}
    </div>
  )
}
