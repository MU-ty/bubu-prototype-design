import {
  Folder, X, Tablet, Wifi, Cloud, Search, RotateCcw, LayoutGrid, List,
  Play, Download, Lock, MessageSquareText, Eye, ChevronDown, Info, Check,
} from 'lucide-react'
import { cloudSpaceData } from '../data/whiteboardModel.js'

// W00B02 云空间弹窗（浅色，参考教师端课件列表；白板端只读）
export default function CloudSpacePopover({ data, uiState = {}, callbacks = {}, onOpenCourseware }) {
  const viewData = data ?? cloudSpaceData
  const isRuntime = uiState.source === 'runtime'
  const activeTab = uiState.activeTab ?? 'courseware'
  const tabs = viewData.tabs ?? [
    { id: 'courseware', label: '课件' },
    { id: 'homework', label: '作业' },
    { id: 'record', label: '课堂记录' },
  ]
  const courses = viewData.courses ?? []
  const storage = viewData.storage ?? cloudSpaceData.storage
  const openedResource = viewData.openedResource
  const readonlyGuard = viewData.readonlyGuard
  const annotationCopy = viewData.annotationCopy
  const backendSearch = viewData.backendSearch
  const footerNote = viewData.footerNote ?? '源文件只读 · 批注另存到教师云空间 · 不回写原课件'

  const handleOpen = (resource, mode = 'open') => {
    const resourceType = resource.type ?? (resource.isRecord ? 'record' : resource.isHomework ? 'homework' : 'courseware')
    if (mode === 'present') {
      callbacks.onPresentResource?.(resource.id)
      window.setTimeout(() => onOpenCourseware?.({ resource, mode }), 80)
      return
    }
    callbacks.onOpenResource?.(resource.id, mode)
    if (resourceType === 'courseware' && mode === 'open') {
      window.setTimeout(() => onOpenCourseware?.({ resource, mode }), 80)
    }
  }

  const handleSearchKeyDown = (event) => {
    if (event.key === 'Enter') callbacks.onSearch?.()
  }

  return (
    <div
      className="wb-popover wb-popover--cloud"
      data-runtime-source={uiState.source ?? 'fixture'}
      data-active-tab={activeTab}
      data-readonly-policy={uiState.readonlyPolicy ?? 'source-readonly'}
    >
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
          <button type="button" className="wb-pop-close" onClick={() => callbacks.onClose?.()}><X aria-hidden="true" /></button>
        </div>
      </header>

      <nav className="wb-cloud-tabs">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={tab.id === activeTab ? 'is-active' : ''}
            onClick={() => callbacks.onTabChange?.(tab.id)}
          >
            {tab.label}
            {isRuntime && typeof tab.count === 'number' ? <small>{tab.count}</small> : null}
          </button>
        ))}
      </nav>

      <div className="wb-cloud-filters">
        {viewData.filters.map((filter) => (
          <span key={filter.label} className="wb-filter">{filter.label} <b>{filter.value}</b> <ChevronDown aria-hidden="true" /></span>
        ))}
        <span className="wb-filter">更新时间 <b className="is-muted">请选择日期</b></span>
      </div>

      <div className="wb-cloud-toolbar">
        {isRuntime ? (
          <label className="wb-cloud-search">
            <Search aria-hidden="true" />
            <input
              value={uiState.query ?? ''}
              placeholder="搜索云空间里的课件 / 作业"
              onChange={(event) => callbacks.onQueryChange?.(event.target.value)}
              onKeyDown={handleSearchKeyDown}
            />
            <button type="button" data-action="cloudSearch" onClick={() => callbacks.onSearch?.()}>检索</button>
          </label>
        ) : (
          <span className="wb-cloud-search"><Search aria-hidden="true" /> 搜索课件 / 作业</span>
        )}
        <button type="button" className="wb-cloud-reset" onClick={() => callbacks.onReset?.()}><RotateCcw aria-hidden="true" /> 重置</button>
        <span className="wb-cloud-sort">排序：最近使用 <ChevronDown aria-hidden="true" /></span>
        <span className="wb-view-toggle"><LayoutGrid className="is-active" aria-hidden="true" /><List aria-hidden="true" /></span>
      </div>

      <div className="wb-cloud-body">
        <div className="wb-cloud-grid">
          {courses.map((course) => {
            const allowedActions = course.allowedActions ?? []
            const can = (action) => !isRuntime || allowedActions.includes(action)
            return (
              <div
                key={course.id ?? course.title}
                className={`wb-course-card${uiState.selectedResourceId === course.id ? ' is-selected' : ''}${openedResource?.id === course.id ? ' is-opened' : ''}`}
                data-resource-id={course.id}
                data-resource-type={course.type ?? (course.isHomework ? 'homework' : 'courseware')}
                data-readonly={String(course.readonly ?? true)}
                data-allowed-actions={allowedActions.join(',')}
              >
                <div className={`wb-course-thumb tone-${course.tone}`}>
                  <span className="wb-course-readonly">只读</span>
                  <div className="wb-course-doc"><i /><i /><i /><span>{course.title}</span></div>
                </div>
                <strong>{course.title}</strong>
                <small>{course.meta}</small>
                <em>更新：{course.updated}</em>
                <span className="wb-course-sync"><Check aria-hidden="true" /> 已同步</span>
                <div className="wb-course-actions">
                  {course.isRecord ? (
                    <>
                      {can('display') ? <button type="button" data-action="openRecord" onClick={() => handleOpen(course, 'display')}><Eye aria-hidden="true" /> 查看</button> : null}
                      {can('saveAnnotationCopy') ? <button type="button" data-action="saveAnnotationCopy" onClick={() => callbacks.onSaveAnnotationCopy?.(course.id)}><Download aria-hidden="true" /> 另存</button> : null}
                    </>
                  ) : course.isHomework ? (
                    <>
                      {can('review') ? <button type="button" data-action="reviewHomework" onClick={() => handleOpen(course, 'review')}><MessageSquareText aria-hidden="true" /> 讲评</button> : null}
                      {can('display') ? <button type="button" data-action="showHomework" onClick={() => handleOpen(course, 'display')}><Eye aria-hidden="true" /> 展示</button> : null}
                    </>
                  ) : (
                    <>
                      {can('present') ? <button type="button" data-action="presentCourseware" onClick={() => handleOpen(course, 'present')}><Play aria-hidden="true" /> 放映</button> : null}
                      {can('open') ? <button type="button" data-action="openCourseware" onClick={() => handleOpen(course, 'open')}><Download aria-hidden="true" /> 打开</button> : null}
                    </>
                  )}
                  <button type="button" className="is-disabled" data-action="rejectEdit" onClick={() => callbacks.onRejectEdit?.(course.id)}><Lock aria-hidden="true" /> 编辑</button>
                </div>
              </div>
            )
          })}
        </div>

        <aside className="wb-storage">
          <strong>存储空间</strong>
          <div className="wb-storage-num">{storage.used} <small>/ {storage.total}</small></div>
          <div className="wb-storage-bar"><i style={{ width: `${storage.percent}%` }} /></div>
          <small className="wb-storage-pct">{storage.percent}% 已使用</small>
          <p><i className="dot-blue" /> 课件文件 <b>{storage.courseFiles}</b></p>
          <p><i className="dot-cyan" /> 资源文件 <b>{storage.resFiles}</b></p>
          {isRuntime && backendSearch ? (
            <div
              className="wb-cloud-runtime-panel"
              data-panel="backend-search"
              data-endpoint-contract={backendSearch.endpointContract}
              data-search-query={backendSearch.query || ''}
              data-result-count={backendSearch.count}
            >
              <strong>云端检索完成</strong>
              <span>{backendSearch.query ? `已按“${backendSearch.query}”筛选` : '已显示全部资源'}</span>
              <small>当前教师云空间 · {backendSearch.count} 条结果</small>
            </div>
          ) : null}
          {isRuntime && openedResource ? (
            <div
              className="wb-cloud-runtime-panel"
              data-panel="opened-resource"
              data-resource-id={openedResource.id}
              data-open-mode={openedResource.mode}
              data-source-checksum={openedResource.sourceChecksumBefore}
            >
              <strong>{openedResource.modeLabel}</strong>
              <span>{openedResource.title}</span>
              <small>源文件保持只读，批注将另存为副本</small>
              <button type="button" data-action="saveAnnotationCopy" onClick={() => callbacks.onSaveAnnotationCopy?.(openedResource.id)}>保存批注副本</button>
            </div>
          ) : null}
          {isRuntime && readonlyGuard ? (
            <div
              className="wb-cloud-runtime-panel is-warning"
              data-panel="readonly-guard"
              data-reason={readonlyGuard.reason}
              data-checksum-stable={String(readonlyGuard.sourceChecksumBefore === readonlyGuard.sourceChecksumAfter)}
            >
              <strong>已保护源文件</strong>
              <span>云空间源文件只读，不能直接编辑</span>
              <small>可继续讲评，或把白板批注另存为副本</small>
            </div>
          ) : null}
          {isRuntime && annotationCopy ? (
            <div
              className="wb-cloud-runtime-panel is-success"
              data-panel="annotation-copy"
              data-copy-id={annotationCopy.copyId}
              data-copy-checksum={annotationCopy.copyChecksum}
              data-source-mutated={String(annotationCopy.sourceMutated)}
            >
              <strong>批注已另存</strong>
              <span>已保存到教师云空间</span>
              <small>源文件保持不变，可课后继续整理</small>
            </div>
          ) : null}
        </aside>
      </div>

      <footer className="wb-cloud-foot"><Info aria-hidden="true" /> {footerNote}</footer>
    </div>
  )
}
