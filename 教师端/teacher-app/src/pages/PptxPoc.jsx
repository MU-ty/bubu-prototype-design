// POC：用 pptxtojson 把真实 PPTX 解析为可编辑元素并渲染，验证保真度（临时验证页）
import { useRef, useState, useLayoutEffect, useEffect } from 'react'
import { parse } from 'pptxtojson'
import JSZip from 'jszip'
import ErrorBoundary from '../components/ErrorBoundary'

// clip-path 安全护栏：仅在 path 合法且不过长时应用，避免畸形/超大路径拖垮合成器导致渲染进程崩溃
function safeClipPath(el) {
  if (el.type !== 'shape' || !el.path || !el.shapType || el.shapType === 'rect') return undefined
  const p = String(el.path).trim()
  if (!/^[Mm]/.test(p) || p.length > 20000) return undefined
  return `path('${p}')`
}

// 元素渲染失败时的占位（不打断整页；C 方案后续可替换为该元素的 PPT 原图裁剪回落）
function ElementFallback({ el }) {
  return (
    <div style={{ position: 'absolute', left: el.left, top: el.top, width: el.width, height: el.height, outline: '1px dashed #f0a', background: 'rgba(255,0,128,.05)', overflow: 'hidden', fontSize: 9, color: '#c0367a', padding: 2, pointerEvents: 'none' }}>
      ⚠ {el.type} 渲染失败
    </div>
  )
}

const DEFAULT_FILE = 'C:\\Users\\Stardust\\Desktop\\PPT\\第四次作业\\PPT+讲稿\\合工大ppt 红色2(1).pptx'

function toArrayBuffer(bytes) {
  if (bytes instanceof ArrayBuffer) return bytes
  if (bytes instanceof Uint8Array) return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
  if (bytes?.data) return new Uint8Array(bytes.data).buffer
  return new Uint8Array(bytes).buffer
}

