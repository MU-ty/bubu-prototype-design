import { useLayoutEffect, useRef, useState } from 'react'
import ErrorBoundary from '../../components/ErrorBoundary.jsx'
import { clonePptxElement, fillToCss, safeClipPath } from './model.js'

function ElementFallback({ el }) {
  return (
    <div style={{ position: 'absolute', left: el.left, top: el.top, width: el.width, height: el.height, outline: '1px dashed #f0a', background: 'rgba(255,0,128,.05)', overflow: 'hidden', fontSize: 9, color: '#c0367a', padding: 2, pointerEvents: 'none' }}>
      ⚠ {el.type} 渲染失败
    </div>
  )
}

function AutoFitContent({ html, boxW, boxH, align, autoFit, editing, onBlur }) {
  const ref = useRef(null)
  const [fit, setFit] = useState({ scale: 1, wrap: false })

  useLayoutEffect(() => {
    if (editing) {
      setFit({ scale: 1, wrap: true })
      const editableNode = ref.current
      if (editableNode) {
        requestAnimationFrame(() => {
          editableNode.focus()
          const selection = window.getSelection?.()
          const range = document.createRange?.()
          if (selection && range) {
            range.selectNodeContents(editableNode)
            range.collapse(false)
            selection.removeAllRanges()
            selection.addRange(range)
          }
        })
      }
      return
    }
    const node = ref.current
    if (!node) return
    const safe = 2
    const isShape = autoFit && autoFit.type === 'shape'
    node.style.whiteSpace = 'nowrap'
    const lineWidth = node.scrollWidth
    const wrap = lineWidth > boxW * 1.4
    node.style.whiteSpace = wrap ? 'normal' : 'nowrap'
    const scrollWidth = node.scrollWidth + safe
    const scrollHeight = node.scrollHeight + safe
    const labelGrow = isShape && !wrap
    const scale = labelGrow
      ? Math.min(1, boxW / Math.max(1, scrollWidth))
      : Math.min(1, boxW / Math.max(1, scrollWidth), boxH / Math.max(1, scrollHeight))
    setFit({ scale: scale > 0.2 ? scale : 0.2, wrap })
  }, [html, boxW, boxH, editing, autoFit])

  const originV = align === 'center' ? 'center' : align === 'flex-end' ? 'bottom' : 'top'
  return (
    <div
      ref={ref}
      contentEditable={editing}
      suppressContentEditableWarning
      onBlur={onBlur}
      style={{ outline: editing ? '1px solid rgba(47,123,255,.35)' : 'none', width: '100%', minHeight: editing ? '1em' : undefined, whiteSpace: fit.wrap ? 'normal' : 'nowrap', position: 'relative', zIndex: 1, transform: !editing && fit.scale < 1 ? `scale(${fit.scale})` : undefined, transformOrigin: `center ${originV}`, cursor: editing ? 'text' : undefined }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}


function TableEl({ el }) {
  const border = (style) => (style && style.borderWidth ? `${style.borderWidth}px ${style.borderType || 'solid'} ${style.borderColor || '#000'}` : undefined)
  const cols = el.colWidths || []
  return (
    <table style={{ width: '100%', height: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', pointerEvents: 'none' }}>
      {cols.length > 0 && <colgroup>{cols.map((width, colIndex) => <col key={colIndex} style={{ width }} />)}</colgroup>}
      <tbody>
        {(el.data || []).map((row, rowIndex) => (
          <tr key={rowIndex} style={{ height: (el.rowHeights || [])[rowIndex] }}>
            {(row || []).map((cell, colIndex) => {
              if (!cell || cell.hMerge || cell.vMerge) return null
              const borders = cell.borders || {}
              const verticalAlign = cell.vAlign === 'mid' ? 'middle' : cell.vAlign === 'down' ? 'bottom' : 'top'
              const background = cell.fillColor || cell.fill?.value || (typeof cell.fill === 'string' ? cell.fill : undefined)
              return (
                <td
                  key={colIndex}
                  colSpan={cell.colSpan > 1 ? cell.colSpan : undefined}
                  rowSpan={cell.rowSpan > 1 ? cell.rowSpan : undefined}
                  style={{ verticalAlign, borderTop: border(borders.top), borderBottom: border(borders.bottom), borderLeft: border(borders.left), borderRight: border(borders.right), background, padding: '1px 4px', overflow: 'hidden' }}
                  dangerouslySetInnerHTML={{ __html: cell.text || '' }}
                />
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function ResizeHandle({ onPointerDown, onPointerMove, onPointerUp }) {
  return (
    <div
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      style={{ position: 'absolute', right: -5, bottom: -5, width: 11, height: 11, background: '#2f7bff', border: '2px solid #fff', borderRadius: 2, cursor: 'nwse-resize', zIndex: 5 }}
    />
  )
}

function shouldShowEditableContent(el, fidelityOverlay, editing) {
  if (!fidelityOverlay) return true
  return editing || el.modifiedFromPptx
}

function EditableEl({ el, index, selected, editing, interactive, fidelityOverlay, maskBackground, onPointerDown, onPointerMove, onPointerUp, onClick, onDoubleClick, onContentChange, onEditingEnd, onResizeDown }) {
  const contentVisible = shouldShowEditableContent(el, fidelityOverlay, editing)
  const base = {
    position: 'absolute',
    left: el.left,
    top: el.top,
    width: el.width,
    height: el.height,
    transform: el.rotate ? `rotate(${el.rotate}deg)` : undefined,
    boxSizing: 'border-box',
    cursor: interactive ? (editing ? 'text' : 'move') : 'default',
    outline: selected ? '2px solid #2f7bff' : undefined,
    outlineOffset: selected ? '1px' : undefined
  }
  if (el.borderWidth && contentVisible) base.border = `${el.borderWidth}px ${el.borderType || 'solid'} ${el.borderColor || '#000'}`

  const handlers = interactive ? { onPointerDown, onPointerMove, onPointerUp, onClick, onDoubleClick } : {}
  const dataProps = {
    'data-pptx-element-index': index,
    'data-pptx-element-type': el.type,
    'data-pptx-selected': selected ? 'true' : 'false',
    'data-pptx-editing': editing ? 'true' : 'false',
    'data-pptx-content-visible': contentVisible ? 'true' : 'false'
  }
  const resizeHandle = interactive && selected && !editing ? <ResizeHandle onPointerDown={onResizeDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} /> : null

  if (el.type === 'image') {
    return (
      <div style={base} {...handlers} {...dataProps}>
        <img src={el.base64 || el.src} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none', opacity: contentVisible ? 1 : 0 }} />
        {resizeHandle}
      </div>
    )
  }

  if (el.type === 'text' || el.type === 'shape') {
    const background = fillToCss(el.fill)
    const clip = safeClipPath(el)
    const align = el.vAlign === 'mid' ? 'center' : el.vAlign === 'down' ? 'flex-end' : 'flex-start'
    const inset = el.textInset || {}
    const hasText = String(el.content || el.text || '').replace(/<[^>]+>/g, '').trim().length > 0
    const shouldMaskOriginalText = fidelityOverlay && contentVisible && hasText
    return (
      <div
        style={{ ...base, display: 'flex', flexDirection: 'column', justifyContent: align, overflow: editing ? 'auto' : 'visible', padding: `${inset.t || 0}px ${inset.r || 0}px ${inset.b || 0}px ${inset.l || 0}px` }}
        {...handlers}
        {...dataProps}
      >
        {shouldMaskOriginalText && <div style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, background: maskBackground || 'rgba(255,255,255,.92)', clipPath: clip, zIndex: 0 }} />}
        {background && <div style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, background, clipPath: clip, zIndex: 0, opacity: contentVisible ? 1 : 0 }} />}
        <div style={{ opacity: contentVisible ? 1 : 0 }}>
          <AutoFitContent
            html={el.content || ''}
            boxW={el.width - (inset.l || 0) - (inset.r || 0)}
            boxH={el.height - (inset.t || 0) - (inset.b || 0)}
            align={align}
            autoFit={el.autoFit}
            editing={editing}
            onBlur={(event) => {
              onContentChange?.({ content: event.currentTarget.innerHTML })
              onEditingEnd?.()
            }}
          />
        </div>
        {resizeHandle}
      </div>
    )
  }

  if (el.type === 'table') {
    return (
      <div style={base} {...handlers} {...dataProps}>
        <div style={{ width: '100%', height: '100%', opacity: contentVisible ? 1 : 0 }}>
          <TableEl el={el} />
        </div>
        {resizeHandle}
      </div>
    )
  }

  if (el.type === 'group') {
    return (
      <div style={{ ...base, outline: selected ? '2px solid #2f7bff' : (fidelityOverlay ? undefined : '1px dashed rgba(120,120,120,.4)') }} {...handlers} {...dataProps}>
        <div style={{ opacity: contentVisible ? 1 : 0 }}>
          {(el.elements || []).map((child, index) => <GroupChild key={index} el={child} />)}
        </div>
        {resizeHandle}
      </div>
    )
  }

  return (
    <div style={{ ...base, background: 'rgba(0,0,0,.04)', border: '1px dashed #bbb', fontSize: 10, color: '#888', display: 'grid', placeItems: 'center' }} {...handlers} {...dataProps}>
      {el.type}
      {resizeHandle}
    </div>
  )
}

function GroupChild({ el }) {
  const base = {
    position: 'absolute', left: el.left, top: el.top, width: el.width, height: el.height,
    transform: el.rotate ? `rotate(${el.rotate}deg)` : undefined, boxSizing: 'border-box', pointerEvents: 'none'
  }
  if (el.borderWidth) base.border = `${el.borderWidth}px ${el.borderType || 'solid'} ${el.borderColor || '#000'}`
  if (el.type === 'image') return <img src={el.base64 || el.src} alt="" draggable={false} style={{ ...base, objectFit: 'contain' }} />
  if (el.type === 'text' || el.type === 'shape') {
    const background = fillToCss(el.fill)
    if (background) base.background = background
    const clip = safeClipPath(el)
    if (clip) base.clipPath = clip
    const align = el.vAlign === 'mid' ? 'center' : el.vAlign === 'down' ? 'flex-end' : 'flex-start'
    const isShape = el.autoFit && el.autoFit.type === 'shape'
    const inset = el.textInset || {}
    return (
      <div style={{ ...base, display: 'flex', flexDirection: 'column', justifyContent: align, overflow: 'visible', padding: `${inset.t || 0}px ${inset.r || 0}px ${inset.b || 0}px ${inset.l || 0}px` }}>
        <AutoFitContent html={el.content || ''} boxW={el.width - (inset.l || 0) - (inset.r || 0)} boxH={el.height - (inset.t || 0) - (inset.b || 0)} align={align} autoFit={el.autoFit} editing={false} onBlur={() => {}} />
      </div>
    )
  }
  if (el.type === 'table') return <div style={base}><TableEl el={el} /></div>
  if (el.type === 'group') return <div style={base}>{(el.elements || []).map((child, index) => <GroupChild key={index} el={child} />)}</div>
  return null
}

export default function PptxSlideRenderer({ elements = [], size, fill, scale = 1, pageKey = 0, interactive = false, fidelityOverlay = false, maskBackground, selectedId = null, editingId = null, onSelect, onEditingChange, onElementChange }) {
  const dragRef = useRef(null)
  const slideElements = elements || []
  const canvasSize = size || { width: 960, height: 540 }
  const slideFill = fill

  const updateElement = (index, patch) => {
    const element = clonePptxElement(slideElements[index])
    const changed = Object.entries(patch || {}).some(([key, value]) => element?.[key] !== value)
    onElementChange?.(index, { ...element, ...patch, modifiedFromPptx: Boolean(element?.modifiedFromPptx || changed) })
  }

  const startDrag = (event, index, mode) => {
    if (!interactive) return
    event.stopPropagation()
    if (editingId === index) return
    onSelect?.(index)
    const element = slideElements[index]
    dragRef.current = { mode, index, sx: event.clientX, sy: event.clientY, left: element.left, top: element.top, width: element.width, height: element.height }
    try { event.currentTarget.setPointerCapture(event.pointerId) } catch {}
  }

  const onDragMove = (event) => {
    const drag = dragRef.current
    if (!drag) return
    const dx = (event.clientX - drag.sx) / scale
    const dy = (event.clientY - drag.sy) / scale
    if (drag.mode === 'move') updateElement(drag.index, { left: Math.round(drag.left + dx), top: Math.round(drag.top + dy) })
    else updateElement(drag.index, { width: Math.max(8, Math.round(drag.width + dx)), height: Math.max(8, Math.round(drag.height + dy)) })
  }

  const endDrag = (event) => {
    if (!dragRef.current) return
    try { event.currentTarget.releasePointerCapture(event.pointerId) } catch {}
    dragRef.current = null
  }

  return (
    <ErrorBoundary resetKey={pageKey} label="pptx-slide" fallback={<div style={{ width: canvasSize.width, height: canvasSize.height, display: 'grid', placeItems: 'center', color: '#c0367a', fontSize: 14 }}>此页可编辑层渲染失败，已回落原图</div>}>
      <div data-pptx-slide data-pptx-overlay-mode={fidelityOverlay ? 'fidelity' : 'direct'} style={{ width: canvasSize.width, height: canvasSize.height, transform: `scale(${scale})`, transformOrigin: 'top left', position: 'relative', background: fidelityOverlay ? 'transparent' : (slideFill?.value || '#fff') }} onPointerDown={() => { onSelect?.(null); onEditingChange?.(null) }}>
        {slideElements.map((element, index) => (
          <ErrorBoundary key={`${pageKey}-${element.id || element.order || index}`} resetKey={pageKey} label={`pptx-el-${index}`} fallback={<ElementFallback el={element} />}>
            <EditableEl
              el={element}
              index={index}
              interactive={interactive}
              fidelityOverlay={fidelityOverlay}
              maskBackground={maskBackground}
              selected={selectedId === index}
              editing={editingId === index}
              onPointerDown={(event) => startDrag(event, index, 'move')}
              onPointerMove={onDragMove}
              onPointerUp={endDrag}
              onClick={(event) => { if (event.detail >= 2 && interactive && (element.type === 'text' || element.type === 'shape')) { event.stopPropagation(); onSelect?.(index); onEditingChange?.(index) } }}
              onDoubleClick={(event) => { event.stopPropagation(); if (interactive && (element.type === 'text' || element.type === 'shape')) { onSelect?.(index); onEditingChange?.(index) } }}
              onContentChange={(patch) => updateElement(index, patch)}
              onEditingEnd={() => onEditingChange?.(null)}
              onResizeDown={(event) => startDrag(event, index, 'resize')}
            />
          </ErrorBoundary>
        ))}
      </div>
    </ErrorBoundary>
  )
}
