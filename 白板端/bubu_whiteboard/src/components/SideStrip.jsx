import {
  Home, FolderClosed, BookOpen, MonitorSmartphone, Boxes,
  Copy, LayoutGrid, Ellipsis, Power, ChevronsRight,
} from 'lucide-react'
import { sideStripItems } from '../data/whiteboardModel.js'

const iconMap = { Home, FolderClosed, BookOpen, MonitorSmartphone, Boxes, Copy, LayoutGrid, Ellipsis, Power }

// W00B00 可拖动胶囊条形组件。
// collapsed=true 时缩为左缘 » 把手（配合 W00C02 收起态）。
// hint=true 时显示「可拖动 / 不固定贴边」标注层（仅锚点示意）。
export default function SideStrip({ collapsed = false, hint = false, docked = false, activeId = null }) {
  if (collapsed) {
    return (
      <button type="button" className="wb-strip-handle" aria-label="展开条形组件">
        <ChevronsRight aria-hidden="true" />
      </button>
    )
  }

  return (
    <div className={`wb-strip-layer ${docked ? 'is-docked' : ''}`}>
      {hint && (
        <>
          <div className="wb-strip-ghost wb-strip-ghost--left" aria-hidden="true" />
          <div className="wb-strip-ghost wb-strip-ghost--right" aria-hidden="true" />
          <span className="wb-strip-side-arrow wb-strip-side-arrow--left" aria-hidden="true" />
          <span className="wb-strip-side-arrow wb-strip-side-arrow--right" aria-hidden="true" />
          <div className="wb-strip-tip">可拖动条形组件 ｜ 不固定贴边</div>
        </>
      )}

      <div className="wb-strip-wrap">
        <div className="wb-strip" role="toolbar" aria-label="白板端条形组件">
          <div className="wb-strip-items">
            {sideStripItems.map((item) => {
              if (item.variant === 'avatar') {
                return (
                  <button key={item.id} type="button" className={`wb-strip-item ${item.id === activeId ? 'is-active' : ''}`}>
                    <span className="wb-strip-avatar">{item.avatarText}</span>
                    <span className="wb-strip-label">{item.label}</span>
                  </button>
                )
              }
              if (item.variant === 'danger') {
                return (
                  <button key={item.id} type="button" className={`wb-strip-item wb-strip-item--danger ${item.id === activeId ? 'is-active' : ''}`}>
                    <Power aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                )
              }
              const Icon = iconMap[item.icon] ?? Home
              if (item.variant === 'plain') {
                return (
                  <button key={item.id} type="button" className={`wb-strip-item ${item.id === activeId ? 'is-active' : ''}`}>
                    <span className="wb-strip-plain"><Icon aria-hidden="true" style={{ color: item.color }} /></span>
                    <span className="wb-strip-label">{item.label}</span>
                  </button>
                )
              }
              return (
                <button key={item.id} type="button" className={`wb-strip-item ${item.id === activeId ? 'is-active' : ''}`}>
                  <span className="wb-strip-box" style={{ background: item.color }}>
                    <Icon aria-hidden="true" />
                  </span>
                  <span className="wb-strip-label">{item.label}</span>
                </button>
              )
            })}
          </div>
          <button type="button" className="wb-strip-collapse" aria-label="折叠条形组件">
            <ChevronsRight aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  )
}
