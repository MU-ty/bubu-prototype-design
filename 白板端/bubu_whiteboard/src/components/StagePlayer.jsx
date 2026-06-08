import { useRef, useState, useEffect } from 'react'
import { Upload, Ellipsis, Maximize2, Minimize2, List, MoveHorizontal, ChevronLeft, ChevronRight, LogOut, X, Loader2, CheckCircle2, AlertTriangle } from 'lucide-react'
import { courseContext, slideContent } from '../data/whiteboardModel.js'
import FloatingBall from './FloatingBall.jsx'
import { importFile } from '../lib/importEngine.js'
import { getCoursewarePage, setCoursewarePage } from '../lib/coursewareDemo.js'

// 课件幻灯底图（图三非全屏 / 图一全屏 共用同一渲染，确保「全屏=非全屏的全屏态」）
function CoursewareSlide({ thoughtShift = false }) {
  const s = slideContent
  return (
    <div className="wb-slide">
      <div className="wb-example-row">
        <span className="wb-example-tag">{s.exampleTag}</span>
        <span className="wb-example-title">{s.title}</span>
      </div>

      <div className="wb-solve">
        <span className="wb-solve-label">解：</span>
        <div className="wb-solve-steps">
          {s.steps.map((step, i) => (
            <span key={i} className="wb-solve-step">{step}</span>
          ))}
        </div>
      </div>

      <div className="wb-axis-label">{s.axisLabel}</div>
      <div className="wb-axis">
        <div className="wb-axis-line" />
        <div className="wb-axis-ray" style={{ left: `${((s.axisDotValue + 5) / 10) * 100}%` }} />
        <div className="wb-axis-dot" style={{ left: `${((s.axisDotValue + 5) / 10) * 100}%` }} />
        <div className="wb-axis-ticks">
          {s.axisTicks.map((t) => (
            <span key={t} className="wb-axis-tick">{t}</span>
          ))}
        </div>
      </div>

      <div className="wb-solution">
        <span>解集：</span>
        <span className="wb-solution-value">{s.solution}</span>
      </div>

      <aside className={`wb-thought ${thoughtShift ? 'wb-thought--shift' : ''}`}>
        <strong>{s.thoughtTitle}</strong>
        {s.thoughts.map((t, i) => (
          <p key={i}>{t}</p>
        ))}
      </aside>
    </div>
  )
}

