import { X, Timer, UserRoundSearch, Lightbulb, EyeOff, Users, BarChart3, Info } from 'lucide-react'
import { classComponents } from '../data/whiteboardModel.js'

const iconMap = { Timer, UserRoundSearch, Lightbulb, EyeOff, Users, BarChart3 }

// W00B07 组件（课堂组件占位，深色弹窗）
export default function ComponentsPopover({ callbacks = {} }) {
  return (
    <div className="wb-popover wb-popover--dark wb-components">
      <header className="wb-dark-head">
        <div><strong>组件</strong><small>常用课堂组件 · 轻量入口</small></div>
        <button type="button" className="wb-pop-close" data-action="closeComponents" onClick={() => callbacks.onClose?.()}><X aria-hidden="true" /></button>
      </header>

      <div className="wb-comp-grid">
        {classComponents.map((c) => {
          const Icon = iconMap[c.icon]
          return (
            <button key={c.id} type="button" className="wb-comp-card">
              <span className="wb-comp-ico" style={{ background: c.color }}><Icon aria-hidden="true" /></span>
              <strong>{c.label}</strong>
              {c.sub && <small>{c.sub}</small>}
            </button>
          )
        })}
      </div>

      <footer className="wb-comp-foot"><Info aria-hidden="true" /> MVP 可占位，核心互动以课件互动页承接</footer>
    </div>
  )
}
