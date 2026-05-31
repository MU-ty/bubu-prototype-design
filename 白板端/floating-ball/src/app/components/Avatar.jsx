// 教师头像：用姓名首字 + 品牌色生成圆形头像（无真实照片时的标准 Mac 风格回退）。
export default function Avatar({ account, size = 40, ring = false }) {
  if (!account) {
    return (
      <span
        className="avatar avatar--empty"
        style={{ width: size, height: size, fontSize: size * 0.42 }}
        aria-hidden="true"
      >
        ?
      </span>
    )
  }
  return (
    <span
      className="avatar"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.42,
        background: `linear-gradient(160deg, ${account.color}, ${shade(account.color)})`,
        boxShadow: ring ? `0 0 0 2px #fff, 0 0 0 4px ${account.color}55` : undefined,
      }}
      aria-label={account.name}
    >
      {account.initials}
    </span>
  )
}

function shade(hex) {
  try {
    const n = parseInt(hex.slice(1), 16)
    const r = Math.max(0, ((n >> 16) & 255) - 38)
    const g = Math.max(0, ((n >> 8) & 255) - 38)
    const b = Math.max(0, (n & 255) - 38)
    return `rgb(${r}, ${g}, ${b})`
  } catch {
    return hex
  }
}
