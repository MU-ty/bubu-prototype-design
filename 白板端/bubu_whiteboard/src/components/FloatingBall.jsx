// W00C02 AI 悬浮球收起态：贴右缘半露的彩色柔光渐变环，干净无字。
// collapsed=true（默认）为收起环；展开态由 Stage C 各 view 实现。
export default function FloatingBall({
  collapsed = true,
  className = '',
  style,
  dataAttrs = {},
  callbacks = {},
}) {
  const commonProps = {
    style,
    ...dataAttrs,
    onPointerDown: callbacks.onPointerDown,
    onPointerMove: callbacks.onPointerMove,
    onPointerUp: callbacks.onPointerUp,
    onPointerCancel: callbacks.onPointerCancel,
    onClick: callbacks.onClick,
  }

  if (collapsed) {
    return (
      <div className={`wb-ball-collapsed ${className}`.trim()} aria-label="AI 悬浮球（收起）" {...commonProps}>
        <span className="wb-ball-arrow" />
        <span className="wb-ball-ring" />
        <span className="wb-ball-core" />
      </div>
    )
  }

  return (
    <div className={`wb-ball ${className}`.trim()} aria-label="AI 悬浮球" {...commonProps}>
      <span className="wb-ball-ring" />
      <span className="wb-ball-core">AI</span>
    </div>
  )
}
