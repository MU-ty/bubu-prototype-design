// W00C02 AI 悬浮球收起态：贴右缘半露的彩色柔光渐变环，干净无字。
// collapsed=true（默认）为收起环；展开态由 Stage C 各 view 实现。
export default function FloatingBall({ collapsed = true }) {
  if (collapsed) {
    return (
      <div className="wb-ball-collapsed" aria-label="AI 悬浮球（收起）">
        <span className="wb-ball-arrow" />
        <span className="wb-ball-ring" />
        <span className="wb-ball-core" />
      </div>
    )
  }

  return (
    <div className="wb-ball" aria-label="AI 悬浮球">
      <span className="wb-ball-ring" />
      <span className="wb-ball-core">AI</span>
    </div>
  )
}
