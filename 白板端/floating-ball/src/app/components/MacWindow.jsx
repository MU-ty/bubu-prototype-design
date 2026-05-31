import { X, Minus, Maximize2 } from 'lucide-react'

const bridge = typeof window !== 'undefined' ? window.whiteboard : undefined

function ctrl(action) {
  if (bridge) {
    if (action === 'close') bridge.closeWindow()
    else if (action === 'min') bridge.minimize()
    else if (action === 'max') bridge.toggleMaximize()
  } else if (action === 'close' && typeof window !== 'undefined') {
    window.close()
  }
}

export function TrafficLights() {
  return (
    <div className="traffic-lights" role="group" aria-label="窗口控制">
      <button className="traffic traffic--close" type="button" aria-label="关闭" onClick={() => ctrl('close')}>
        <X strokeWidth={2.6} />
      </button>
      <button className="traffic traffic--min" type="button" aria-label="最小化" onClick={() => ctrl('min')}>
        <Minus strokeWidth={2.6} />
      </button>
      <button className="traffic traffic--max" type="button" aria-label="缩放" onClick={() => ctrl('max')}>
        <Maximize2 strokeWidth={2.6} />
      </button>
    </div>
  )
}

/**
 * Mac 风格窗口外壳：交通灯 + 标题栏（可放工具）+ 内容区。
 * 页面在 children 内自行组织 sidebar / content。
 */
export default function MacWindow({ title, kicker, toolbar, children }) {
  return (
    <div className="mac-window">
      <div className="mac-titlebar">
        <TrafficLights />
        <div className="row" style={{ gap: 8 }}>
          {kicker && <span className="mac-titlebar__kicker">{kicker}</span>}
          <span className="mac-titlebar__title">{title}</span>
        </div>
        <div className="spacer" />
        {toolbar}
      </div>
      <div className="mac-window__body">{children}</div>
    </div>
  )
}