// 主授课页底图 = 课件播放器（图三）。所有边栏态/球态共用。children 作为叠加层（边栏/球/弹窗）。
// chrome=false 用于悬浮球展开态（A01-A07）：隐藏底部工具栏与常驻小球，画布更干净。
// blank=true 用于 W01 专注态：不渲染底层课件，避免课堂互动看板露出旧白板内容。
// P1-A：底栏改为「导入新课件 + 更多(MOCK)」，新增「全屏放映」→ 全屏态(图一) 与非全屏(图三) 同源。
export default function StagePlayer({ children, ballCollapsed = false, chrome = true, blank = false, thoughtShift = false, showBall = true, ballSlot = null, onCoursewareNext = null, externalDeck = null }) {
  const { subjectTag, breadcrumb, clock } = courseContext
  const [cwPage, setCwPage] = useState(getCoursewarePage())
  const [fullscreen, setFullscreen] = useState(false)
  const [importedDeck, setImportedDeck] = useState(null) // 已导入课件 { name, pageCount, pages:[{dataUrl,w,h}] }
  const deck = externalDeck ?? importedDeck
  const [pageIdx, setPageIdx] = useState(0)
  const [importPhase, setImportPhase] = useState('idle') // idle | working | done | error
  const [importPct, setImportPct] = useState(0)
  const [importMsg, setImportMsg] = useState('')
  const [importErr, setImportErr] = useState('')
  const fileRef = useRef(null)
  useEffect(() => { setPageIdx(0) }, [externalDeck])

  // 真实导入：PDF 直接 pdf.js 渲染；Office 走 Node+LibreOffice 旁路服务转 PDF 再渲染。
  const pickFile = () => fileRef.current?.click()
  const onFileChange = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setImportPhase('working')
    setImportPct(0)
    setImportErr('')
    setImportMsg('读取文件…')
    try {
      const result = await importFile(file, {
        onStage: (_stage, detail) => setImportMsg(detail || ''),
        onProgress: (i, t) => setImportPct(t ? Math.round((i / t) * 100) : 0),
      })
      setImportedDeck(result)
      setPageIdx(0)
      setImportPhase('done')
    } catch (err) {
      const hint = err?.code === 'NO_SERVER'
        ? '未连上转换服务：请先运行 npm run convert（需本机 LibreOffice）。PDF 文件可直接导入。'
        : err?.code === 'NO_LIBREOFFICE'
          ? '转换服务未找到 LibreOffice，请检查安装路径或设置 SOFFICE_PATH。'
          : (err?.message || '导入失败')
      setImportErr(hint)
      setImportPhase('error')
    }
  }
  const closeImport = () => {
    setImportPhase('idle')
    setImportPct(0)
    setImportErr('')
  }
  const hasDeck = Boolean(deck && deck.pages?.length)
  // 翻页：已导入课件翻页图；否则默认课件页码（第12页下一页 → 随堂练互动页 W01P）
  const onPagerNav = (delta) => {
    if (hasDeck) {
      setPageIdx((prev) => Math.min(deck.pageCount - 1, Math.max(0, prev + delta)))
      return
    }
    if (delta > 0 && cwPage === 12 && onCoursewareNext) {
      onCoursewareNext()
      return
    }
    const next = Math.max(1, Math.min(45, cwPage + delta))
    setCwPage(next)
    setCoursewarePage(next)
  }
  const pageLabel = hasDeck ? `${pageIdx + 1} / ${deck.pageCount}` : `${cwPage} / 45`
  const currentPageUrl = hasDeck ? deck.pages[Math.min(pageIdx, deck.pages.length - 1)]?.dataUrl : null

  return (
    <div className={`wb-stage ${chrome ? '' : 'wb-stage--clean'} ${fullscreen ? 'wb-stage--present' : ''}`}>
      {!blank && (
        <header className="wb-topbar">
          <div className="wb-topbar-left">
            <span className="wb-subject-tag">{subjectTag}</span>
            <span className="wb-breadcrumb">{breadcrumb}</span>
          </div>
          <span className="wb-clock">{clock}</span>
        </header>
      )}

      {!blank && (
        <div className="wb-canvas">
          {hasDeck
            ? <img className="wb-imported-page" src={currentPageUrl} alt={`${deck.name} 第 ${pageIdx + 1} 页`} />
            : <CoursewareSlide thoughtShift={thoughtShift} />}
        </div>
      )}

      {chrome && (
        <div className="wb-bottom">
          <div className="wb-courseware-actions">
            <button type="button" className="wb-cw-import" onClick={pickFile}>
              <Upload aria-hidden="true" /> 导入新课件
            </button>
            <button type="button" className="wb-cw-more">
              <Ellipsis aria-hidden="true" /> 更多
            </button>
            {hasDeck ? <span className="wb-cw-name" title={deck.name}>{deck.name}</span> : null}
          </div>

          <div className="wb-bottom-right">
            <div className="wb-pager">
              <button type="button" aria-label="上一页" onClick={() => onPagerNav(-1)}><ChevronLeft aria-hidden="true" /></button>
              <span>{pageLabel}</span>
              <button type="button" aria-label="下一页" onClick={() => onPagerNav(1)}><ChevronRight aria-hidden="true" /></button>
            </div>
            <button type="button" className="wb-present-btn" onClick={() => setFullscreen(true)}>
              <Maximize2 aria-hidden="true" /> 全屏放映
            </button>
            <button type="button" className="wb-end-class">
              <LogOut aria-hidden="true" /> 结束授课
            </button>
          </div>
        </div>
      )}

      <input
        ref={fileRef}
        type="file"
        accept=".pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx"
        style={{ display: 'none' }}
        onChange={onFileChange}
      />

      {chrome && showBall && (ballSlot ?? <FloatingBall collapsed={ballCollapsed} />)}
      {children}

      {fullscreen && (
        <div className="wb-present-overlay" data-panel="courseware-fullscreen">
          <header className="wb-topbar">
            <div className="wb-topbar-left">
              <span className="wb-subject-tag">{subjectTag}</span>
              <span className="wb-breadcrumb">{breadcrumb}</span>
            </div>
            <span className="wb-clock">{clock}</span>
          </header>
          <div className="wb-present-stage">
            {hasDeck
              ? <img className="wb-imported-page is-present" src={currentPageUrl} alt={`${deck.name} 第 ${pageIdx + 1} 页`} />
              : <CoursewareSlide />}
          </div>
          <div className="wb-present-bar">
            <div className="wb-present-bar-side">
              <button type="button"><List aria-hidden="true" /> 目录</button>
              <button type="button"><MoveHorizontal aria-hidden="true" /> 适应宽度</button>
            </div>
            <div className="wb-pager">
              <button type="button" aria-label="上一页" onClick={() => onPagerNav(-1)}><ChevronLeft aria-hidden="true" /></button>
              <span>{pageLabel}</span>
              <button type="button" aria-label="下一页" onClick={() => onPagerNav(1)}><ChevronRight aria-hidden="true" /></button>
            </div>
            <div className="wb-present-bar-side is-right">
              <button type="button"><Ellipsis aria-hidden="true" /> 更多</button>
              <button type="button" className="wb-present-exit" onClick={() => setFullscreen(false)}>
                <Minimize2 aria-hidden="true" /> 退出全屏
              </button>
            </div>
          </div>
        </div>
      )}

      {importPhase !== 'idle' && (
        <div className="wb-import-mask" role="dialog" aria-modal="true">
          <div className="wb-import-card">
            <button type="button" className="wb-import-x" onClick={closeImport} aria-label="关闭"><X aria-hidden="true" /></button>
            {importPhase === 'working' ? (
              <>
                <div className="wb-import-icon is-spin"><Loader2 aria-hidden="true" /></div>
                <strong>正在导入课件…</strong>
                <p>{importMsg || 'PPT/PDF → 逐页渲染'}</p>
                <div className="wb-import-bar"><i style={{ width: `${importPct}%` }} /></div>
                <small>{importPct ? `${importPct}% · 渲染页面` : 'LibreOffice 转换中…'}</small>
              </>
            ) : importPhase === 'error' ? (
              <>
                <div className="wb-import-icon is-error"><AlertTriangle aria-hidden="true" /></div>
                <strong>导入未完成</strong>
                <p className="wb-import-errtext">{importErr}</p>
                <button type="button" className="wb-import-play" onClick={pickFile}>重新选择文件</button>
              </>
            ) : (
              <>
                <div className="wb-import-icon is-done"><CheckCircle2 aria-hidden="true" /></div>
                <strong>课件已就绪</strong>
                <p>{deck?.name} · 共 {deck?.pageCount} 页，已逐页渲染</p>
                <button type="button" className="wb-import-play" onClick={() => { closeImport(); setFullscreen(true) }}>开始放映</button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
