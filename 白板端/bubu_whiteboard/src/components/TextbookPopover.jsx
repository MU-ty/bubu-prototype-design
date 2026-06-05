import { BookOpenText, X, Tablet, Wifi, Cloud, CalendarDays, ChevronLeft, ChevronRight, CircleCheck, Lock } from 'lucide-react'
import { textbookData } from '../data/whiteboardModel.js'

const controlActionMap = {
  同步学生页: 'syncStudents',
  批注同步: 'annotationSync',
  强制跟随: 'forceFollow',
  自由浏览: 'freeBrowse',
}

// W00B03 电子课本弹窗（浅色：书架 + 双页阅读器）
export default function TextbookPopover({ data = textbookData, uiState = {}, callbacks = {} }) {
  const d = { ...textbookData, ...data }
  const activeSubject = uiState.activeSubject ?? d.activeSubject ?? '数学'
  const pageIndex = uiState.pageIndex ?? d.pageIndex ?? 45
  const followMode = uiState.followMode ?? 'force'
  const annotationSync = uiState.annotationSync ?? true
  return (
    <div
      className="wb-popover wb-popover--cloud wb-textbook"
      data-panel="textbook-reader"
      data-page-index={pageIndex}
      data-follow-mode={followMode}
      data-annotation-readonly="true"
      data-annotation-sync={String(annotationSync)}
    >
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
        {d.tabs.map((t, i) => (
          <button
            key={t.label}
            type="button"
            className={t.label === activeSubject ? 'is-active' : i === 0 && activeSubject === '全部' ? 'is-all' : ''}
            data-action="changeSubject"
            data-subject={t.label}
            onClick={() => callbacks.onChangeSubject?.(t.label)}
          >
            {t.label} <b>{t.n}</b>
          </button>
        ))}
      </div>

      <div className="wb-tb-body">
        <div className="wb-tb-shelf">
          {d.books.map((b) => (
            <button
              key={b.subject}
              type="button"
              className={`wb-tb-book ${b.subject === activeSubject || b.active ? 'is-active' : ''}`}
              data-action="selectTextbook"
              data-subject={b.subject}
              onClick={() => callbacks.onBookSelect?.(b.subject)}
            >
              <div className={`wb-tb-cover tone-${b.tone}`}>
                {b.cover ? <img src={b.cover} alt={b.subject} /> : <span>{b.subject}</span>}
              </div>
              <strong>{b.subject}</strong>
              <small>{b.press}</small>
              <em className={b.subject === activeSubject || b.active ? 'is-active' : ''}>{b.read}</em>
            </button>
          ))}
        </div>

        <div className="wb-tb-reader">
          <div className="wb-tb-reader-head">
            <span>{d.readerChapter}</span>
            <span className="wb-tb-reader-sub">二级标题 ⌄</span>
          </div>
          <div className="wb-tb-pages">
            <div className="wb-tb-page">
              <span className="wb-tb-tag">8.2</span>
              <h4>一元一次不等式</h4>
              <p className="wb-tb-explore">探究新知</p>
              <p>设《故事大王》的单价为 x 元。根据题目中的数据，填写下表。</p>
              <div className="wb-tb-illus" />
              <p>(1) 你们两人各买一本《故事大王》花了多少钱？</p>
              <p>(2) 你知道《故事大王》的单价《科学探索》的单价各多少？</p>
            </div>
            <div className="wb-tb-page">
              <p className="wb-tb-explore">探究新知</p>
              <p>设《故事大王》的单价为 x 元。</p>
              <div className="wb-tb-table" />
              <p>根据探究情景与思考下列问题：</p>
              <p>(1) x 和 2 之间有怎样的关系？</p>
              <p>(2) 揭示什么含义？</p>
              <p className="wb-tb-hl">含有一个未知数，并且未知数的最高次数是 1，叫做一元一次不等式。</p>
            </div>
          </div>
          <button type="button" className="wb-tb-pgbtn wb-tb-prev" data-action="prevPage" onClick={() => callbacks.onPrevPage?.()}><ChevronLeft aria-hidden="true" /></button>
          <button type="button" className="wb-tb-pgbtn wb-tb-next" data-action="nextPage" onClick={() => callbacks.onNextPage?.()}><ChevronRight aria-hidden="true" /></button>
          <div className="wb-tb-controls">
            {d.readerControls.map((c) => {
              const action = controlActionMap[c.label] ?? c.label
              const active = action === 'syncStudents'
                ? uiState.lastSyncState === 'synced' || c.active
                : action === 'annotationSync'
                  ? annotationSync
                  : action === 'forceFollow'
                    ? followMode === 'force'
                    : action === 'freeBrowse'
                      ? followMode === 'free'
                      : c.active
              return (
                <button
                  key={c.label}
                  type="button"
                  className={active ? 'is-active' : ''}
                  data-action={action}
                  onClick={() => callbacks.onReaderAction?.(action)}
                >
                  {c.label}
                </button>
              )
            })}
            <span className="wb-tb-pager"><ChevronLeft aria-hidden="true" /> 上一页</span>
            <span className="wb-tb-pager">下一页 <ChevronRight aria-hidden="true" /></span>
          </div>
        </div>
      </div>

      <footer className="wb-tb-foot">
        <span><BookOpenText aria-hidden="true" /> 最近阅读：{d.footer.recent}</span>
        <span className="wb-tb-foot-right"><CircleCheck aria-hidden="true" /> {d.footer.sync} · <Lock aria-hidden="true" /> {d.footer.readonly}</span>
      </footer>
    </div>
  )
}
