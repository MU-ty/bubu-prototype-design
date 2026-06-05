import { useEffect, useRef, useState } from 'react'
import PptxSlideRenderer from '../lib/pptxRender/PptxSlideRenderer.jsx'
import { parsePptxDeck, toArrayBuffer } from '../lib/pptxRender/parseDeck.js'
import { revokeBlobUrls } from '../lib/pptxRender/model.js'

export default function PptxPoc() {
  const [deck, setDeck] = useState(null)
  const [idx, setIdx] = useState(0)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const inputRef = useRef(null)
  const blobUrlsRef = useRef([])

  const disposeCurrent = () => {
    revokeBlobUrls(blobUrlsRef.current)
    blobUrlsRef.current = []
  }

  const runParse = async (bytes) => {
    setLoading(true)
    setErr('')
    setSelectedId(null)
    setEditingId(null)
    try {
      disposeCurrent()
      const urlSink = []
      const parsed = await parsePptxDeck(bytes, { urlSink })
      blobUrlsRef.current = urlSink
      setDeck(parsed)
      setIdx(0)
    } catch (error) {
      setErr(error?.message || String(error))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => () => disposeCurrent(), [])

  useEffect(() => {
    window.__loadPptx = async (filePath) => {
      if (!window.bubuDesktop) return 'no desktop bridge'
      const bytes = await window.bubuDesktop.readFileBytes(filePath)
      await runParse(toArrayBuffer(bytes))
      return 'loaded'
    }
  }, [])

  const onFile = async (file) => {
    if (!file) return
    await runParse(await file.arrayBuffer())
  }

  const updateElement = (index, nextElement) => {
    setDeck((prev) => {
      if (!prev) return prev
      const slides = prev.slides.slice()
      const slide = { ...slides[idx] }
      const elements = (slide.elements || []).slice()
      elements[index] = nextElement
      slide.elements = elements
      slides[idx] = slide
      return { ...prev, slides }
    })
  }

  const slides = deck?.slides || []
  const slide = slides[idx]
  const size = deck?.size || { width: 960, height: 540 }
  const scale = Math.min(1, 900 / size.width)

  return (
    <div className="min-h-screen bg-slate-100 p-4 text-slate-800" tabIndex={0}>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <h1 className="text-base font-bold">PPTX Native Editing POC</h1>
        <input ref={inputRef} type="file" accept=".pptx" className="hidden" onChange={(event) => onFile(event.target.files?.[0])} />
        <button className="rounded bg-brand-600 px-3 py-1.5 text-sm text-white" onClick={() => inputRef.current?.click()} disabled={loading}>
          {loading ? '解析中…' : '选择 .pptx'}
        </button>
        {deck && (
          <div className="flex items-center gap-2 text-sm">
            <button className="rounded border bg-white px-2 py-1" onClick={() => { setSelectedId(null); setEditingId(null); setIdx(Math.max(0, idx - 1)) }}>上一页</button>
            <span>{idx + 1} / {slides.length}</span>
            <button className="rounded border bg-white px-2 py-1" onClick={() => { setSelectedId(null); setEditingId(null); setIdx(Math.min(slides.length - 1, idx + 1)) }}>下一页</button>
            <span className="text-slate-500">解析 {deck.parseMs}ms · {size.width}×{size.height} · 本页 {slide?.elements?.length || 0} 元素</span>
          </div>
        )}
        {err && <span className="text-sm text-red-500">错误：{err}</span>}
      </div>

      <div className="flex items-start gap-4">
        {slide && (
          <div className="flex-none overflow-hidden bg-white shadow-lg" style={{ width: size.width * scale, height: size.height * scale }}>
            <PptxSlideRenderer
              elements={slide.elements || []}
              size={size}
              fill={slide.fill}
              scale={scale}
              pageKey={slide.id || slide.page || idx}
              interactive
              selectedId={selectedId}
              editingId={editingId}
              onSelect={setSelectedId}
              onEditingChange={setEditingId}
              onElementChange={updateElement}
            />
          </div>
        )}
        {slide && (
          <div className="w-64 flex-none rounded-lg bg-white p-3 text-sm shadow">
            <div className="mb-2 font-semibold">选中元素</div>
            {selectedId != null ? (
              <div className="space-y-1.5">
                <Row k="类型" v={slide.elements[selectedId]?.type} />
                <Row k="位置" v={`x ${Math.round(slide.elements[selectedId]?.left || 0)} y ${Math.round(slide.elements[selectedId]?.top || 0)}`} />
                <Row k="尺寸" v={`w ${Math.round(slide.elements[selectedId]?.width || 0)} h ${Math.round(slide.elements[selectedId]?.height || 0)}`} />
              </div>
            ) : <div className="text-xs text-slate-400">单击选中、拖拽、缩放，双击文本编辑。</div>}
          </div>
        )}
      </div>
    </div>
  )
}

function Row({ k, v }) {
  return <div className="flex justify-between gap-2"><span className="text-slate-400">{k}</span><span className="max-w-[150px] truncate text-right text-slate-700">{v}</span></div>
}
