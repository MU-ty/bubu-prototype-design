import { useMemo, useState } from 'react'
import {
  BookOpen, Search, ChevronLeft, ChevronRight, PencilLine, Undo2, Eraser,
  MonitorSmartphone, Users, Lock, Unlock, RefreshCw, Send, Library, Columns2,
  Maximize2,
} from 'lucide-react'
import AppView from '../components/AppView.jsx'
import AnnotateSurface from '../components/AnnotateSurface.jsx'
import {
  TEXTBOOK_CATALOG, TEXTBOOK_META, TEXTBOOK_SUBJECTS, assetUrl, getTextbooksBySubject,
  initialPageForBook, pageDisplayLabel, pageRangeLabel,
} from '../data/textbook.js'
import { getActiveClass, attendanceOf } from '../data/session.js'
import { emit } from '../lib/bus.js'

const PEN_COLORS = ['#e54d42', '#2c6bff', '#23c06b', '#f5943a', '#9d5af5']
const DEFAULT_BOOK_ID = 'g5-up-shuxue'

function clampPage(book, pageIndex) {
  if (!book?.pageCount) return 0
  return Math.min(book.pageCount - 1, Math.max(0, pageIndex))
}

function spreadStartForPage(pageIndex) {
  if (pageIndex <= 0) return 0
  return pageIndex % 2 === 0 ? Math.max(1, pageIndex - 1) : pageIndex
}

function visiblePageIndexes(book, pageIndex, mode) {
  if (!book?.pageCount) return []
  const start = mode === 'single' ? clampPage(book, pageIndex) : spreadStartForPage(clampPage(book, pageIndex))
  if (mode === 'single' || start === 0 || start + 1 >= book.pageCount) return [start]
  return [start, start + 1]
}

function inkKey(bookId, pageIndex) {
  return `${bookId}:${pageIndex}`
}