export default function PptxPoc() {
  const [deck, setDeck] = useState(null)
  const [idx, setIdx] = useState(0)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const [selIdx, setSelIdx] = useState(null)
  const [editIdx, setEditIdx] = useState(null)
  const inputRef = useRef(null)
  const dragRef = useRef(null)
  const scaleRef = useRef(1)
  const blobUrlsRef = useRef([])

  const runParse = async (ab) => {
    setLoading(true); setErr(''); setSelIdx(null); setEditIdx(null)
    try {
      const t0 = Date.now()
      const abForZip = ab.slice(0) // parse 可能消费 ab，提前克隆给 JSZip 提取图片填充媒体
      const json = await parse(ab, { imageMode: 'base64', videoMode: 'none', audioMode: 'none' })
      json.parseMs = Date.now() - t0
      // 释放上一份 deck 的 blob URL，再把本份图片 base64 转 blob URL（降 V8 堆压力，防内存累积白屏）
      blobUrlsRef.current.forEach((u) => { try { URL.revokeObjectURL(u) } catch {} })
      blobUrlsRef.current = []
      ;(json.slides || []).forEach((s) => {
        s.elements = sortByOrder(s.elements)
        convertImagesToBlob(s.elements, blobUrlsRef.current)
      })
      // 解析图片填充（pptxtojson 对 fill.type==='image' 只给 ref 不给数据，需从 zip 按 ref 提取）
      await resolveImageFills(json.slides || [], abForZip, blobUrlsRef.current)
      setDeck(json); setIdx(0)
    } catch (e) {
      setErr(e?.message || String(e))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => () => { blobUrlsRef.current.forEach((u) => { try { URL.revokeObjectURL(u) } catch {} }) }, [])

  const loadDefault = async () => {
    if (!window.bubuDesktop) { setErr('非桌面端，请用下方“选择 .pptx”'); return }
    setLoading(true); setErr('')
    try {
      const bytes = await window.bubuDesktop.readFileBytes(DEFAULT_FILE)
      await runParse(toArrayBuffer(bytes))
    } catch (e) { setErr(e?.message || String(e)); setLoading(false) }
  }

  const onFile = async (file) => {
    if (!file) return
    await runParse(await file.arrayBuffer())
  }

  // 测试钩子：从 evaluate 加载任意路径的 PPTX，验证多样本保真度
  useEffect(() => {
    window.__loadPptx = async (p) => {
      if (!window.bubuDesktop) return 'no desktop bridge'
      const bytes = await window.bubuDesktop.readFileBytes(p)
      await runParse(toArrayBuffer(bytes))
      return 'loaded'
    }
  }, [])

  const slides = deck?.slides || []
  const slide = slides[idx]
  const size = deck?.size || { width: 960, height: 540 }
  const scale = 900 / size.width
  scaleRef.current = scale

  const goPage = (n) => { setSelIdx(null); setEditIdx(null); setIdx(n) }

  const updateEl = (i, patch) => {
    setDeck((prev) => {
      if (!prev) return prev
      const sl = prev.slides.slice()
      const s = { ...sl[idx] }
      const els = s.elements.slice()
      els[i] = { ...els[i], ...patch }
      s.elements = els; sl[idx] = s
      return { ...prev, slides: sl }
    })
  }

  const deleteEl = (i) => {
    setDeck((prev) => {
      if (!prev) return prev
      const sl = prev.slides.slice()
      const s = { ...sl[idx] }
      s.elements = s.elements.filter((_, k) => k !== i)
      sl[idx] = s
      return { ...prev, slides: sl }
    })
    setSelIdx(null); setEditIdx(null)
  }

  const startDrag = (e, i, mode) => {
    e.stopPropagation()
    if (editIdx === i) return
    setSelIdx(i)
    const el = slide.elements[i]
    dragRef.current = { mode, i, sx: e.clientX, sy: e.clientY, left: el.left, top: el.top, w: el.width, h: el.height, moved: false }
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch {}
  }
  const onDragMove = (e) => {
    const d = dragRef.current
    if (!d) return
    const s = scaleRef.current
    const dx = (e.clientX - d.sx) / s
    const dy = (e.clientY - d.sy) / s
    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) d.moved = true
    if (d.mode === 'move') updateEl(d.i, { left: Math.round(d.left + dx), top: Math.round(d.top + dy) })
    else updateEl(d.i, { width: Math.max(8, Math.round(d.w + dx)), height: Math.max(8, Math.round(d.h + dy)) })
  }
  const endDrag = (e) => { if (dragRef.current) { try { e.currentTarget.releasePointerCapture(e.pointerId) } catch {}; dragRef.current = null } }

  const sel = selIdx != null ? slide?.elements?.[selIdx] : null

  return (
    <div className="min-h-screen bg-slate-100 p-4 text-slate-800" onKeyDown={(e) => { if ((e.key === 'Delete' || e.key === 'Backspace') && selIdx != null && editIdx == null) deleteEl(selIdx) }} tabIndex={0}>
      <div className="flex items-center gap-3 mb-3 flex-wrap">
        <h1 className="text-base font-bold">pptxtojson 可编辑样品（选中 / 拖拽 / 缩放 / 双击改字 / Delete 删）</h1>
        <button className="px-3 py-1.5 rounded bg-brand-600 text-white text-sm" onClick={loadDefault} disabled={loading}>
          {loading ? '解析中…' : '加载真实 PPTX（桌面端）'}
        </button>
        <input ref={inputRef} type="file" accept=".pptx" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
        <button className="px-3 py-1.5 rounded border border-slate-300 bg-white text-sm" onClick={() => inputRef.current?.click()}>选择 .pptx</button>
        {deck && (
          <div className="flex items-center gap-2 text-sm">
            <button className="px-2 py-1 rounded border bg-white" onClick={() => goPage(Math.max(0, idx - 1))}>上一页</button>
            <span>{idx + 1} / {slides.length}</span>
            <button className="px-2 py-1 rounded border bg-white" onClick={() => goPage(Math.min(slides.length - 1, idx + 1))}>下一页</button>
            <span className="text-slate-500">解析 {deck.parseMs}ms · {size.width}×{size.height} · 本页 {slide?.elements?.length || 0} 元素</span>
          </div>
        )}
        {err && <span className="text-red-500 text-sm">错误：{err}</span>}
      </div>

      <div className="flex gap-4 items-start">
        {slide && (
          <div className="bg-white shadow-lg" style={{ width: size.width * scale, height: size.height * scale, overflow: 'hidden', flex: 'none' }} onPointerDown={() => { setSelIdx(null); setEditIdx(null) }}>
            <ErrorBoundary resetKey={idx} label={`slide-${idx}`} fallback={<div style={{ width: size.width, height: size.height, transform: `scale(${scale})`, transformOrigin: 'top left', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#c0367a', fontSize: 14 }}>此页渲染失败，已跳过（不影响其他页）</div>}>
              <div style={{ width: size.width, height: size.height, transform: `scale(${scale})`, transformOrigin: 'top left', position: 'relative', background: slide.fill?.value || '#fff' }}>
                {(slide.elements || []).map((el, i) => (
                  <ErrorBoundary key={`${idx}-${i}`} resetKey={idx} label={`el-${idx}-${i}`} fallback={<ElementFallback el={el} />}>
                    <EditableEl
                      el={el}
                      selected={selIdx === i}
                      editing={editIdx === i}
                      onPointerDown={(e) => startDrag(e, i, 'move')}
                      onPointerMove={onDragMove}
                      onPointerUp={endDrag}
                      onDoubleClick={(e) => { e.stopPropagation(); if (el.type === 'text' || el.type === 'shape') { setSelIdx(i); setEditIdx(i) } }}
                      onContentChange={(html) => updateEl(i, { content: html })}
                      onResizeDown={(e) => startDrag(e, i, 'resize')}
                    />
                  </ErrorBoundary>
                ))}
              </div>
            </ErrorBoundary>
          </div>
        )}

        {slide && (
          <div className="w-64 bg-white rounded-lg shadow p-3 text-sm flex-none">
            <div className="font-semibold mb-2">属性 / 选中元素</div>
            {sel ? (
              <div className="space-y-1.5">
                <Row k="类型" v={sel.type + (sel.shapType ? ` (${sel.shapType})` : '')} />
                <Row k="位置" v={`x ${Math.round(sel.left)}  y ${Math.round(sel.top)}`} />
                <Row k="尺寸" v={`w ${Math.round(sel.width)}  h ${Math.round(sel.height)}`} />
                {sel.fill?.value && <Row k="填充" v={sel.fill.value} />}
                {(sel.type === 'text' || sel.type === 'shape') && <div className="text-xs text-slate-400 pt-1">双击元素可直接改文字</div>}
                <button className="mt-2 px-2 py-1 rounded bg-red-50 text-red-600 text-xs" onClick={() => deleteEl(selIdx)}>删除此元素</button>
              </div>
            ) : (
              <div className="text-slate-400 text-xs">点画布上的元素试试：单击选中→拖动/缩放，双击文字改内容，Delete 删除。空白处单击取消选中。</div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function Row({ k, v }) {
  return <div className="flex justify-between gap-2"><span className="text-slate-400">{k}</span><span className="text-slate-700 truncate max-w-[150px] text-right">{v}</span></div>
}

// 把 pptxtojson 的 fill（纯色 / 渐变）转成 CSS background
// 纯色：{ type:'color', value:'#RRGGBB' }；渐变：{ value:{ rot, path, colors:[{pos,color}] } }
function fillToCss(fill) {
  if (!fill) return null
  if (typeof fill === 'string') return fill
  // 图片填充：用 resolveImageFills 提取的 blob URL（cover 铺满，圆角由 clipPath 裁）
  if (fill.type === 'image' || (fill.value && fill.value.ref)) {
    const u = fill.value && (fill.value.resolvedUrl || (typeof fill.value.base64 === 'string' && fill.value.base64.startsWith('data:') ? fill.value.base64 : null))
    return u ? `center / cover no-repeat url("${u}")` : null
  }
  if (typeof fill.value === 'string' && fill.value) return fill.value
  const g = Array.isArray(fill.colors) ? fill : (fill.value && typeof fill.value === 'object' ? fill.value : null)
  if (g && Array.isArray(g.colors) && g.colors.length) {
    const stops = g.colors.map((c) => `${c.color}${c.pos ? ' ' + c.pos : ''}`).join(', ')
    if (g.path && g.path !== 'line') return `radial-gradient(circle, ${stops})`
    const deg = (typeof g.rot === 'number' ? g.rot : 0) + 90
    return `linear-gradient(${deg}deg, ${stops})`
  }
  return null
}

// 按 pptxtojson 的 order 字段（真实 z-order）升序排序，pptxtojson 会把图片挪到前面导致层级错乱
function sortByOrder(els) {
  if (!Array.isArray(els)) return els
  return els
    .map((e) => (e.type === 'group' && Array.isArray(e.elements) ? { ...e, elements: sortByOrder(e.elements) } : e))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
}

// base64 dataURL → blob URL：图片字节移出 V8 堆交浏览器管理，降低内存累积导致的渲染进程崩溃
function dataUrlToBlobUrl(dataUrl) {
  const comma = dataUrl.indexOf(',')
  const head = dataUrl.slice(0, comma)
  const mime = (head.match(/data:([^;]+)/) || [])[1] || 'image/png'
  const bin = atob(dataUrl.slice(comma + 1))
  const arr = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i)
  return URL.createObjectURL(new Blob([arr], { type: mime }))
}

function convertImagesToBlob(els, urlSink) {
  if (!Array.isArray(els)) return
  els.forEach((e) => {
    if (e.type === 'image' && typeof e.base64 === 'string' && e.base64.startsWith('data:')) {
      try { const u = dataUrlToBlobUrl(e.base64); e.src = u; e.base64 = undefined; urlSink.push(u) } catch {}
    }
    if (e.type === 'group' && Array.isArray(e.elements)) convertImagesToBlob(e.elements, urlSink)
  })
}

const MIME_BY_EXT = { png: 'image/png', gif: 'image/gif', bmp: 'image/bmp', svg: 'image/svg+xml', webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg' }

// 图片填充（fill.type==='image'）：pptxtojson 只给 ref，从 zip 按 ref 提取媒体转 blob URL 挂到 fill.value.resolvedUrl
async function resolveImageFills(slides, abForZip, urlSink) {
  let zip
  try { zip = await JSZip.loadAsync(abForZip) } catch { return }
  const cache = {}
  const walk = async (els) => {
    for (const e of els || []) {
      const fv = e.fill && e.fill.value
      if (e.fill && e.fill.type === 'image' && fv && fv.ref && !fv.resolvedUrl) {
        const ref = String(fv.ref).replace(/^\//, '')
        if (cache[ref] === undefined) {
          try {
            const f = zip.file(ref)
            if (f) {
              const data = await f.async('uint8array')
              const ext = ref.split('.').pop().toLowerCase()
              const u = URL.createObjectURL(new Blob([data], { type: MIME_BY_EXT[ext] || 'image/jpeg' }))
              cache[ref] = u; urlSink.push(u)
            } else cache[ref] = null
          } catch { cache[ref] = null }
        }
        if (cache[ref]) fv.resolvedUrl = cache[ref]
      }
      if (e.type === 'group' && Array.isArray(e.elements)) await walk(e.elements)
    }
  }
  for (const s of slides) await walk(s.elements)
}

// 文字自适应：内容超出文本框时整体缩放以塞入（模拟 PPT 的“缩小文字以适应”）
// autoFit.type==='shape' 即 spAutoFit（框随文字长）：不该按框高压缩、也不该误判换行，强制单行只按宽度收
function AutoFitContent({ html, boxW, boxH, align, autoFit, editing, onBlur }) {
  const ref = useRef(null)
  const [fit, setFit] = useState({ scale: 1, wrap: false })
  useLayoutEffect(() => {
    if (editing) { setFit({ scale: 1, wrap: true }); return }
    const el = ref.current
    if (!el) return
    const SAFE = 2 // scrollWidth 为整数像素，贴边时实际多出零点几像素会裁掉半个字，留安全边距
    const isShape = autoFit && autoFit.type === 'shape'
    // 先按单行测自然宽度：超过框宽 1.4 倍判为“段落”应换行；否则视为“标签/标题”保持单行
    el.style.whiteSpace = 'nowrap'
    const lineW = el.scrollWidth
    const wrap = lineW > boxW * 1.4
    el.style.whiteSpace = wrap ? 'normal' : 'nowrap'
    const sw = el.scrollWidth + SAFE
    const sh = el.scrollHeight + SAFE
    // 仅“单行 spAutoFit 标签”框随文字长、不按框高压缩（修汇报人/单位被塞进小框变超小）；
    // 段落（换行）一律按框宽高收进去，避免溢出/截断
    const labelGrow = isShape && !wrap
    const k = labelGrow
      ? Math.min(1, boxW / Math.max(1, sw))
      : Math.min(1, boxW / Math.max(1, sw), boxH / Math.max(1, sh))
    setFit({ scale: k > 0.2 ? k : 0.2, wrap })
  }, [html, boxW, boxH, editing, autoFit])
  const originV = align === 'center' ? 'center' : align === 'flex-end' ? 'bottom' : 'top'
  return (
    <div
      ref={ref}
      contentEditable={editing}
      suppressContentEditableWarning
      onBlur={onBlur}
      style={{ outline: 'none', width: '100%', whiteSpace: fit.wrap ? 'normal' : 'nowrap', position: 'relative', zIndex: 1, transform: fit.scale < 1 ? `scale(${fit.scale})` : undefined, transformOrigin: `center ${originV}` }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

// 表格渲染：pptxtojson 解析出 el.data[行][列]，每格含 text(HTML)/vAlign/borders，外层有 colWidths/rowHeights
function TableEl({ el }) {
  const bd = (s) => (s && s.borderWidth ? `${s.borderWidth}px ${s.borderType || 'solid'} ${s.borderColor || '#000'}` : undefined)
  const cols = el.colWidths || []
  return (
    <table style={{ width: '100%', height: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', pointerEvents: 'none' }}>
      {cols.length > 0 && <colgroup>{cols.map((w, ci) => <col key={ci} style={{ width: w }} />)}</colgroup>}
      <tbody>
        {(el.data || []).map((row, ri) => (
          <tr key={ri} style={{ height: (el.rowHeights || [])[ri] }}>
            {(row || []).map((cell, ci) => {
              if (!cell || cell.hMerge || cell.vMerge) return null
              const b = cell.borders || {}
              const va = cell.vAlign === 'mid' ? 'middle' : cell.vAlign === 'down' ? 'bottom' : 'top'
              const bgc = cell.fillColor || cell.fill?.value || (typeof cell.fill === 'string' ? cell.fill : undefined)
              return (
                <td
                  key={ci}
                  colSpan={cell.colSpan > 1 ? cell.colSpan : undefined}
                  rowSpan={cell.rowSpan > 1 ? cell.rowSpan : undefined}
                  style={{ verticalAlign: va, borderTop: bd(b.top), borderBottom: bd(b.bottom), borderLeft: bd(b.left), borderRight: bd(b.right), background: bgc, padding: '1px 4px', overflow: 'hidden' }}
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

function EditableEl({ el, selected, editing, onPointerDown, onPointerMove, onPointerUp, onDoubleClick, onContentChange, onResizeDown }) {
  const base = {
    position: 'absolute',
    left: el.left,
    top: el.top,
    width: el.width,
    height: el.height,
    transform: el.rotate ? `rotate(${el.rotate}deg)` : undefined,
    boxSizing: 'border-box',
    cursor: editing ? 'text' : 'move',
    outline: selected ? '2px solid #2f7bff' : undefined,
    outlineOffset: selected ? '1px' : undefined
  }
  if (el.borderWidth) base.border = `${el.borderWidth}px ${el.borderType || 'solid'} ${el.borderColor || '#000'}`

  const handlers = { onPointerDown, onPointerMove, onPointerUp, onDoubleClick }
  const resizeHandle = selected && !editing ? (
    <div
      onPointerDown={onResizeDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      style={{ position: 'absolute', right: -5, bottom: -5, width: 11, height: 11, background: '#2f7bff', border: '2px solid #fff', borderRadius: 2, cursor: 'nwse-resize', zIndex: 5 }}
    />
  ) : null

  if (el.type === 'image') {
    return (
      <div style={base} {...handlers}>
        <img src={el.base64 || el.src} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }} />
        {resizeHandle}
      </div>
    )
  }

  if (el.type === 'text' || el.type === 'shape') {
    const bg = fillToCss(el.fill)
    const clip = safeClipPath(el)
    const align = el.vAlign === 'mid' ? 'center' : el.vAlign === 'down' ? 'flex-end' : 'flex-start'
    const ti = el.textInset || {}
    const isShape = el.autoFit && el.autoFit.type === 'shape'
    return (
      <div
        style={{ ...base, display: 'flex', flexDirection: 'column', justifyContent: align, overflow: editing ? 'auto' : (isShape ? 'visible' : 'hidden'), padding: `${ti.t || 0}px ${ti.r || 0}px ${ti.b || 0}px ${ti.l || 0}px` }}
        {...handlers}
      >
        {bg && <div style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, background: bg, clipPath: clip, zIndex: 0 }} />}
        <AutoFitContent
          html={el.content || ''}
          boxW={el.width - (ti.l || 0) - (ti.r || 0)}
          boxH={el.height - (ti.t || 0) - (ti.b || 0)}
          align={align}
          autoFit={el.autoFit}
          editing={editing}
          onBlur={(e) => onContentChange(e.currentTarget.innerHTML)}
        />
        {resizeHandle}
      </div>
    )
  }

  if (el.type === 'table') {
    return (
      <div style={base} {...handlers}>
        <TableEl el={el} />
      </div>
    )
  }

  if (el.type === 'group') {
    return (
      <div style={{ ...base, outline: selected ? '2px solid #2f7bff' : '1px dashed rgba(120,120,120,.4)' }} {...handlers}>
        {(el.elements || []).map((c, i) => <GroupChild key={i} el={c} />)}
        {resizeHandle}
      </div>
    )
  }

  return (
    <div style={{ ...base, background: 'rgba(0,0,0,.04)', border: '1px dashed #bbb', fontSize: 10, color: '#888', display: 'grid', placeItems: 'center' }} {...handlers}>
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
    const bg = fillToCss(el.fill)
    if (bg) base.background = bg
    const gclip = safeClipPath(el)
    if (gclip) base.clipPath = gclip
    const align = el.vAlign === 'mid' ? 'center' : el.vAlign === 'down' ? 'flex-end' : 'flex-start'
    const isShape = el.autoFit && el.autoFit.type === 'shape'
    const ti = el.textInset || {}
    return (
      <div style={{ ...base, display: 'flex', flexDirection: 'column', justifyContent: align, overflow: isShape ? 'visible' : 'hidden', padding: `${ti.t || 0}px ${ti.r || 0}px ${ti.b || 0}px ${ti.l || 0}px` }}>
        <AutoFitContent html={el.content || ''} boxW={el.width - (ti.l || 0) - (ti.r || 0)} boxH={el.height - (ti.t || 0) - (ti.b || 0)} align={align} autoFit={el.autoFit} editing={false} onBlur={() => {}} />
      </div>
    )
  }
  if (el.type === 'group') return <div style={base}>{(el.elements || []).map((c, i) => <GroupChild key={i} el={c} />)}</div>
  return null
}
