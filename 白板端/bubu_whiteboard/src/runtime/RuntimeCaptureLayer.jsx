import { useEffect, useRef, useState } from 'react'
import { X, Save, Send, LayoutGrid } from 'lucide-react'

// 截图后的三个功能（演示占位）
const ACTIONS = [
  { id: 'save', label: '保存到本地', icon: Save },
  { id: 'send', label: '发送学生端', icon: Send },
  { id: 'insert', label: '插入白板', icon: LayoutGrid },
]

// 就地截屏层：截屏二环选「选择区域/截取全屏」后激活。
// 选择区域 = 类苹果截屏：暗化遮罩 + 拖拽框选 + 闪光动画；截取全屏 = 进入即全屏选区 + 闪光。
export default function RuntimeCaptureLayer({ mode = 'none', onAction, onClear }) {
  const active = mode !== 'none'
  const [box, setBox] = useState(null)
  const [done, setDone] = useState(false)
  const [flash, setFlash] = useState(false)
  const drawingRef = useRef(false)
  const startRef = useRef(null)
  const boxRef = useRef(null)
  const rootRef = useRef(null)

  const triggerFlash = () => { setFlash(true); window.setTimeout(() => setFlash(false), 340) }

  useEffect(() => {
    if (mode === 'screen') {
      // 截取全屏：进入即整屏选区 + 闪光
      const r = rootRef.current?.getBoundingClientRect()
      const full = { x: 0, y: 0, w: Math.round(r?.width ?? 0), h: Math.round(r?.height ?? 0) }
      boxRef.current = full
      setBox(full); setDone(true); triggerFlash()
    } else {
      // none / area：重置本地选区
      boxRef.current = null
      setBox(null); setDone(false)
    }
  }, [mode])

  const toPoint = (e) => {
    const r = rootRef.current?.getBoundingClientRect()
    return { x: e.clientX - (r?.left ?? 0), y: e.clientY - (r?.top ?? 0) }
  }
  const clearAll = () => { boxRef.current = null; setBox(null); setDone(false); onClear?.() }

  const down = (e) => {
    if (!active || e.button !== 0) return
    if (done) {
      if (e.target?.closest?.('.wb-rt-capbar')) return
      clearAll()
      return
    }
    if (mode !== 'area') return
    try { e.currentTarget.setPointerCapture?.(e.pointerId) } catch {}
    drawingRef.current = true
    const p = toPoint(e)
    startRef.current = p
    boxRef.current = { x: p.x, y: p.y, w: 0, h: 0 }
    setBox(boxRef.current)
  }
  const move = (e) => {
    if (!drawingRef.current) return
    const p = toPoint(e)
    const s = startRef.current
    boxRef.current = { x: Math.min(s.x, p.x), y: Math.min(s.y, p.y), w: Math.abs(p.x - s.x), h: Math.abs(p.y - s.y) }
    setBox({ ...boxRef.current })
  }
  const up = (e) => {
    if (!drawingRef.current) return
    drawingRef.current = false
    try { e.currentTarget.releasePointerCapture?.(e.pointerId) } catch {}
    if (boxRef.current && boxRef.current.w > 20 && boxRef.current.h > 20) { setDone(true); triggerFlash() }
    else { boxRef.current = null; setBox(null) }
  }

  return (
    <div
      ref={rootRef}
      className={`wb-runtime-capture ${active ? 'is-active' : ''} ${done ? 'is-committed' : ''}`}
      data-capture-mode={mode}
      data-capture-done={String(done)}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      {active && !box && (
        <div className="wb-rt-capdim">
          <span className="wb-rt-caphint">拖动选择截图区域，松手完成</span>
        </div>
      )}
      {box && (
        <div className="wb-rt-capbox" style={{ left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px` }}>
          <span className="wb-rt-capsize">{Math.round(box.w)} × {Math.round(box.h)}</span>
        </div>
      )}
      {done && box && (
        <div
          className="wb-rt-capbar"
          style={{ left: `${box.x}px`, top: `${box.y + box.h + 12}px` }}
        >
          {ACTIONS.map((a) => {
            const Icon = a.icon
            return (
              <button key={a.id} type="button" onClick={() => onAction?.(a.label)}>
                <Icon aria-hidden="true" />
                <span>{a.label}</span>
              </button>
            )
          })}
          <button type="button" className="wb-rt-capclose" aria-label="取消截图" onClick={clearAll}>
            <X aria-hidden="true" />
          </button>
        </div>
      )}
      {flash && <div className="wb-rt-capflash" />}
    </div>
  )
}
