import { Minus, Square, X, ChevronLeft } from 'lucide-react'

const bridge = typeof window !== 'undefined' ? window.whiteboard : undefined

// Windows 教室一体机风格的窗口控制（最小化 / 最大化还原 / 关闭到托盘）。
// 控制的是承载整个白板端的单一主窗口，而不是某个子页面。
export function WinControls() {
  return (
    <div className="win-controls" role="group" aria-label="窗口控制">
      <button className="win-ctl" type="button" title="最小化" aria-label="最小化" onClick={() => bridge?.minimize?.()}>
        <Minus strokeWidth={2.4} />
      </button>
      <button className="win-ctl" type="button" title="最大化 / 还原" aria-label="最大化或还原" onClick={() => bridge?.toggleMaximize?.()}>
        <Square strokeWidth={2.2} />
      </button>
      <button className="win-ctl win-ctl--close" type="button" title="关闭" aria-label="关闭" onClick={() => bridge?.closeWindow?.()}>
        <X strokeWidth={2.4} />
      </button>
    </div>
  )
}

/**
 * 应用内视图外壳（取代旧的 macOS 风格 MacWindow）。
 * 在单窗口容器架构下，子页面不再是独立的操作系统窗口，而是铺满容器的应用内视图。
 * 顶栏左侧为「返回主页」，右侧为 Windows 窗口控制；中间可放置每个视图自己的工具条。
 */
export default function AppView({ title, kicker, toolbar, onBack, children }) {
  return (
    <div className="win-view">
      <header className="win-titlebar">
        {onBack && (
          <button className="win-back" type="button" onClick={onBack} title="返回主页" aria-label="返回主页">
            <ChevronLeft strokeWidth={2.4} />
            <span>主页</span>
          </button>
        )}
        <div className="win-title">
          {kicker && <span className="win-title__kicker">{kicker}</span>}
          <span className="win-title__name">{title}</span>
        </div>
        <span className="spacer" />
        {toolbar}
        <WinControls />
      </header>
      <div className="mac-window__body">{children}</div>
    </div>
  )
}
