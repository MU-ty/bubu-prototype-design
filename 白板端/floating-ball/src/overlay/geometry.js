// 悬浮球几何：沿用原悬浮球的舞台尺寸与三环半径/弧度，保证视觉风格完全一致。
export const STAGE = { width: 780, height: 880, cx: 265, cy: 545, mainRadius: 245 }

// 一环（主功能盘，7 个功能点）、二环、三环（按需出现的弧）。
export const RINGS = {
  r1: { radius: 150 },
  r2: { radius: 335, min: -104, max: 50, stroke: 82 },
  r3: { radius: 470, min: -100, max: 45, stroke: 86 },
}

// 一环 7 个功能点的角度（沿用原 main 环位置，视觉布局不变）
export const RING1_ANGLES = {
  pen: -62,
  eraser: -8,
  screenshot: 42,
  more: 91,
  subject: 140,
  undo: 190,
  select: -122,
}

const toRad = (deg) => (deg * Math.PI) / 180

export function polarToPoint(angle, radius) {
  const rad = toRad(angle)
  return {
    x: STAGE.cx + radius * Math.cos(rad),
    y: STAGE.cy + radius * Math.sin(rad),
  }
}

export function describeArc(radius, startAngle, endAngle) {
  const start = polarToPoint(startAngle, radius)
  const end = polarToPoint(endAngle, radius)
  const largeArc = Math.abs(endAngle - startAngle) > 180 ? 1 : 0
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`
}

export function radialLine(angle, inner, outer) {
  const a = polarToPoint(angle, inner)
  const b = polarToPoint(angle, outer)
  return { x1: a.x, y1: a.y, x2: b.x, y2: b.y }
}

// 在弧段 [min,max] 内为 n 个子项均匀分配角度（带内边距，避免贴边）
export function distributeAngles(ring, n) {
  const { min, max } = ring
  if (n <= 1) return [(min + max) / 2]
  const pad = Math.min(18, (max - min) * 0.12)
  const lo = min + pad
  const hi = max - pad
  const step = (hi - lo) / (n - 1)
  return Array.from({ length: n }, (_, i) => lo + step * i)
}
