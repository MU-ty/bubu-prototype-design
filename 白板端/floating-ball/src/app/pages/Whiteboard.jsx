import { useLayoutEffect, useRef, useState } from 'react'
import {
  Pen, Eraser, Undo2, Trash2, RotateCcw, Plus, Copy, ChevronLeft, ChevronRight,
  Save, Images, X,
} from 'lucide-react'
import AppView from '../components/AppView.jsx'
import { getActiveClass, getStudents } from '../data/session.js'
import { load, save } from '../lib/bus.js'

const PEN_COLORS = ['#1d1d1f', '#ff453a', '#0a84ff', '#34c759', '#ff9f0a', '#bf5af2']
const PEN_SIZES = [2, 4, 8, 14]
const BOARD_SAVED_KEY = 'bubu.wb.board.saved.v1'
const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
const blankPage = () => ({ id: uid(), strokes: [], cleared: [], work: null })
const isPoint = (p) => Number.isFinite(p?.x) && Number.isFinite(p?.y)
const strokePoints = (stroke) => (
  Array.isArray(stroke?.points) ? stroke.points.filter(isPoint) : []
)
const cloneStroke = (stroke) => {
  const points = strokePoints(stroke).map((p) => ({ x: p.x, y: p.y }))
  return points.length ? { ...stroke, points } : null
}
const drawableStrokes = (strokes) => (
  Array.isArray(strokes) ? strokes.filter((stroke) => strokePoints(stroke).length) : []
)
const cloneStrokes = (strokes) => drawableStrokes(strokes).map(cloneStroke).filter(Boolean)
const pointsToPath = (pts) => {
  const points = Array.isArray(pts) ? pts.filter(isPoint) : []
  return points.length ? 'M ' + points.map((p) => `${p.x} ${p.y}`).join(' L ') : ''
}

