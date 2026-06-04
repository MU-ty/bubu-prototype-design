import { MousePointer2, Pencil, Eraser, Scissors, FlaskConical, Ellipsis, Undo2, Highlighter, Paintbrush, PenTool, Languages, Calculator, BookText, LayoutGrid, Mic, Settings, MessageCircle, RotateCcw } from 'lucide-react'
import { ballRingItems, ballPenTypes, ballPenColors, ballStrokes, ballSubjects, ballEraserModes, ballCaptureModes, ballSelectModes, ballMoreModes, ballMoreSub } from '../data/whiteboardModel.js'

const iconMap = { MousePointer2, Pencil, Eraser, Scissors, FlaskConical, Ellipsis, Undo2, Highlighter, Paintbrush, PenTool, Languages, Calculator, BookText, LayoutGrid, Mic, Settings, MessageCircle, RotateCcw }
const RADIUS = 88
// 二环（功能子项）同心带：统一厚度。激活项只用蓝色表示（无方框/底色/放大），所以无需按态加厚环带。
const BAND_DEFAULT = { rin: 132, rout: 184, btn: 158, endPad: 2 }
const BAND = {}
// 三环（笔色/粗细）同心带
const TER_RIN = 190, TER_ROUT = 226, TER_BTN = 208

// 以 center 角度为中心、step 间距对称排布 n 项 → 升序角度数组。
// pivot 为对齐到 center 的项索引：默认 (n-1)/2（整组居中）；传具体索引则让该项落在 center 射线上。
function fan(center, n, step, pivot = (n - 1) / 2) {
  return Array.from({ length: n }, (_, i) => center + (i - pivot) * step)
}

function polar(angle, r) {
  const rad = (angle * Math.PI) / 180
  return { x: Math.sin(rad) * r, y: -Math.cos(rad) * r }
}

// 极坐标→SVG坐标（12点0°顺时针）
function pt(a, r) {
  const rad = (a * Math.PI) / 180
  return `${(Math.sin(rad) * r).toFixed(1)} ${(-Math.cos(rad) * r).toFixed(1)}`
}
// 两端圆头的环形弧带（胶囊收口）
function capsuleArc(rIn, rOut, a0, a1) {
  const capR = ((rOut - rIn) / 2).toFixed(1)
  const large = a1 - a0 > 180 ? 1 : 0
  return `M${pt(a0, rOut)} A${rOut} ${rOut} 0 ${large} 1 ${pt(a1, rOut)} A${capR} ${capR} 0 0 1 ${pt(a1, rIn)} A${rIn} ${rIn} 0 ${large} 0 ${pt(a0, rIn)} A${capR} ${capR} 0 0 1 ${pt(a0, rOut)} Z`
}
// 项间径向分隔线
function sepLine(a, rIn, rOut) {
  return `M${pt(a, rIn + 3)} L${pt(a, rOut - 3)}`
}
// 相邻项中点（分隔线角度）
function midpoints(angles) {
  const s = [...angles].sort((m, n) => m - n)
  return s.slice(0, -1).map((a, i) => (a + s[i + 1]) / 2)
}

// AI 悬浮球展开态（整盘扇形 + 中心 AI 彩虹环）。activeId 控制当前一环高亮；
// W00A01 笔展开时额外展示二/三环。
const SEC_STEP = { pen: 19, eraser: 17, capture: 26, select: 34, more: 32, subject: 21 }
// 二环展开中心角度覆盖：默认取被点击一环项角度；部分态按锚点向盘空白侧偏移
// 选择态盘在右侧边缘，子菜单向盘左竖扇(≈276°)；更多态从更多180°向盘右扇出(≈110°)
const SEC_CENTER = { select: 276, more: 110 }
// 更多·三环（布局/调整大小/重置，从设置向外再扇一圈）
const MORE_TER = { rin: 192, rout: 246, btn: 219 }
const MORE_TER_CENTER = 116, MORE_TER_STEP = 16
const SEC_ITEMS = { pen: ballPenTypes, eraser: ballEraserModes, capture: ballCaptureModes, select: ballSelectModes, more: ballMoreModes, subject: ballSubjects }
const SEC_CLS = { pen: 'wb-radial-sub', eraser: 'wb-radial-mode', capture: 'wb-radial-mode wb-radial-mode--capture', select: 'wb-radial-mode wb-radial-mode--select', more: 'wb-radial-mode wb-radial-mode--more', subject: 'wb-radial-subj' }
// 这些态的二环以「激活子项」对齐父角射线（而非整组中点）。学科态锚点中「数学」正落在「学科工具」射线上。
const SEC_PIVOT_ACTIVE = { subject: true, more: true }

