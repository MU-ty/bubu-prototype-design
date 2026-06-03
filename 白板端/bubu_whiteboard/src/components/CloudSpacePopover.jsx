import {
  Folder, X, Tablet, Wifi, Cloud, Search, RotateCcw, LayoutGrid, List,
  Play, Download, Lock, MessageSquareText, Eye, ChevronDown, Info, Check,
} from 'lucide-react'
import { cloudSpaceData } from '../data/whiteboardModel.js'

// W00B02 云空间弹窗（浅色，参考教师端课件列表；白板端只读）
export default function CloudSpacePopover({ onOpenCourseware }) {
  const d = cloudSpaceData
  return (
    <div className="wb-popover wb-popover--cloud">
      <header className="wb-cloud-head">
        <span className="wb-cloud-ico"><Folder aria-hidden="true" /></span>
        <div className="wb-cloud-title">
          <strong>云空间</strong>
          <small>白板端只读 · 课件放映 / 作业讲评</small>
        </div>
        <div className="wb-cloud-status">
          <span><Tablet aria-hidden="true" /> 平板已连接</span>
          <span><Wifi aria-hidden="true" /> 网络良好</span>
          <span><Cloud aria-hidden="true" /> 云同步完成</span>
          <button type="button" className="wb-pop-close"><X aria-hidden="true" /></button>
        </div>
      </header>

      <nav className="wb-cloud-tabs">
        <button type="button" className="is-active">课件</button>
        <button type="button">作业</button>
        <button type="button">课堂记录</button>
      </nav>

      <div className="wb-cloud-filters">
        {d.filters.map((f) => (
          <span key={f.label} className="wb-filter">{f.label} <b>{f.value}</b> <ChevronDown aria-hidden="true" /></span>
        ))}
        <span className="wb-filter">更新时间 <b className="is-muted">请选择日期</b></span>
      </div>

      <div className="wb-cloud-toolbar">
        <span className="wb-cloud-search"><Search aria-hidden="true" /> 搜索课件 / 作业</span>
        <button type="button" className="wb-cloud-reset"><RotateCcw aria-hidden="true" /> 重置</button>
        <span className="wb-cloud-sort">排序：最近使用 <ChevronDown aria-hidden="true" /></span>
        <span className="wb-view-toggle"><LayoutGrid className="is-active" aria-hidden="true" /><List aria-hidden="true" /></span>
      </div>

      <div className="wb-cloud-body">
        <div className="wb-cloud-grid">
          {d.courses.map((c) => (
            <div key={c.title} className="wb-course-card">
              <div className={`wb-course-thumb tone-${c.tone}`}>
                <span className="wb-course-readonly">只读</span>
                <div className="wb-course-doc"><i /><i /><i /><span>{c.title}</span></div>
              </div>
              <strong>{c.title}</strong>
              <small>{c.meta}</small>
              <em>更新：{c.updated}</em>
              <span className="wb-course-sync"><Check aria-hidden="true" /> 已同步</span>
              <div className="wb-course-actions">
                {c.isHomework ? (
                  <>
                    <button type="button"><MessageSquareText aria-hidden="true" /> 讲评</button>
                    <button type="button"><Eye aria-hidden="true" /> 展示</button>
                  </>
                ) : (
                  <>
                    <button type="button" onClick={onOpenCourseware}><Play aria-hidden="true" /> 放映</button>
                    <button type="button"><Download aria-hidden="true" /> 下载</button>
                  </>
                )}
                <button type="button" className="is-disabled"><Lock aria-hidden="true" /> 编辑</button>
              </div>
            </div>
          ))}
        </div>

        <aside className="wb-storage">
          <strong>存储空间</strong>
          <div className="wb-storage-num">{d.storage.used} <small>/ {d.storage.total}</small></div>
          <div className="wb-storage-bar"><i style={{ width: `${d.storage.percent}%` }} /></div>
          <small className="wb-storage-pct">{d.storage.percent}% 已使用</small>
          <p><i className="dot-blue" /> 课件文件 <b>{d.storage.courseFiles}</b></p>
          <p><i className="dot-cyan" /> 资源文件 <b>{d.storage.resFiles}</b></p>
        </aside>
      </div>

      <footer className="wb-cloud-foot"><Info aria-hidden="true" /> 源文件只读 · 批注另存到教师云空间 · 不回写原课件</footer>
    </div>
  )
}