export default function Whiteboard({ onBack }) {
  const cls = getActiveClass()
  const [pages, setPages] = useState(() => [blankPage()])
  const [index, setIndex] = useState(0)
  const [tool, setTool] = useState('pen') // pen | eraser
  const [color, setColor] = useState(PEN_COLORS[0])
  const [size, setSize] = useState(4)
  const [picker, setPicker] = useState(false)
  const [toast, setToast] = useState('')
  const boardRef = useRef(null)
  const [dim, setDim] = useState({ w: 1280, h: 720 })
  const drawing = useRef(null)

  const page = pages[index]

  useLayoutEffect(() => {
    if (!boardRef.current) return undefined
    const ro = new ResizeObserver(() => {
      const r = boardRef.current.getBoundingClientRect()
      setDim({ w: Math.round(r.width), h: Math.round(r.height) })
    })
    ro.observe(boardRef.current)
    return () => ro.disconnect()
  }, [])

  function flash(msg) {
    setToast(msg)
    window.clearTimeout(flash._t)
    flash._t = window.setTimeout(() => setToast(''), 1700)
  }
  function patchPage(patch) {
    setPages((ps) => ps.map((p, i) => (i === index ? { ...p, ...(typeof patch === 'function' ? patch(p) : patch) } : p)))
  }

  function pt(e) {
    const r = boardRef.current.getBoundingClientRect()
    return { x: Math.round(e.clientX - r.left), y: Math.round(e.clientY - r.top) }
  }
  function down(e) {
    e.currentTarget.setPointerCapture?.(e.pointerId)
    const p = pt(e)
    if (tool === 'pen') {
      const nextStroke = { id: uid(), color, width: size, points: [p] }
      drawing.current = nextStroke
      const frozenStroke = cloneStroke(nextStroke)
      if (!frozenStroke) return
      patchPage((pg) => ({ strokes: [...drawableStrokes(pg.strokes), frozenStroke] }))
    } else {
      eraseAt(p)
      drawing.current = { erasing: true }
    }
  }
  function move(e) {
    if (!drawing.current) return
    const p = pt(e)
    if (drawing.current.erasing) { eraseAt(p); return }
    const nextStroke = { ...drawing.current, points: [...strokePoints(drawing.current), p] }
    drawing.current = nextStroke
    const frozenStroke = cloneStroke(nextStroke)
    if (!frozenStroke) return
    patchPage((pg) => ({ strokes: [...drawableStrokes(pg.strokes).slice(0, -1), frozenStroke] }))
  }
  function up() { drawing.current = null }

  function eraseAt(p) {
    const R = 16
    patchPage((pg) => ({
      strokes: drawableStrokes(pg.strokes).filter((s) => {
        const width = Number.isFinite(Number(s.width)) ? Number(s.width) : size
        return !strokePoints(s).some((q) => Math.hypot(q.x - p.x, q.y - p.y) < R + width)
      }),
    }))
  }

  // ---- 页管理 ----
  function addPage() { setPages((ps) => [...ps.slice(0, index + 1), blankPage(), ...ps.slice(index + 1)]); setIndex(index + 1) }
  function duplicatePage() {
    const copy = { ...page, id: uid(), strokes: cloneStrokes(page.strokes), cleared: [] }
    setPages((ps) => [...ps.slice(0, index + 1), copy, ...ps.slice(index + 1)]); setIndex(index + 1)
  }
  function clearPage() {
    patchPage((pg) => ({ cleared: [...(Array.isArray(pg.cleared) ? pg.cleared : []), cloneStrokes(pg.strokes)], strokes: [] }))
    flash('已清屏，可恢复')
  }
  function restoreClear() {
    patchPage((pg) => {
      const cleared = Array.isArray(pg.cleared) ? pg.cleared : []
      return cleared.length ? { strokes: cloneStrokes(cleared[cleared.length - 1]), cleared: cleared.slice(0, -1) } : pg
    })
  }
  function undo() { patchPage((pg) => ({ strokes: drawableStrokes(pg.strokes).slice(0, -1) })) }
  function go(d) { setIndex((i) => Math.min(pages.length - 1, Math.max(0, i + d))) }

  function insertStudentWork(work) {
    const pg = { ...blankPage(), work }
    setPages((ps) => [...ps.slice(0, index + 1), pg, ...ps.slice(index + 1)]); setIndex(index + 1)
    setPicker(false); flash(`已插入 ${work.studentName} 的作品`)
  }
  function savePage() {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim.w} ${dim.h}"><rect width="100%" height="100%" fill="#fff"/>${drawableStrokes(page.strokes)
      .map((s) => `<path d="${pointsToPath(s.points)}" stroke="${s.color}" stroke-width="${s.width}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`)
      .join('')}</svg>`
    const entry = { id: uid(), time: new Date().toLocaleString('zh-CN', { hour: '2-digit', minute: '2-digit', month: 'numeric', day: 'numeric' }), svg, w: dim.w, h: dim.h }
    save(BOARD_SAVED_KEY, [entry, ...load(BOARD_SAVED_KEY, [])].slice(0, 40))
    flash('已保存当前页板书')
  }

  return (
    <AppView
      title="白板"
      kicker={`${cls.name} · 第 ${index + 1}/${pages.length} 页`}
      onBack={onBack}
      toolbar={
        <div className="row" style={{ gap: 8 }}>
          <button className="btn" onClick={savePage}><Save size={15} /> 保存本页</button>
        </div>
      }
    >
      <div className="mac-content wb-content">
        <div className="wb-toolbar">
          <div className="seg">
            <button className={tool === 'pen' ? 'is-active' : ''} onClick={() => setTool('pen')}><Pen size={14} /> 笔</button>
            <button className={tool === 'eraser' ? 'is-active' : ''} onClick={() => setTool('eraser')}><Eraser size={14} /> 擦</button>
          </div>
          <span className="wb-sep" />
          <div className="row" style={{ gap: 6 }}>
            {PEN_COLORS.map((c) => (
              <button key={c} className={`pen-dot pen-dot--light${color === c && tool === 'pen' ? ' is-on' : ''}`} style={{ background: c }} onClick={() => { setColor(c); setTool('pen') }} aria-label="颜色" />
            ))}
          </div>
          <span className="wb-sep" />
          <div className="row" style={{ gap: 4 }}>
            {PEN_SIZES.map((s) => (
              <button key={s} className={`wb-size${size === s ? ' is-on' : ''}`} onClick={() => setSize(s)} aria-label={`粗细 ${s}`}>
                <span style={{ width: s + 2, height: s + 2 }} />
              </button>
            ))}
          </div>
          <span className="wb-sep" />
          <button className="btn btn--icon btn--ghost" onClick={undo} title="撤销一笔"><Undo2 size={15} /></button>
          <button className="btn btn--icon btn--ghost" onClick={clearPage} title="清屏"><Trash2 size={15} /></button>
          <button className="btn btn--icon btn--ghost" onClick={restoreClear} disabled={!page.cleared.length} title="恢复清屏"><RotateCcw size={15} /></button>
          <span className="spacer" />
          <button className="btn btn--ghost" onClick={() => setPicker(true)}><Images size={15} /> 插入学生作品</button>
          <button className="btn btn--ghost" onClick={duplicatePage}><Copy size={15} /> 复制页</button>
          <button className="btn btn--accent" onClick={addPage}><Plus size={15} /> 新增页</button>
        </div>

        <div className="wb-stage">
          <div className="wb-board" ref={boardRef}>
            {page.work && (
              <div className="wb-work">
                <span className="tag tag--blue">学生作品 · {page.work.studentName}</span>
                <div className="wb-work__title">{page.work.title}</div>
                <svg className="wb-work__sketch" viewBox="0 0 300 120" preserveAspectRatio="none">
                  <path d="M20 90 L60 50 L100 80 L140 30 L180 70 L220 40 L260 75" fill="none" stroke="#0a84ff" strokeWidth="3" strokeLinecap="round" />
                  <text x="20" y="30" fontSize="18" fill="#8e8e93">{page.work.note}</text>
                </svg>
              </div>
            )}
            <svg
              className="wb-ink"
              viewBox={`0 0 ${dim.w} ${dim.h}`}
              preserveAspectRatio="none"
              style={{ cursor: tool === 'eraser' ? 'cell' : 'crosshair' }}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
            >
              {drawableStrokes(page.strokes).map((s, i) => (
                <path key={s.id || `stroke-${i}`} d={pointsToPath(s.points)} stroke={s.color} strokeWidth={s.width} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              ))}
            </svg>
          </div>
        </div>

        <div className="wb-filmstrip">
          <button className="btn btn--icon" onClick={() => go(-1)} disabled={index === 0}><ChevronLeft size={16} /></button>
          <div className="wb-thumbs">
            {pages.map((p, i) => (
              <button key={p.id} className={`wb-thumb${i === index ? ' is-active' : ''}`} onClick={() => setIndex(i)}>
                <svg viewBox={`0 0 ${dim.w} ${dim.h}`} preserveAspectRatio="xMidYMid meet">
                  <rect width={dim.w} height={dim.h} fill="#fff" />
                  {drawableStrokes(p.strokes).map((s, j) => (
                    <path key={s.id || `${p.id}-${j}`} d={pointsToPath(s.points)} stroke={s.color} strokeWidth={s.width} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  ))}
                </svg>
                <span className="wb-thumb__no">{i + 1}</span>
              </button>
            ))}
            <button className="wb-thumb wb-thumb--add" onClick={addPage}><Plus size={18} /></button>
          </div>
          <button className="btn btn--icon" onClick={() => go(1)} disabled={index === pages.length - 1}><ChevronRight size={16} /></button>
        </div>
      </div>

      {picker && <StudentWorkPicker cls={cls} onPick={insertStudentWork} onClose={() => setPicker(false)} />}
      <div className={`toast${toast ? ' is-visible' : ''}`}>{toast}</div>
    </AppView>
  )
}

function StudentWorkPicker({ cls, onPick, onClose }) {
  const works = getStudents(cls.id).slice(0, 8).map((s, i) => ({
    studentName: s.name,
    title: ['竖式计算 7.65÷0.85', '解决问题：打八折', '循环小数记法', '小数点移动'][i % 4],
    note: ['7.65÷0.85=9', '48.6×0.8=38.88', '1÷3=0.3·', '12.6÷0.28'][i % 4],
  }))
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" style={{ width: 'min(640px, calc(100vw - 48px))' }} onClick={(e) => e.stopPropagation()}>
        <div className="row"><span className="mac-h2">插入学生作品</span><span className="spacer" /><button className="btn btn--icon btn--ghost" onClick={onClose}><X size={16} /></button></div>
        <div className="grid grid--cards" style={{ marginTop: 12 }}>
          {works.map((w, i) => (
            <button className="cw-card" key={i} onClick={() => onPick(w)} style={{ cursor: 'pointer', textAlign: 'left' }}>
              <div className="cw-card__thumb" style={{ background: 'linear-gradient(150deg,#eef7ee,#dff0e3)' }}>
                <svg viewBox="0 0 120 60" width="80%"><path d="M10 45 L30 25 L50 40 L70 15 L90 35 L110 20" fill="none" stroke="#34c759" strokeWidth="3" /></svg>
              </div>
              <div className="cw-card__title">{w.studentName}</div>
              <div className="cw-card__meta muted">{w.title}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