// 一环每项扇区宽 ≈ 360/7；被点击项底色=浅蓝扇形高亮，居中于该项角度
const SECTOR_HALF = 360 / 7 / 2
function discGradient(center) {
  const a0 = (center - SECTOR_HALF).toFixed(1)
  const a1 = (center + SECTOR_HALF).toFixed(1)
  return `conic-gradient(from 0deg, rgba(255,255,255,.96) 0deg ${a0}deg, #e3edff ${a0}deg ${a1}deg, rgba(255,255,255,.96) ${a1}deg 360deg)`
}

export default function BallRadial({
  className = '',
  expanded = true,
  activeId = 'pen',
  ringItems = ballRingItems,
  secondaryItems = SEC_ITEMS,
  callbacks = {},
  activeSubtool = undefined,
  inkColor = undefined,
  inkWidth = undefined,
}) {
  // 运行态：传入 activeSubtool 即由用户实际选择驱动二三环高亮（点选才蓝）；静态复刻态沿用数据 active
  const runtimeDriven = activeSubtool !== undefined
  const isSubActive = (item) => runtimeDriven
    ? Boolean(activeSubtool && activeSubtool.parent === activeId && activeSubtool.id === item.id)
    : Boolean(item.active)
  // 展开中心 = 被点击一环项的角度；无选中工具(activeId=null)时不高亮任何扇区/不展开二三环
  const activeItem = ringItems.find((i) => i.id === activeId)
  const activeAngle = activeItem ? activeItem.angle : null
  const secItems = expanded ? secondaryItems[activeId] : null
  const secStep = SEC_STEP[activeId] || 20
  // 二环展开中心：默认被点击项角度，部分态（如选择）按锚点向盘空白侧偏移
  const secCenter = SEC_CENTER[activeId] ?? activeAngle
  // 激活项居中态：把激活子项的索引作为 pivot，使其落在中心射线上
  const secPivot = SEC_PIVOT_ACTIVE[activeId] && secItems
    ? Math.max(0, secItems.findIndex((it) => it.active))
    : undefined
  const secAngles = secItems
    ? fan(secCenter, secItems.length, secStep, secPivot)
    : []
  const secCls = SEC_CLS[activeId] || 'wb-radial-mode'
  const band = BAND[activeId] || BAND_DEFAULT
  // 三环（仅笔态）：颜色 + 粗细，以同一中心更外圈扇出
  const terItems = expanded && activeId === 'pen' ? [...ballPenColors, ...ballStrokes] : null
  const terAngles = terItems ? fan(activeAngle, terItems.length, 12) : []
  // 更多·三环（icon+label 按钮，从设置向外再扇一圈）
  const moreTer = expanded && activeId === 'more' ? ballMoreSub : null
  const moreTerAngles = moreTer ? fan(MORE_TER_CENTER, moreTer.length, MORE_TER_STEP) : []
  return (
    <div className={`wb-radial ${className}`}>
      <span className="wb-radial-disc" style={{ background: activeAngle != null ? discGradient(activeAngle) : 'rgba(255,255,255,.96)' }} />
      {ringItems.map((item) => {
        const Icon = iconMap[item.icon]
        const { x, y } = polar(item.angle, RADIUS)
        return (
          <button
            key={item.id}
            type="button"
            className={`wb-radial-item ${item.id === activeId ? 'is-active' : ''}`}
            style={{ transform: `translate(${x}px, ${y}px)` }}
            onClick={() => callbacks.onToolSelect?.(item.id)}
          >
            <Icon aria-hidden="true" />
            <span>{item.label}</span>
          </button>
        )
      })}
      <span className="wb-radial-ring" />
      <button
        type="button"
        className="wb-radial-center"
        aria-label="拖动 / 收起 AI 悬浮球"
        onPointerDown={callbacks.onCenterPointerDown}
        onPointerMove={callbacks.onCenterPointerMove}
        onPointerUp={callbacks.onCenterPointerUp}
        onPointerCancel={callbacks.onCenterPointerCancel}
        onClick={() => callbacks.onCenterClick?.()}
      >
        <b className="wb-ai">AI</b>
      </button>
      {secItems && (
        <>
          <svg className="wb-radial-svg" viewBox="-250 -250 500 500" aria-hidden="true">
            <path className="wb-arc" d={capsuleArc(band.rin, band.rout, secAngles[0] - secStep / 2 - band.endPad, secAngles[secAngles.length - 1] + secStep / 2 + band.endPad)} />
            {midpoints(secAngles).map((a) => (
              <path key={`sec-${a}`} className="wb-arc-sep" d={sepLine(a, band.rin, band.rout)} />
            ))}
          </svg>
          {secItems.map((item, i) => {
            const Icon = iconMap[item.icon] ?? Ellipsis
            const { x, y } = polar(secAngles[i], band.btn)
            return (
              <button
                key={item.id}
                type="button"
                className={`${secCls} ${isSubActive(item) ? 'is-active' : ''} ${item.danger ? 'is-danger' : ''}`}
                style={{ transform: `translate(${x}px, ${y}px)` }}
                onClick={() => callbacks.onSecondarySelect?.(activeId, item.id, item.label)}
              >
                <Icon aria-hidden="true" style={item.tone && !item.active ? { color: item.tone } : undefined} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </>
      )}
      {terItems && (
        <>
          <svg className="wb-radial-svg" viewBox="-250 -250 500 500" aria-hidden="true">
            <path className="wb-arc" d={capsuleArc(TER_RIN, TER_ROUT, terAngles[0] - 8, terAngles[terAngles.length - 1] + 8)} />
            {midpoints(terAngles).map((a) => (
              <path key={`ter-${a}`} className="wb-arc-sep" d={sepLine(a, TER_RIN, TER_ROUT)} />
            ))}
          </svg>
          {ballPenColors.map((c, i) => {
            const { x, y } = polar(terAngles[i], TER_BTN)
            const isSpecialColor = ['palette', 'custom', 'picker'].includes(c.tone)
            const colorActive = runtimeDriven ? (c.tone === inkColor) : c.active
            return (
              <span key={c.id} role="button" className={`wb-radial-dot ${colorActive ? 'is-active' : ''} ${c.tone === 'palette' ? 'is-palette' : ''} ${c.tone === 'custom' ? 'is-custom' : ''} ${c.tone === 'picker' ? 'is-picker' : ''}`} style={{ transform: `translate(${x}px, ${y}px)`, cursor: 'pointer', ...(!isSpecialColor ? { background: c.tone } : {}) }} onClick={() => { if (!isSpecialColor) callbacks.onTertiarySelect?.('color', c.tone) }} />
            )
          })}
          {ballStrokes.map((s, i) => {
            const { x, y } = polar(terAngles[ballPenColors.length + i], TER_BTN)
            return (
              <span key={s.id} role="button" className={`wb-radial-stroke ${(runtimeDriven ? (s.w === inkWidth) : s.active) ? 'is-active' : ''}`} style={{ transform: `translate(${x}px, ${y}px)`, cursor: 'pointer' }} onClick={() => callbacks.onTertiarySelect?.('width', s.w)}>
                <i style={{ height: `${s.w}px` }} />
              </span>
            )
          })}
        </>
      )}
      {moreTer && (
        <>
          <svg className="wb-radial-svg" viewBox="-250 -250 500 500" aria-hidden="true">
            <path className="wb-arc" d={capsuleArc(MORE_TER.rin, MORE_TER.rout, moreTerAngles[0] - MORE_TER_STEP / 2 - 6, moreTerAngles[moreTerAngles.length - 1] + MORE_TER_STEP / 2 + 6)} />
            {midpoints(moreTerAngles).map((a) => (
              <path key={`mt-${a}`} className="wb-arc-sep" d={sepLine(a, MORE_TER.rin, MORE_TER.rout)} />
            ))}
          </svg>
          {moreTer.map((item, i) => {
            const Icon = iconMap[item.icon] ?? Ellipsis
            const { x, y } = polar(moreTerAngles[i], MORE_TER.btn)
            return (
              <button key={item.id} type="button" className={`wb-radial-mode wb-radial-mode--more ${item.active ? 'is-active' : ''}`} style={{ transform: `translate(${x}px, ${y}px)` }} onClick={() => callbacks.onSecondarySelect?.('more', item.id, item.label)}>
                <Icon aria-hidden="true" style={item.tone && !item.active ? { color: item.tone } : undefined} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </>
      )}
    </div>
  )
}
