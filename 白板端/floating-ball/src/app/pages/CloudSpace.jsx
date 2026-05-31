import { useMemo, useRef, useState } from 'react'
import {
  Search, Lock, Play, FileText, Presentation, Boxes, FolderOpen,
  ChevronLeft, ChevronRight, PencilLine, Save, Undo2, Eraser, X, BarChart3,
  GraduationCap, Tv,
} from 'lucide-react'
import AppView from '../components/AppView.jsx'
import { getCourseware, getHomeworkForReview, getHomeworkReview } from '../data/cloud.js'
import { getActiveClass } from '../data/session.js'
import { load, save, emit } from '../lib/bus.js'

const SAVED_KEY = 'bubu.wb.annotated.v1'
const TYPE_ICON = { ppt: Presentation, pdf: FileText, interactive: Boxes }
const PEN_COLORS = ['#ff453a', '#0a84ff', '#1d1d1f', '#34c759']

export default function CloudSpace({ onBack }) {
  const cls = getActiveClass()
  const [tab, setTab] = useState('courseware')
  const [query, setQuery] = useState('')
  const [projecting, setProjecting] = useState(null) // courseware object
  const [reviewing, setReviewing] = useState(null) // homework id
  const [saved, setSaved] = useState(() => load(SAVED_KEY, []))
  const [toast, setToast] = useState('')

  const courseware = useMemo(() => {
    const q = query.trim()
    return getCourseware().filter((c) => !q || c.name.includes(q) || c.chapter.includes(q))
  }, [query])
  const homework = getHomeworkForReview()

  function flash(msg) {
    setToast(msg)
    window.clearTimeout(flash._t)
    flash._t = window.setTimeout(() => setToast(''), 1800)
  }

  function handleSaveAnnotated(entry) {
    const next = [entry, ...load(SAVED_KEY, [])].slice(0, 40)
    save(SAVED_KEY, next)
    setSaved(next)
    flash('已另存带批注副本（不影响原课件）')
  }

  return (
    <AppView
      title="云空间"
      kicker={`${cls.name} · 只读`}
      onBack={onBack}
      toolbar={
        <div className="row" style={{ gap: 8 }}>
          <span className="tag"><Lock size={13} /> 源文件只读</span>
        </div>
      }
    >
      <div className="mac-sidebar">
        <div className="mac-sidebar__label">教师空间</div>
        <SideItem icon={Presentation} label="课件" active={tab === 'courseware'} count={getCourseware().length} onClick={() => setTab('courseware')} />
        <SideItem icon={GraduationCap} label="作业讲评" active={tab === 'homework'} count={homework.length} onClick={() => setTab('homework')} />
        <SideItem icon={FolderOpen} label="我的另存" active={tab === 'saved'} count={saved.length} onClick={() => setTab('saved')} />
        <div className="spacer" />
        <div className="cloud-note">
          白板端仅可<b>检索 / 放映 / 讲评</b>，不可编辑课件与作业；批注以副本另存，原件不变。
        </div>
      </div>

      <div className="mac-content">
        <div className="mac-toolbar">
          <div className="cloud-search">
            <Search size={15} />
            <input className="input cloud-search__input" placeholder="搜索课件 / 章节" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <span className="spacer" />
          <span className="muted" style={{ fontSize: 12 }}>人教版五上 · 小数除法</span>
        </div>

        <div className="mac-scroll">
          {tab === 'courseware' && (
            <div className="grid grid--cards">
              {courseware.map((c) => {
                const Icon = TYPE_ICON[c.type] || FileText
                return (
                  <div className="cw-card" key={c.id}>
                    <div className="cw-card__thumb">
                      <Icon />
                      <span className="cw-card__lock"><Lock size={12} /></span>
                    </div>
                    <div className="cw-card__title">{c.name}</div>
                    <div className="cw-card__meta">{c.chapter} · {c.pages} 页</div>
                    <div className="cw-card__meta muted">{c.owner} · {c.updatedAt.slice(5)}</div>
                    <button className="btn btn--accent cw-card__play" type="button" onClick={() => setProjecting(c)}>
                      <Play size={15} /> 放映
                    </button>
                  </div>
                )
              })}
            </div>
          )}

          {tab === 'homework' && (
            <div className="col" style={{ gap: 12 }}>
              {homework.map((h) => (
                <div className="hw-row" key={h.id}>
                  <div className="hw-row__icon"><GraduationCap /></div>
                  <div className="col" style={{ gap: 2 }}>
                    <div className="group-row__title">{h.name}</div>
                    <div className="group-row__sub">{h.className} · 提交 {h.submit}/{h.total} · 截止 {h.deadline.slice(5)}</div>
                  </div>
                  <span className="spacer" />
                  <span className={`tag ${h.correctRate >= 70 ? 'tag--green' : 'tag--orange'}`}>正确率 {h.correctRate}%</span>
                  <button className="btn" type="button" onClick={() => setReviewing(h.id)}><BarChart3 size={15} /> 讲评</button>
                </div>
              ))}
            </div>
          )}

          {tab === 'saved' && (
            saved.length === 0 ? (
              <div className="empty"><FolderOpen /><div>还没有带批注的另存副本</div><div className="muted">放映课件时点「另存」即可生成</div></div>
            ) : (
              <div className="grid grid--cards">
                {saved.map((s) => (
                  <div className="cw-card" key={s.id}>
                    <div className="cw-card__thumb saved-thumb">
                      <svg viewBox={`0 0 ${s.w} ${s.h}`} preserveAspectRatio="xMidYMid meet">
                        {s.strokes.map((st, i) => (
                          <path key={i} d={st.d} stroke={st.color} strokeWidth={st.width} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                        ))}
                      </svg>
                    </div>
                    <div className="cw-card__title">{s.title}</div>
                    <div className="cw-card__meta muted">第 {s.page} 页 · {s.time}</div>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      </div>

      {projecting && (
        <ProjectionViewer
          courseware={projecting}
          onClose={() => setProjecting(null)}
          onSaveAnnotated={handleSaveAnnotated}
          onProject={() => { emit('cast:courseware', { id: projecting.id, name: projecting.name }); flash('已投屏到学生端') }}
        />
      )}
      {reviewing && <ReviewPanel id={reviewing} onClose={() => setReviewing(null)} onLecture={() => { emit('cast:lecture', { id: reviewing }); flash('已进入投屏讲评') }} />}

      <div className={`toast${toast ? ' is-visible' : ''}`}>{toast}</div>
    </AppView>
  )
}

function SideItem({ icon: Icon, label, active, count, onClick }) {
  return (
    <button className={`side-item${active ? ' is-active' : ''}`} type="button" onClick={onClick}>
      <Icon /> <span>{label}</span>
      {count != null && <span className="side-item__badge">{count}</span>}
    </button>
  )
}

// ---------------- 放映 + 批注 + 另存 ----------------
function ProjectionViewer({ courseware, onClose, onSaveAnnotated, onProject }) {
  const [page, setPage] = useState(0)
  const [annotate, setAnnotate] = useState(false)
  const [color, setColor] = useState(PEN_COLORS[0])
  const [strokes, setStrokes] = useState([])
  const surfaceRef = useRef(null)
  const drawing = useRef(null)
  const slides = courseware.slides
  const slide = slides[page] || slides[0]

  function pt(e) {
    const r = surfaceRef.current.getBoundingClientRect()
    return { x: Math.round(e.clientX - r.left), y: Math.round(e.clientY - r.top) }
  }
  function down(e) {
    if (!annotate) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const p = pt(e)
    drawing.current = { color, width: 3, d: `M ${p.x} ${p.y}` }
    setStrokes((s) => [...s, drawing.current])
  }
  function move(e) {
    if (!annotate || !drawing.current) return
    const p = pt(e)
    drawing.current.d += ` L ${p.x} ${p.y}`
    setStrokes((s) => [...s.slice(0, -1), { ...drawing.current }])
  }
  function up() { drawing.current = null }
  function changePage(d) { setPage((p) => Math.min(slides.length - 1, Math.max(0, p + d))); setStrokes([]) }

  function saveAs() {
    const r = surfaceRef.current.getBoundingClientRect()
    onSaveAnnotated({
      id: `an-${Date.now()}`,
      title: `${courseware.name} · ${slide.title}`,
      page: page + 1,
      time: new Date().toLocaleString('zh-CN', { hour: '2-digit', minute: '2-digit', month: 'numeric', day: 'numeric' }),
      strokes, w: Math.round(r.width), h: Math.round(r.height),
    })
  }

  return (
    <div className="projector">
      <div className="projector__bar">
        <span className="tag tag--blue"><Presentation size={13} /> 放映中</span>
        <span className="projector__name">{courseware.name}</span>
        <span className="tag"><Lock size={12} /> 原件只读</span>
        <span className="spacer" />
        <div className={`seg`}>
          <button className={annotate ? '' : 'is-active'} onClick={() => setAnnotate(false)}>浏览</button>
          <button className={annotate ? 'is-active' : ''} onClick={() => setAnnotate(true)}><PencilLine size={13} /> 批注</button>
        </div>
        {annotate && (
          <div className="row" style={{ gap: 6 }}>
            {PEN_COLORS.map((c) => (
              <button key={c} className={`pen-dot${color === c ? ' is-on' : ''}`} style={{ background: c }} onClick={() => setColor(c)} aria-label="颜色" />
            ))}
            <button className="btn btn--icon btn--ghost" onClick={() => setStrokes((s) => s.slice(0, -1))} title="撤销"><Undo2 size={15} /></button>
            <button className="btn btn--icon btn--ghost" onClick={() => setStrokes([])} title="清除"><Eraser size={15} /></button>
            <button className="btn btn--tinted" onClick={saveAs} disabled={!strokes.length}><Save size={15} /> 另存</button>
          </div>
        )}
        <button className="btn btn--accent" onClick={onProject}><Tv size={15} /> 投屏</button>
        <button className="btn btn--icon btn--ghost" onClick={onClose} title="退出放映"><X size={16} /></button>
      </div>

      <div className="projector__stage">
        <div className="slide-paper" ref={surfaceRef}>
          <span className="slide-kicker">{slide.kicker}</span>
          <h1 className="slide-title">{slide.title}</h1>
          <div className="slide-lines">
            {slide.lines.map((l, i) => <p key={i}>{l}</p>)}
          </div>
          <svg
            className={`annotate-layer${annotate ? ' is-active' : ''}`}
            onPointerDown={down} onPointerMove={move} onPointerUp={up}
          >
            {strokes.map((st, i) => (
              <path key={i} d={st.d} stroke={st.color} strokeWidth={st.width} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            ))}
          </svg>
        </div>
      </div>

      <div className="projector__pager">
        <button className="btn btn--icon" onClick={() => changePage(-1)} disabled={page === 0}><ChevronLeft size={16} /></button>
        <span className="mono">{page + 1} / {slides.length}</span>
        <button className="btn btn--icon" onClick={() => changePage(1)} disabled={page === slides.length - 1}><ChevronRight size={16} /></button>
      </div>
    </div>
  )
}

// ---------------- 作业讲评（只读派生分析）----------------
function ReviewPanel({ id, onClose, onLecture }) {
  const r = getHomeworkReview(id)
  if (!r) return null
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet review-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="row">
          <div className="col" style={{ gap: 2 }}>
            <div className="mac-h2">{r.name}</div>
            <div className="muted">{r.className} · 提交 {r.submit}/{r.total}</div>
          </div>
          <span className="spacer" />
          <button className="btn btn--icon btn--ghost" onClick={onClose}><X size={16} /></button>
        </div>

        <div className="review-stat">
          <Ring value={r.correctRate} />
          <div className="col" style={{ gap: 6 }}>
            <div className="mac-h3">最薄弱的题</div>
            {r.hardest.map((q) => (
              <div className="row" key={q.id} style={{ gap: 8 }}>
                <span className="tag tag--red">第{q.no}题 {q.accuracy}%</span>
                <span className="muted" style={{ fontSize: 12 }}>{q.kp}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mac-h3" style={{ marginTop: 4 }}>错因聚类</div>
        <div className="col" style={{ gap: 8 }}>
          {r.causes.map((c) => (
            <div className="cause-row" key={c.name}>
              <span className="cause-row__name">{c.name}</span>
              <span className="cause-bar"><span style={{ width: `${c.pct}%` }} /></span>
              <span className="mono cause-row__pct">{c.pct}%</span>
            </div>
          ))}
        </div>

        <button className="btn btn--accent btn--lg" style={{ marginTop: 6 }} onClick={onLecture}>
          <Tv size={16} /> 进入投屏讲评
        </button>
      </div>
    </div>
  )
}

function Ring({ value }) {
  const r = 34
  const c = 2 * Math.PI * r
  return (
    <div className="ring">
      <svg viewBox="0 0 80 80">
        <circle cx="40" cy="40" r={r} className="ring__bg" />
        <circle cx="40" cy="40" r={r} className="ring__fg" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} />
      </svg>
      <div className="ring__txt"><b>{value}%</b><span>正确率</span></div>
    </div>
  )
}