export default function Textbook({ onBack }) {
  const cls = getActiveClass()
  const att = attendanceOf(cls.id)
  const defaultBook = TEXTBOOK_CATALOG.find((book) => book.id === DEFAULT_BOOK_ID) || TEXTBOOK_CATALOG[0]

  const [subject, setSubject] = useState('全部')
  const [query, setQuery] = useState('')
  const [bookId, setBookId] = useState(defaultBook.id)
  const [pageByBook, setPageByBook] = useState(() => ({ [defaultBook.id]: initialPageForBook(defaultBook) }))
  const [studentPageByBook, setStudentPageByBook] = useState(() => ({ [defaultBook.id]: initialPageForBook(defaultBook) }))
  const [mode, setMode] = useState('spread')
  const [follow, setFollow] = useState('follow')
  const [annotate, setAnnotate] = useState(false)
  const [color, setColor] = useState(PEN_COLORS[1])
  const [strokesByPage, setStrokesByPage] = useState({})
  const [focusedPage, setFocusedPage] = useState(initialPageForBook(defaultBook))
  const [toast, setToast] = useState('')

  const book = TEXTBOOK_CATALOG.find((item) => item.id === bookId) || defaultBook
  const currentPage = pageByBook[book.id] ?? initialPageForBook(book)
  const studentPage = studentPageByBook[book.id] ?? currentPage
  const visiblePages = visiblePageIndexes(book, currentPage, mode)
  const studentPages = visiblePageIndexes(book, studentPage, 'single')
  const activeInkPage = visiblePages.includes(focusedPage) ? focusedPage : visiblePages[0]
  const hasVisibleStrokes = visiblePages.some((pageIndex) => (strokesByPage[inkKey(book.id, pageIndex)] || []).length)

  const visibleBooks = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return getTextbooksBySubject(subject).filter((item) => {
      if (!needle) return true
      return `${item.displayName} ${item.edition} ${item.subject}`.toLowerCase().includes(needle)
    })
  }, [subject, query])

  function flash(msg) {
    setToast(msg)
    window.clearTimeout(flash._t)
    flash._t = window.setTimeout(() => setToast(''), 1700)
  }

  function setBookPage(nextBook, nextPage, syncStudent = follow === 'follow') {
    const pageIndex = mode === 'single' ? clampPage(nextBook, nextPage) : spreadStartForPage(clampPage(nextBook, nextPage))
    setPageByBook((pages) => ({ ...pages, [nextBook.id]: pageIndex }))
    setFocusedPage(clampPage(nextBook, nextPage))
    if (syncStudent) {
      setStudentPageByBook((pages) => ({ ...pages, [nextBook.id]: pageIndex }))
      emit('textbook:sync-page', { bookId: nextBook.id, pageIndex, page: pageDisplayLabel(nextBook, pageIndex) })
    }
  }

  function pickSubject(nextSubject) {
    setSubject(nextSubject)
    const books = getTextbooksBySubject(nextSubject)
    if (books.length && !books.some((item) => item.id === book.id)) {
      pickBook(books[0])
    }
  }

  function pickBook(nextBook) {
    const nextPage = pageByBook[nextBook.id] ?? initialPageForBook(nextBook)
    setBookId(nextBook.id)
    setFocusedPage(nextPage)
    if (follow === 'follow') {
      setStudentPageByBook((pages) => ({ ...pages, [nextBook.id]: nextPage }))
      emit('textbook:sync-page', { bookId: nextBook.id, pageIndex: nextPage, page: pageDisplayLabel(nextBook, nextPage) })
    }
  }

  function turn(delta) {
    const step = mode === 'single' ? 1 : 2
    setBookPage(book, currentPage + delta * step)
  }

  function changeMode(nextMode) {
    if (nextMode === mode) return
    setMode(nextMode)
    const nextPage = nextMode === 'single' ? focusedPage : spreadStartForPage(focusedPage)
    setPageByBook((pages) => ({ ...pages, [book.id]: clampPage(book, nextPage) }))
  }

  function syncPage() {
    setStudentPageByBook((pages) => ({ ...pages, [book.id]: currentPage }))
    emit('textbook:sync-page', { bookId: book.id, pageIndex: currentPage, page: pageRangeLabel(book, visiblePages) })
    flash(`已同步学生到 ${pageRangeLabel(book, visiblePages)}`)
  }

  function toggleFollow() {
    const next = follow === 'follow' ? 'free' : 'follow'
    setFollow(next)
    if (next === 'follow') {
      setStudentPageByBook((pages) => ({ ...pages, [book.id]: currentPage }))
      emit('textbook:sync-page', { bookId: book.id, pageIndex: currentPage, page: pageRangeLabel(book, visiblePages) })
    }
    emit('textbook:follow-mode', { mode: next })
    flash(next === 'follow' ? '已切换：学生跟随白板翻页' : '已切换：学生可自由翻页')
  }

  function strokesFor(pageIndex) {
    return strokesByPage[inkKey(book.id, pageIndex)] || []
  }

  function updateStrokes(pageIndex, nextStrokes) {
    setFocusedPage(pageIndex)
    setStrokesByPage((map) => ({ ...map, [inkKey(book.id, pageIndex)]: nextStrokes }))
  }

  function undoStroke() {
    const key = inkKey(book.id, activeInkPage)
    setStrokesByPage((map) => ({ ...map, [key]: (map[key] || []).slice(0, -1) }))
  }

  function clearStroke() {
    setStrokesByPage((map) => ({ ...map, [inkKey(book.id, activeInkPage)]: [] }))
  }

  function syncAnnotation() {
    emit('textbook:sync-annotation', {
      bookId: book.id,
      pages: visiblePages.map((pageIndex) => ({
        pageIndex,
        page: pageDisplayLabel(book, pageIndex),
        strokes: strokesFor(pageIndex),
      })),
    })
    flash('批注已同步到学生课本')
  }

  return (
    <AppView
      title="电子课本"
      kicker={TEXTBOOK_META.unit}
      onBack={onBack}
      toolbar={
        <div className="row" style={{ gap: 8 }}>
          <button className="btn" type="button" onClick={toggleFollow}>
            {follow === 'follow' ? <Lock size={15} /> : <Unlock size={15} />}
            {follow === 'follow' ? '跟随' : '自由'}
          </button>
          <button className="btn btn--accent" type="button" onClick={syncPage}>
            <RefreshCw size={15} /> 同步学生页
          </button>
        </div>
      }
    >
      <div className="tb-workspace">
        <aside className="tb-library">
          <div className="tb-library__head">
            <Library size={17} />
            <span>教材库</span>
            <b>{TEXTBOOK_CATALOG.length}</b>
          </div>
          <label className="tb-search">
            <Search size={14} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索教材" />
          </label>
          <div className="tb-subjects" aria-label="学科筛选">
            {TEXTBOOK_SUBJECTS.map((item) => (
              <button key={item} className={subject === item ? 'is-active' : ''} type="button" onClick={() => pickSubject(item)}>
                {item}
              </button>
            ))}
          </div>
          <div className="tb-book-list">
            {visibleBooks.map((item) => (
              <button
                key={item.id}
                className={`tb-book${item.id === book.id ? ' is-active' : ''}`}
                type="button"
                onClick={() => pickBook(item)}
              >
                <span className="tb-book__cover" style={{ '--book-color': item.color }}>
                  <img src={assetUrl(item.coverAsset)} alt="" loading="lazy" draggable="false" />
                </span>
                <span className="tb-book__main">
                  <b>{item.displayName}</b>
                  <em>{item.pageCount} 张 · 正文 {item.bodyPageCount} 页</em>
                </span>
              </button>
            ))}
          </div>
        </aside>

        <main className="tb-reader">
          <div className="tb-reader__toolbar">
            <div className="tb-reader__title">
              <span className="tag tag--blue">{book.subject}</span>
              <div>
                <b>{book.displayName}</b>
                <span>{book.edition} · {pageRangeLabel(book, visiblePages)}</span>
              </div>
            </div>
            <div className="seg" aria-label="阅读模式">
              <button className={mode === 'spread' ? 'is-active' : ''} type="button" onClick={() => changeMode('spread')}>
                <Columns2 size={13} /> 双页
              </button>
              <button className={mode === 'single' ? 'is-active' : ''} type="button" onClick={() => changeMode('single')}>
                <Maximize2 size={13} /> 单页
              </button>
            </div>
            <div className="seg" aria-label="批注模式">
              <button className={annotate ? '' : 'is-active'} type="button" onClick={() => setAnnotate(false)}>浏览</button>
              <button className={annotate ? 'is-active' : ''} type="button" onClick={() => setAnnotate(true)}><PencilLine size={13} /> 批注</button>
            </div>
            {annotate && (
              <div className="tb-ink-tools">
                {PEN_COLORS.map((item) => (
                  <button
                    key={item}
                    className={`pen-dot pen-dot--light${color === item ? ' is-on' : ''}`}
                    style={{ background: item }}
                    type="button"
                    onClick={() => setColor(item)}
                    aria-label="颜色"
                  />
                ))}
                <button className="btn btn--icon btn--ghost" type="button" onClick={undoStroke} disabled={!strokesFor(activeInkPage).length} title="撤销">
                  <Undo2 size={15} />
                </button>
                <button className="btn btn--icon btn--ghost" type="button" onClick={clearStroke} disabled={!strokesFor(activeInkPage).length} title="清除">
                  <Eraser size={15} />
                </button>
                <button className="btn btn--tinted" type="button" onClick={syncAnnotation} disabled={!hasVisibleStrokes}>
                  <Send size={15} /> 同步批注
                </button>
              </div>
            )}
          </div>

          <div className="tb-reader__stage">
            <button className="tb-turn tb-turn--left" type="button" onClick={() => turn(-1)} disabled={currentPage <= 0} aria-label="上一页">
              <ChevronLeft size={24} />
            </button>
            <div className={`tb-spread${mode === 'single' ? ' tb-spread--single' : ''}`}>
              {visiblePages.map((pageIndex) => (
                <TextbookImagePage
                  key={`${book.id}-${pageIndex}`}
                  book={book}
                  pageIndex={pageIndex}
                  active={focusedPage === pageIndex}
                  annotate={annotate}
                  color={color}
                  strokes={strokesFor(pageIndex)}
                  onFocus={() => setFocusedPage(pageIndex)}
                  onStrokesChange={(next) => updateStrokes(pageIndex, next)}
                />
              ))}
            </div>
            <button className="tb-turn tb-turn--right" type="button" onClick={() => turn(1)} disabled={currentPage >= book.pageCount - 1} aria-label="下一页">
              <ChevronRight size={24} />
            </button>
          </div>

          <div className="tb-strip">
            <button className="btn btn--icon" type="button" onClick={() => turn(-1)} disabled={currentPage <= 0} aria-label="上一页">
              <ChevronLeft size={16} />
            </button>
            <div className="tb-thumb-list">
              {book.pageAssets.map((asset, pageIndex) => (
                <button
                  key={asset}
                  className={`tb-page-thumb${visiblePages.includes(pageIndex) ? ' is-active' : ''}`}
                  type="button"
                  onClick={() => setBookPage(book, pageIndex)}
                  title={pageDisplayLabel(book, pageIndex)}
                >
                  <img src={assetUrl(asset)} alt="" loading="lazy" draggable="false" />
                  <span>{pageDisplayLabel(book, pageIndex, true)}</span>
                </button>
              ))}
            </div>
            <button className="btn btn--icon" type="button" onClick={() => turn(1)} disabled={currentPage >= book.pageCount - 1} aria-label="下一页">
              <ChevronRight size={16} />
            </button>
          </div>
        </main>

        <aside className="tb-side">
          <div className="tb-side__head">
            <MonitorSmartphone size={16} />
            <span className="mac-h3">学生端预览</span>
          </div>
          <div className="tb-mini">
            {studentPages.map((pageIndex) => (
              <img key={pageIndex} src={assetUrl(book.pageAssets[pageIndex])} alt="" draggable="false" />
            ))}
            <div className={`tb-mini__badge ${follow === 'follow' ? 'tag--green' : 'tag--orange'} tag`}>
              {follow === 'follow' ? '跟随中' : '自由翻页'}
            </div>
          </div>
          <div className="group-list">
            <div className="group-row">
              <Users size={16} />
              <div className="col" style={{ gap: 1 }}>
                <span className="group-row__title">{cls.name}</span>
                <span className="group-row__sub">在线 {att.online}/{att.total}</span>
              </div>
            </div>
            <div className="group-row">
              <BookOpen size={16} />
              <div className="col" style={{ gap: 1 }}>
                <span className="group-row__title">学生当前页</span>
                <span className="group-row__sub">{pageDisplayLabel(book, studentPage)}</span>
              </div>
            </div>
          </div>
          <div className="tb-side__actions">
            <button className="btn btn--accent" type="button" onClick={syncPage}>
              <RefreshCw size={15} /> 对齐学生
            </button>
            <button className="btn btn--tinted" type="button" onClick={syncAnnotation} disabled={!hasVisibleStrokes}>
              <Send size={15} /> 下发批注
            </button>
          </div>
        </aside>
      </div>

      <div className={`toast${toast ? ' is-visible' : ''}`}>{toast}</div>
    </AppView>
  )
}

function TextbookImagePage({ book, pageIndex, active, annotate, color, strokes, onFocus, onStrokesChange }) {
  return (
    <figure className={`tb-page-frame${active ? ' is-focused' : ''}`} onPointerDown={onFocus}>
      <div className="tb-page-frame__image">
        <img src={assetUrl(book.pageAssets[pageIndex])} alt={`${book.displayName} ${pageDisplayLabel(book, pageIndex)}`} draggable="false" />
        <AnnotateSurface active={annotate} color={color} width={3.5} strokes={strokes} onChange={onStrokesChange} className="tb-annotation" />
      </div>
      <figcaption>{pageDisplayLabel(book, pageIndex)}</figcaption>
    </figure>
  )
}
