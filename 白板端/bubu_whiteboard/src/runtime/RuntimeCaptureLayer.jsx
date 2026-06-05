import { useEffect, useRef, useState } from 'react'
import { Trash2, Save, Send, ImageIcon } from 'lucide-react'

// 拖拽判定阈值与自动消失时间
const DRAG_TRIGGER = 70       // 触发某方向动作的位移阈值
const DRAG_ARM = 36           // 方向高亮的位移阈值
const AUTO_DISMISS_MS = 4200  // 不操作则淡出消失

// 就地截屏层：截屏二环选「选择区域/截取全屏」后激活。
// 选择区域 = 类苹果截屏：暗化遮罩 + 拖拽框选 + 闪光动画；截取全屏 = 进入即全屏选区 + 闪光。
// 完成后：淡入一张截图小图，可向左(删除)/右(保存本地)/下(发给学生)拖动；不操作则自动消失。
export default function RuntimeCaptureLayer({ mode = 'none', onAction, onClear }) {
  const active = mode !== 'none'
  const [box, setBox] = useState(null)
  const [done, setDone] = useState(false)
  const [flash, setFlash] = useState(false)
  const [drag, setDrag] = useState({ dx: 0, dy: 0, dragging: false })
  const [dir, setDir] = useState(null)   // 'left' | 'right' | 'down' | null
  const [leaving, setLeaving] = useState(false)
  const drawingRef = useRef(false)
  const startRef = useRef(null)
  const boxRef = useRef(null)
  const rootRef = useRef(null)
  const thumbPointerRef = useRef(null)
  const thumbStartRef = useRef({ x: 0, y: 0 })
  const dismissTimerRef = useRef(null)

  const triggerFlash = () => { setFlash(true); window.setTimeout(() => setFlash(false), 340) }
  const clearDismissTimer = () => { if (dismissTimerRef.current) { clearTimeout(dismissTimerRef.current); dismissTimerRef.current = null } }

  useEffect(() => {
    if (mode === 'screen') {
      const r = rootRef.current?.getBoundingClientRect()
      const full = { x: 0, y: 0, w: Math.round(r?.width ?? 0), h: Math.round(r?.height ?? 0) }
      boxRef.current = full
      setBox(full); setDone(true); triggerFlash()
    } else {
      boxRef.current = null
      setBox(null); setDone(false); setDrag({ dx: 0, dy: 0, dragging: false }); setDir(null); setLeaving(false)
    }
  }, [mode])

  // 完成后启动自动消失计时（拖动中暂停）
  useEffect(() => {
    clearDismissTimer()
    if (done && !drag.dragging) {
      dismissTimerRef.current = window.setTimeout(() => { setLeaving(true); window.setTimeout(() => clearAll(), 280) }, AUTO_DISMISS_MS)
    }
    return clearDismissTimer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, drag.dragging])

  const toPoint = (e) => {
    const r = rootRef.current?.getBoundingClientRect()
    return { x: e.clientX - (r?.left ?? 0), y: e.clientY - (r?.top ?? 0) }
  }
  const clearAll = () => {
    clearDismissTimer()
    boxRef.current = null
    setBox(null); setDone(false); setDrag({ dx: 0, dy: 0, dragging: false }); setDir(null); setLeaving(false)
    onClear?.()
  }
  const finish = (label) => { onAction?.(label); clearAll() }

  // ===== 选区绘制 =====
  const down = (e) => {
    if (!active || e.button !== 0) return
    if (done) {
      // 完成态点击空白（非小图/非提示）= 关闭
      if (e.target?.closest?.('.wb-rt-capthumb') || e.target?.closest?.('.wb-rt-caphintchip')) return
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

  // ===== 小图三方向拖拽 =====
  const computeDir = (dx, dy) => {
    if (dy > DRAG_ARM && dy >= Math.abs(dx)) return 'down'
    if (dx > DRAG_ARM) return 'right'
    if (dx < -DRAG_ARM) return 'left'
    return null
  }
  const thumbDown = (e) => {
    if (e.button !== 0) return
    e.stopPropagation()
    clearDismissTimer()
    thumbPointerRef.current = e.pointerId
    thumbStartRef.current = { x: e.clientX, y: e.clientY }
    try { e.currentTarget.setPointerCapture?.(e.pointerId) } catch {}
    setDrag({ dx: 0, dy: 0, dragging: true })
  }
  const thumbMove = (e) => {
    if (thumbPointerRef.current !== e.pointerId) return
    const dx = e.clientX - thumbStartRef.current.x
    const dy = e.clientY - thumbStartRef.current.y
    setDrag({ dx, dy, dragging: true })
    setDir(computeDir(dx, dy))
  }
  const thumbUp = (e) => {
    if (thumbPointerRef.current !== e.pointerId) return
    thumbPointerRef.current = null
    try { e.currentTarget.releasePointerCapture?.(e.pointerId) } catch {}
    const dx = e.clientX - thumbStartRef.current.x
    const dy = e.clientY - thumbStartRef.current.y
    const passed = (k) => k === 'left' ? dx < -DRAG_TRIGGER : k === 'right' ? dx > DRAG_TRIGGER : dy > DRAG_TRIGGER
    const d = computeDir(dx, dy)
    if (d === 'left' && passed('left')) { finish('截图已删除'); return }
    if (d === 'right' && passed('right')) { finish('截图已保存本地'); return }
    if (d === 'down' && passed('down')) { finish('截图已发给学生'); return }
    // 未达阈值：回弹
    setDrag({ dx: 0, dy: 0, dragging: false })
    setDir(null)
  }

  const thumbCx = box ? box.x + box.w / 2 : 0
  const thumbCy = box ? box.y + box.h / 2 : 0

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
      {box && !done && (
        <div className="wb-rt-capbox" style={{ left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px` }}>
          <span className="wb-rt-capsize">{Math.round(box.w)} × {Math.round(box.h)}</span>
        </div>
      )}

      {done && box && (
        <div className={`wb-rt-capdrop ${leaving ? 'is-leaving' : ''}`} style={{ left: `${thumbCx}px`, top: `${thumbCy}px` }}>
          {/* 三方向提示 */}
          <div className={`wb-rt-caphintchip is-left ${dir === 'left' ? 'is-armed' : ''}`}><Trash2 aria-hidden="true" /><span>向左拖动<b>删除</b></span></div>
          <div className={`wb-rt-caphintchip is-right ${dir === 'right' ? 'is-armed' : ''}`}><Save aria-hidden="true" /><span>向右拖动<b>保存本地</b></span></div>
          <div className={`wb-rt-caphintchip is-down ${dir === 'down' ? 'is-armed' : ''}`}><Send aria-hidden="true" /><span>向下拖动<b>发给学生</b></span></div>

          {/* 截图小图（淡入） */}
          <div
            className={`wb-rt-capthumb ${drag.dragging ? 'is-dragging' : ''} ${dir ? `arm-${dir}` : ''}`}
            style={{ transform: `translate(calc(-50% + ${drag.dx}px), calc(-50% + ${drag.dy}px))` }}
            onPointerDown={thumbDown}
            onPointerMove={thumbMove}
            onPointerUp={thumbUp}
            onPointerCancel={thumbUp}
          >
            <div className="wb-rt-capthumb-head"><ImageIcon aria-hidden="true" /> 截图</div>
            <div className="wb-rt-capthumb-body">
              <span /><span /><span />
            </div>
            <div className="wb-rt-capthumb-foot">{Math.round(box.w)} × {Math.round(box.h)} · 拖动处理</div>
          </div>
        </div>
      )}
      {flash && <div className="wb-rt-capflash" />}
    </div>
  )
}
