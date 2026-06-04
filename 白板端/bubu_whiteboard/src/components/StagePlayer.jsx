import { MousePointer2, Shapes, Type, Eraser, Ellipsis, ChevronLeft, ChevronRight, LogOut } from 'lucide-react'
import { courseContext, slideContent, boardTools } from '../data/whiteboardModel.js'
import FloatingBall from './FloatingBall.jsx'

const toolIconMap = { MousePointer2, Shapes, Type, Eraser, Ellipsis }

// 主授课页底图：所有边栏态/球态共用。children 作为叠加层（边栏/球/弹窗）。
// chrome=false 用于悬浮球展开态（A01-A07）：隐藏底部工具栏与常驻小球，画布更干净。
// blank=true 用于 W01 专注态：不渲染底层课件，避免课堂互动看板露出旧白板内容。
export default function StagePlayer({ children, ballCollapsed = false, chrome = true, blank = false, thoughtShift = false, showBall = true, ballSlot = null }) {
  const { subjectTag, breadcrumb, clock, page, total } = courseContext
  const s = slideContent

  return (
    <div className={`wb-stage ${chrome ? '' : 'wb-stage--clean'}`}>
      {!blank && (
        <header className="wb-topbar">
          <div className="wb-topbar-left">
            <span className="wb-subject-tag">{subjectTag}</span>
            <span className="wb-breadcrumb">{breadcrumb}</span>
          </div>
          <span className="wb-clock">{clock}</span>
        </header>
      )}

      {!blank && (
        <div className="wb-canvas">
          <div className="wb-slide">
            <div className="wb-example-row">
              <span className="wb-example-tag">{s.exampleTag}</span>
              <span className="wb-example-title">{s.title}</span>
            </div>

            <div className="wb-solve">
              <span className="wb-solve-label">解：</span>
              <div className="wb-solve-steps">
                {s.steps.map((step, i) => (
                  <span key={i} className="wb-solve-step">{step}</span>
                ))}
              </div>
            </div>

            <div className="wb-axis-label">{s.axisLabel}</div>
            <div className="wb-axis">
              <div className="wb-axis-line" />
              <div className="wb-axis-ray" style={{ left: `${((s.axisDotValue + 5) / 10) * 100}%` }} />
              <div className="wb-axis-dot" style={{ left: `${((s.axisDotValue + 5) / 10) * 100}%` }} />
              <div className="wb-axis-ticks">
                {s.axisTicks.map((t) => (
                  <span key={t} className="wb-axis-tick">{t}</span>
                ))}
              </div>
            </div>

            <div className="wb-solution">
              <span>解集：</span>
              <span className="wb-solution-value">{s.solution}</span>
            </div>

            <aside className={`wb-thought ${thoughtShift ? 'wb-thought--shift' : ''}`}>
              <strong>{s.thoughtTitle}</strong>
              {s.thoughts.map((t, i) => (
                <p key={i}>{t}</p>
              ))}
            </aside>
          </div>
        </div>
      )}

      {chrome && (
        <div className="wb-bottom">
          <div className="wb-board-tools">
            {boardTools.map((tool) => {
              const Icon = toolIconMap[tool.icon]
              return (
                <button key={tool.id} type="button" className={`wb-board-tool ${tool.active ? 'is-active' : ''}`}>
                  <Icon aria-hidden="true" />
                  <span>{tool.label}</span>
                </button>
              )
            })}
          </div>

          <div className="wb-bottom-right">
            <div className="wb-pager">
              <button type="button" aria-label="上一页"><ChevronLeft aria-hidden="true" /></button>
              <span>{page} / {total}</span>
              <button type="button" aria-label="下一页"><ChevronRight aria-hidden="true" /></button>
            </div>
            <button type="button" className="wb-end-class">
              <LogOut aria-hidden="true" /> 结束授课
            </button>
          </div>
        </div>
      )}

      {chrome && showBall && (ballSlot ?? <FloatingBall collapsed={ballCollapsed} />)}
      {children}
    </div>
  )
}
