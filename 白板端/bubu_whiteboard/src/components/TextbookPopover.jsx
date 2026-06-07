import { useEffect, useMemo, useRef, useState } from 'react'
import {
  BookOpenText,
  X,
  Tablet,
  Wifi,
  Cloud,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Lock,
  RectangleVertical,
} from 'lucide-react'
import { textbookData } from '../data/whiteboardModel.js'

const assetByTone = {
  red: { id: 'g5-up-yuwen', pageCount: 133, bodyStart: 5, bodyCount: 128 },
  blue: { id: 'g5-up-shuxue', pageCount: 124, bodyStart: 5, bodyCount: 119 },
  purple: { id: 'g5-up-yingyu-pep', pageCount: 86, bodyStart: 5, bodyCount: 81 },
  orange: { id: 'g5-up-daode', pageCount: 98, bodyStart: 3, bodyCount: 95 },
  green: { id: 'g5-up-kexue', pageCount: 70, bodyStart: 3, bodyCount: 67 },
  pink: { id: 'g5-up-meishu', pageCount: 51, bodyStart: 5, bodyCount: 46 },
  cyan: { id: 'g5-up-yinyue-jianpu', pageCount: 75, bodyStart: 5, bodyCount: 70 },
  teal: { id: 'g5-full-xinxikeji', pageCount: 49, bodyStart: 1, bodyCount: 48 },
}

const SUBJECT_PAGE_DEFAULTS = {
  语文: 28,
  数学: 45,
  英语: 30,
  道德与法治: 86,
  科学: 72,
  美术: 60,
  音乐: 48,
  学生读本: 28,
}

function assetForBook(book) {
  return assetByTone[book?.tone] ?? assetByTone.blue
}

function textbookPageUrl(book, pageIndex) {
  const asset = assetForBook(book)
  const page = Math.min(Math.max(pageIndex, 0), asset.pageCount - 1)
  const base = import.meta.env.BASE_URL || '/'
  return `${base}textbook_assets/textbook_pages/${asset.id}_page_${String(page + 1).padStart(3, '0')}.webp`
}

function clampBodyPage(book, bodyPage) {
  const asset = assetForBook(book)
  const fallback = SUBJECT_PAGE_DEFAULTS[book?.subject] ?? 1
  const rawPage = Number(bodyPage || fallback)
  return Math.min(Math.max(rawPage, 1), asset.bodyCount)
}

function pageMeta(book, bodyPage, singlePageMode) {
  const asset = assetForBook(book)
  const safeBodyPage = clampBodyPage(book, bodyPage)
  const page = asset.bodyStart + safeBodyPage - 1
  const spreadLeft = page <= 0 ? 0 : page % 2 === 0 ? Math.max(1, page - 1) : page
  const spreadRight = Math.min(spreadLeft + 1, asset.pageCount - 1)
  const visiblePages = singlePageMode ? [page] : spreadLeft === spreadRight ? [spreadLeft] : [spreadLeft, spreadRight]
  return { asset, bodyPage: safeBodyPage, page, spreadLeft, spreadRight, visiblePages }
}

function pageLabel(asset, page) {
  const bodyPage = page - asset.bodyStart + 1
  if (bodyPage >= 1) return String(bodyPage)
  if (page === 0) return '封面'
  return `前${page + 1}`
}

function pageRangeLabel(asset, visiblePages) {
  if (!visiblePages.length) return '0 / 0'
  const labels = visiblePages.map((visiblePage) => pageLabel(asset, visiblePage))
  const range = labels.length === 1 ? labels[0] : `${labels[0]}-${labels[labels.length - 1]}`
  return `${range} / 正文 ${asset.bodyCount} 页`
}

function lazyThumbWindow(asset, currentPage) {
  const bodyPage = currentPage - asset.bodyStart + 1
  const center = Math.min(Math.max(bodyPage, 1), asset.bodyCount)
  const from = Math.max(1, center - 5)
  const to = Math.min(asset.bodyCount, center + 6)
  return Array.from({ length: to - from + 1 }, (_, index) => asset.bodyStart + from + index - 1)
}

