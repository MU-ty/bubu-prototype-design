import { useMemo, useState } from 'react'
import {
  ChevronLeft, ChevronRight, PencilLine, Undo2, Eraser, MonitorSmartphone,
  Users, Lock, Unlock, RefreshCw, Send,
} from 'lucide-react'
import AppView from '../components/AppView.jsx'
import AnnotateSurface from '../components/AnnotateSurface.jsx'
import { TEXTBOOK_PAGES, TEXTBOOK_META } from '../data/textbook.js'
import { getActiveClass, attendanceOf } from '../data/session.js'
import { emit } from '../lib/bus.js'

const PEN_COLORS = ['#ff453a', '#0a84ff', '#1d1d1f', '#34c759']

export default function Textbook({ onBack }) {
  const cls = getActiveClass()
  const att = attendanceOf(cls.id)
  const [page, setPage] = useState(2)
  const [follow, setFollow] = useState('follow') // follow | free
  const [studentPage, setStudentPage] = useState(2)
  const [annotate, setAnnotate] = useState(false)
  const [color, setColor] = useState(PEN_COLORS[0])
  const [strokesByPage, setStrokesByPage] = useState({})
  const [toast, setToast] = useState('')

  const cur = TEXTBOOK_PAGES[page]
  const studentCur = TEXTBOOK_PAGES[studentPage]
  const strokes = strokesByPage[page] || []

  function flash(msg) {
    setToast(msg)
    window.clearTimeout(flash._t)
    flash._t = window.setTimeout(() => setToast(''), 1700)
  }
  function setStrokes(next) {
    setStrokesByPage((m) => ({ ...m, [page]: next }))
  }
  function goto(i) {
    const next = Math.min(TEXTBOOK_PAGES.length - 1, Math.max(0, i))
    setPage(next)
    if (follow === 'follow') {
      setStudentPage(next)
      emit('textbook:sync-page', { page: TEXTBOOK_PAGES[next].no })
    }
  }
  function syncPage() {
    setStudentPage(page)
    emit('textbook:sync-page', { page: cur.no })
    flash(`已同步学生到第 ${cur.no} 页`)
  }
  function toggleFollow() {
    const mode = follow === 'follow' ? 'free' : 'follow'
    setFollow(mode)
    if (mode === 'follow') { setStudentPage(page); emit('textbook:sync-page', { page: cur.no }) }
    emit('textbook:follow-mode', { mode })
    flash(mode === 'follow' ? '已切换：强制跟随' : '已切换：自由浏览')
  }
  function syncAnnotation() {
    emit('textbook:sync-annotation', { page: cur.no, strokes })
    flash('批注已同步到学生课本')
  }

  return (
    <AppView
      title="电子课本"
      kicker={`${TEXTBOOK_META.unit}`}
      onBack={onBack}
      toolbar={
        <div className="row" style={{ gap: 8 }}>
          <button className="btn" type="button" onClick={toggleFollow}>
            {follow === 'follow' ? <Lock size={15} /> : <Unlock size={15} />}
            {follow === 'follow' ? '强制跟随' : '自由浏览'}
          </button>
          <button className="btn btn--accent" type="button" onClick={syncPage}>
            <RefreshCw size={15} /> 同步学生页
          </button>
        </div>
      }
    >
      <div className="mac-content">
        <div className="mac-toolbar">
          <div className={`seg`}>
            <button className={annotate ? '' : 'is-active'} onClick={() => setAnnotate(false)}>浏览</button>
            <button className={annotate ? 'is-active' : ''} onClick={() => setAnnotate(true)}><PencilLine size={13} /> 批注</button>
          </div>
          {annotate && (
            <div className="row" style={{ gap: 6 }}>
              {PEN_COLORS.map((c) => (
                <button key={c} className={`pen-dot pen-dot--light${color === c ? ' is-on' : ''}`} style={{ background: c }} onClick={() => setColor(c)} aria-label="颜色" />
              ))}
              <button className="btn btn--icon btn--ghost" onClick={() => setStrokes(strokes.slice(0, -1))} title="撤销"><Undo2 size={15} /></button>
              <button className="btn btn--icon btn--ghost" onClick={() => setStrokes([])} title="清除"><Eraser size={15} /></button>
              <button className="btn btn--tinted" onClick={syncAnnotation} disabled={!strokes.length}><Send size={15} /> 同步批注</button>
            </div>
          )}
          <span className="spacer" />
          <span className="muted" style={{ fontSize: 12 }}>{TEXTBOOK_META.press} · {TEXTBOOK_META.grade}</span>
        </div>

        <div className="tb-stage">
          <TextbookPage data={cur}>
            <AnnotateSurface active={annotate} color={color} strokes={strokes} onChange={setStrokes} />
          </TextbookPage>
        </div>

        <div className="tb-pager">
          <button className="btn btn--icon" onClick={() => goto(page - 1)} disabled={page === 0}><ChevronLeft size={16} /></button>
          <div className="tb-thumbs">
            {TEXTBOOK_PAGES.map((p, i) => (
              <button key={p.no} className={`tb-thumb${i === page ? ' is-active' : ''}`} onClick={() => goto(i)}>{p.no}</button>
            ))}
          </div>
          <button className="btn btn--icon" onClick={() => goto(page + 1)} disabled={page === TEXTBOOK_PAGES.length - 1}><ChevronRight size={16} /></button>
        </div>
      </div>

      <aside className="tb-side">
        <div className="tb-side__head">
          <MonitorSmartphone size={16} />
          <span className="mac-h3">学生端预览</span>
        </div>
        <div className="tb-mini">
          <TextbookPage data={studentCur} mini />
          <div className={`tb-mini__badge ${follow === 'follow' ? 'tag--green' : 'tag--orange'} tag`}>
            {follow === 'follow' ? '强制跟随中' : '学生可自由翻页'}
          </div>
        </div>
        <div className="group-list">
          <div className="group-row">
            <Users size={16} />
            <div className="col" style={{ gap: 1 }}>
              <span className="group-row__title">{cls.name}</span>
              <span className="group-row__sub">在线 {att.online}/{att.total}</span>
            </div>
            <span className="spacer" />
            <span className="tag tag--blue">学生在第 {studentCur.no} 页</span>
          </div>
        </div>
        <div className="tb-tip">
          翻页时{follow === 'follow' ? '学生自动跟随' : '学生不受影响'}；点「同步学生页」可强制对齐，点「同步批注」把当前批注下发到学生课本。
        </div>
      </aside>

      <div className={`toast${toast ? ' is-visible' : ''}`}>{toast}</div>
    </AppView>
  )
}

function TextbookPage({ data, mini = false, children }) {
  return (
    <div className={`tb-page${mini ? ' tb-page--mini' : ''}`}>
      <div className="tb-page__header">
        <span>{data.header}</span>
        <span className="tb-page__no">{data.no}</span>
      </div>
      <h2 className="tb-page__title">{data.title}</h2>
      <div className="tb-page__body">
        {data.body.map((t, i) => <p key={i}>{t}</p>)}
      </div>
      {data.example && (
        <div className="tb-example">
          <span className="tb-example__label">{data.example.label}</span>
          <div className="tb-example__content mono">{data.example.content}</div>
          <div className="tb-example__note">{data.example.note}</div>
        </div>
      )}
      {children}
    </div>
  )
}
