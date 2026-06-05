import { useMemo } from 'react'

const cx = (...classes) => classes.filter(Boolean).join(' ')

function toPercent(value, total) {
  const numeric = Number(value || 0)
  return `${(numeric / Math.max(1, total)) * 100}%`
}

function elementStyle(element, size, scale) {
  const left = element.x ?? element.left ?? 0
  const top = element.y ?? element.top ?? 0
  const width = element.w ?? element.width ?? 120
  const height = element.h ?? element.height ?? 40

  return {
    left: toPercent(left, size.width),
    top: toPercent(top, size.height),
    width: toPercent(width, size.width),
    minHeight: toPercent(height, size.height),
    fontSize: element.fontSize ? `${Number(element.fontSize) * scale}px` : undefined,
    color: element.color || element.fontColor || undefined,
    background: element.fill || element.background || undefined,
    borderColor: element.borderColor || element.stroke || undefined,
    borderWidth: element.borderWidth || element.strokeWidth ? `${element.borderWidth || element.strokeWidth}px` : undefined,
    borderStyle: element.borderColor || element.stroke ? 'solid' : undefined,
    borderRadius: element.radius ? `${element.radius}px` : undefined,
    textAlign: element.align || element.textAlign || undefined
  }
}

function renderElement(element) {
  const kind = element.kind || element.type
  const text = element.text || element.body || element.value || ''

  if (kind === 'image' || element.src || element.url || element.dataUrl) {
    const src = element.src || element.url || element.dataUrl
    return <img src={src} alt={element.alt || ''} draggable={false} className="h-full w-full object-contain" />
  }

  if (kind === 'shape') {
    return <div className="h-full w-full" />
  }

  return (
    <div className="whitespace-pre-wrap break-words leading-snug">
      {text}
    </div>
  )
}

export default function PptxSlideRenderer({
  elements = [],
  size = { width: 960, height: 540 },
  fill = '#ffffff',
  scale = 1,
  selectedId,
  interactive = false,
  onSelect,
  onElementChange
}) {
  const canvasStyle = useMemo(() => ({
    width: `${size.width * scale}px`,
    height: `${size.height * scale}px`,
    background: fill || '#ffffff'
  }), [fill, scale, size.height, size.width])

  return (
    <div className="flex h-full w-full items-center justify-center bg-slate-100">
      <div className="relative origin-center overflow-hidden shadow-sm" style={canvasStyle}>
        {elements.map((element, index) => {
          const id = element.id || `pptx-element-${index}`
          return (
            <div
              key={id}
              className={cx(
                'absolute overflow-hidden p-1',
                interactive && 'cursor-pointer',
                selectedId === id && 'ring-2 ring-brand-500'
              )}
              style={elementStyle(element, size, scale)}
              onClick={() => interactive && onSelect?.(id)}
              onBlur={(event) => {
                if (!interactive || !onElementChange) return
                onElementChange(id, { text: event.currentTarget.innerText })
              }}
              contentEditable={interactive && (element.kind === 'text' || element.type === 'text')}
              suppressContentEditableWarning
            >
              {renderElement(element)}
            </div>
          )
        })}
      </div>
    </div>
  )
}