export default function TextbookPopover({ data = textbookData, uiState = {}, callbacks = {} }) {
  const d = { ...textbookData, ...data }
  const activeSubject = uiState.activeSubject ?? d.activeSubject ?? '数学'
  const pageIndex = uiState.pageIndex ?? d.pageIndex ?? 45
  const followMode = uiState.followMode ?? 'force'
  const annotationSync = uiState.annotationSync ?? true
  const [readerSubject, setReaderSubject] = useState(null)
  const [singlePageMode, setSinglePageMode] = useState(false)
  const [thumbnailExpanded, setThumbnailExpanded] = useState(false)
  const [zoom, setZoom] = useState(1)
  const preloadRef = useRef(new Set())

  const activeBook = useMemo(() => (
    d.books.find((book) => book.subject === (readerSubject ?? activeSubject))
      ?? d.books.find((book) => book.active)
      ?? d.books[0]
  ), [activeSubject, d.books, readerSubject])

  const reading = Boolean(readerSubject)
  const { asset, bodyPage, page, visiblePages } = pageMeta(activeBook, pageIndex, singlePageMode)
  const thumbPages = useMemo(() => lazyThumbWindow(asset, page), [asset, page])

  useEffect(() => {
    if (!reading) return
    const pagesToPreload = [page - 2, page - 1, page, page + 1, page + 2, page + 3]
      .filter((candidate) => candidate >= 0 && candidate < asset.pageCount)
    pagesToPreload.forEach((candidate) => {
      const url = textbookPageUrl(activeBook, candidate)
      if (preloadRef.current.has(url)) return
      preloadRef.current.add(url)
      const image = new Image()
      image.decoding = 'async'
      image.src = url
    })
  }, [activeBook, asset.pageCount, page, reading])

  const openBook = (book) => {
    callbacks.onBookSelect?.(book.subject)
    setReaderSubject(book.subject)
    setSinglePageMode(false)
    setThumbnailExpanded(false)
    setZoom(1)
  }

  const closeReader = () => {
    setReaderSubject(null)
    setSinglePageMode(false)
    setThumbnailExpanded(false)
    setZoom(1)
  }

  const changeSubject = (subject) => {
    callbacks.onChangeSubject?.(subject)
    setReaderSubject(null)
  }

  const jumpToBookPage = (pageNumber) => {
    callbacks.onSetPage?.(pageNumber)
  }

  const handleWheel = (event) => {
    if (!reading || !event.ctrlKey) return
    event.preventDefault()
    setZoom((value) => Math.min(2.5, Math.max(1, value + (event.deltaY < 0 ? 0.12 : -0.12))))
  }

  const resetZoom = () => setZoom(1)

  return (
    <div
      className={`wb-popover wb-popover--cloud wb-textbook ${reading ? 'is-reading' : 'is-shelf'}`}
      data-panel="textbook-reader"
      data-page-index={pageIndex}
      data-follow-mode={followMode}
      data-annotation-readonly="true"
      data-annotation-sync={String(annotationSync)}
      onWheel={handleWheel}
    >
      {!reading ? (
        <>
          <header className="wb-cloud-head">
            <span className="wb-cloud-ico wb-tb-ico"><BookOpenText aria-hidden="true" /></span>
            <div className="wb-cloud-title">
              <strong>电子课本</strong>
              <small>{d.classInfo}</small>
            </div>
            <div className="wb-cloud-status">
              <span><Tablet aria-hidden="true" /> 平板已连接</span>
              <span><Wifi aria-hidden="true" /> 网络良好</span>
              <span><Cloud aria-hidden="true" /> 云同步完成</span>
              <button type="button" className="wb-tb-schedule" data-action="openSchedule" onClick={() => callbacks.onOpenSchedule?.()}><CalendarDays aria-hidden="true" /> 课表</button>
              <button type="button" className="wb-pop-close" data-action="closeTextbook" onClick={() => callbacks.onClose?.()}><X aria-hidden="true" /></button>
            </div>
          </header>

          <div className="wb-tb-tabs">
            {d.tabs.map((tab, index) => (
              <button
                key={tab.label}
                type="button"
                className={tab.label === activeSubject ? 'is-active' : index === 0 && activeSubject === tab.label ? 'is-all' : ''}
                data-action="changeSubject"
                data-subject={tab.label}
                onClick={() => changeSubject(tab.label)}
              >
                {tab.label} <b>{tab.n}</b>
              </button>
            ))}
          </div>
        </>
      ) : null}

      <div className="wb-tb-body">
        {!reading ? (
          <div className="wb-tb-shelf">
            {d.books.map((book) => (
              <button
                key={book.subject}
                type="button"
                className={`wb-tb-book ${book.subject === activeSubject || book.active ? 'is-active' : ''}`}
                data-action="openTextbook"
                data-subject={book.subject}
                onClick={() => openBook(book)}
              >
                <div className={`wb-tb-cover tone-${book.tone}`}>
                  {book.cover ? <img src={book.cover} alt={book.subject} loading="lazy" decoding="async" /> : <span>{book.subject}</span>}
                </div>
                <strong>{book.subject}</strong>
                <small>{book.press}</small>
                <em className={book.subject === activeSubject || book.active ? 'is-active' : ''}>{book.read}</em>
              </button>
            ))}
          </div>
        ) : (
          <div className="wb-tb-reader" data-reader-mode={singlePageMode ? 'single' : 'double'} data-zoom={zoom.toFixed(2)}>
            <div className="wb-tb-reader-head">
              <button type="button" className="wb-tb-back" onClick={closeReader}>
                <ChevronLeft aria-hidden="true" /><BookOpenText aria-hidden="true" /> 电子课本
              </button>
              <div className="wb-tb-reader-book">
                <span className="wb-tb-live-dot" />
                <strong>{activeBook.subject} · {activeBook.press}</strong>
                <small>{pageRangeLabel(asset, visiblePages)}</small>
              </div>
              <span className="wb-tb-sync-chip">课堂同步 · 老师讲到 {bodyPage}</span>
              <div className="wb-tb-reader-tools">
                <div className="wb-tb-mode-toggle" role="group" aria-label="阅读模式">
                  <button type="button" className={!singlePageMode ? 'is-active' : ''} onClick={() => setSinglePageMode(false)}><BookOpenText aria-hidden="true" /> 双页</button>
                  <button type="button" className={singlePageMode ? 'is-active' : ''} onClick={() => setSinglePageMode(true)}><RectangleVertical aria-hidden="true" /> 单页</button>
                </div>
                {zoom > 1.01 ? <button type="button" className="wb-tb-zoom-reset" onClick={resetZoom}>还原</button> : null}
                <span><Tablet aria-hidden="true" /> 平板已连接</span>
                <span><Cloud aria-hidden="true" /> 云同步完成</span>
              </div>
            </div>

            <div className="wb-tb-pages" aria-label="课本阅读">
              <div className="wb-tb-page-spread" style={{ transform: `scale(${zoom})` }}>
                {visiblePages.map((visiblePage) => (
                  <figure key={visiblePage} className="wb-tb-page">
                    <img
                      src={textbookPageUrl(activeBook, visiblePage)}
                      alt={`${activeBook.subject} 第 ${pageLabel(asset, visiblePage)} 页`}
                      decoding="async"
                    />
                    <figcaption>第 {pageLabel(asset, visiblePage)} 页</figcaption>
                  </figure>
                ))}
              </div>
            </div>

            <button type="button" className="wb-tb-pgbtn wb-tb-prev" data-action="prevPage" onClick={() => callbacks.onPrevPage?.()}><ChevronLeft aria-hidden="true" /><span>上一页</span></button>
            <button type="button" className="wb-tb-pgbtn wb-tb-next" data-action="nextPage" onClick={() => callbacks.onNextPage?.()}><ChevronRight aria-hidden="true" /><span>下一页</span></button>

            <div className={`wb-tb-thumbs ${thumbnailExpanded ? 'is-expanded' : ''}`} aria-label="课本缩略页">
              <button type="button" className="wb-tb-thumb-toggle" onClick={() => setThumbnailExpanded((value) => !value)}>
                {thumbnailExpanded ? '下滑收起预览' : '上滑预览页面'}
                <b>{pageRangeLabel(asset, visiblePages)}</b>
              </button>
              {thumbnailExpanded ? (
                <div className="wb-tb-thumb-strip" data-virtualized="true">
                  {thumbPages[0] > asset.bodyStart ? <span className="wb-tb-thumb-more">...</span> : null}
                  {thumbPages.map((thumbPage) => (
                    <button
                      key={thumbPage}
                      type="button"
                      className={visiblePages.includes(thumbPage) ? 'is-active' : ''}
                      onClick={() => jumpToBookPage(thumbPage - asset.bodyStart + 1)}
                    >
                      <img src={textbookPageUrl(activeBook, thumbPage)} alt="" loading="lazy" decoding="async" />
                      <span>{pageLabel(asset, thumbPage)}</span>
                    </button>
                  ))}
                  {thumbPages[thumbPages.length - 1] < asset.bodyStart + asset.bodyCount - 1 ? <span className="wb-tb-thumb-more">...</span> : null}
                </div>
              ) : null}
            </div>

            <div className="wb-tb-controls">
              <button type="button" className={uiState.lastSyncState === 'synced' ? 'is-active' : ''} onClick={() => callbacks.onReaderAction?.('syncStudents')}>同步学生页</button>
              <button type="button" className={annotationSync ? 'is-active' : ''} onClick={() => callbacks.onReaderAction?.('annotationSync')}>批注同步</button>
              <button type="button" className={followMode === 'force' ? 'is-active' : ''} onClick={() => callbacks.onReaderAction?.('forceFollow')}>强制跟随</button>
              <button type="button" className={followMode === 'free' ? 'is-active' : ''} onClick={() => callbacks.onReaderAction?.('freeBrowse')}>自由浏览</button>
            </div>
          </div>
        )}
      </div>

      {!reading ? (
        <footer className="wb-tb-foot">
          <span><BookOpenText aria-hidden="true" /> 最近阅读：{d.footer.recent}</span>
          <span className="wb-tb-foot-right"><CircleCheck aria-hidden="true" /> {d.footer.sync} · <Lock aria-hidden="true" /> {d.footer.readonly}</span>
        </footer>
      ) : null}
    </div>
  )
}
