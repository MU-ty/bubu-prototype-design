import { useRef, useState } from 'react'
import {
  FlaskConical, X, Info, FileText,
  Ruler, Grid3x3, Columns3, ArrowRightLeft, Triangle, FlipHorizontal2, RotateCw,
  Type, PenLine, BookText, Languages, MessageCircle, Quote, SpellCheck,
  Mic, BookOpen, Clock, Volume2, Magnet, Atom, Beaker, Zap, Microscope,
} from 'lucide-react'

const iconMap = {
  Ruler, Grid3x3, Columns3, ArrowRightLeft, Triangle, FlipHorizontal2, RotateCw, FileText,
  Type, PenLine, BookText, Languages, MessageCircle, Quote, SpellCheck,
  Mic, BookOpen, Clock, Volume2, Magnet, Atom, Beaker, Zap, Microscope,
}

// 学科工具窗：点二环学科后弹出的深色工具窗。功能为演示占位，仅窗本体 + ×关闭 + header 可拖动。
export default function SubjectToolWindow({ subject = {}, onClose, initialPos = null }) {
  const [pos, setPos] = useState(initialPos)
  const dragRef = useRef(null)

  const handleHeaderDown = (event) => {
    if (event.target.closest('.wb-tool-x-btn')) return
    const startX = event.clientX
    const startY = event.clientY
    const base = pos ?? { x: 60, y: 330 }
    dragRef.current = { startX, startY, baseX: base.x, baseY: base.y }
    try { event.currentTarget.setPointerCapture?.(event.pointerId) } catch {}
  }
  const handleHeaderMove = (event) => {
    if (!dragRef.current) return
    const { startX, startY, baseX, baseY } = dragRef.current
    setPos({ x: baseX + (event.clientX - startX), y: baseY + (event.clientY - startY) })
  }
  const handleHeaderUp = (event) => {
    dragRef.current = null
    try { event.currentTarget.releasePointerCapture?.(event.pointerId) } catch {}
  }

  const tools = subject.tools ?? []
  return (
    <div className="wb-tool-win" data-subject={subject.id} style={pos ? { left: `${pos.x}px`, top: `${pos.y}px` } : undefined}>
      <header
        onPointerDown={handleHeaderDown}
        onPointerMove={handleHeaderMove}
        onPointerUp={handleHeaderUp}
        onPointerCancel={handleHeaderUp}
        style={{ cursor: 'grab', touchAction: 'none' }}
      >
        <FlaskConical aria-hidden="true" /> <strong>{subject.label ?? ''}工具</strong>
        <button
          type="button"
          className="wb-tool-x-btn"
          aria-label="关闭学科工具窗"
          onClick={onClose}
          style={{ marginLeft: 'auto', display: 'inline-flex', background: 'transparent', border: 'none', padding: 0, cursor: 'pointer' }}
        >
          <X className="wb-tool-x" aria-hidden="true" />
        </button>
      </header>
      <div className="wb-tool-grid">
        {tools.map(([label, iconName]) => {
          const Icon = iconMap[iconName] ?? FileText
          return (
            <button key={label} type="button">
              <Icon aria-hidden="true" /><span>{label}</span>
            </button>
          )
        })}
      </div>
      <div className="wb-tool-foot"><Info aria-hidden="true" /> 工具窗口不遮挡讲解内容，可拖动</div>
    </div>
  )
}
