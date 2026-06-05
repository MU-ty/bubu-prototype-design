// 真实课件导入引擎：PDF 直接渲染；Office 经主进程 LibreOffice 转 PDF 后渲染；视频/图片直读。
// 渲染统一用 pdf.js，把每页画成图，供导入预览与编辑器背景使用。
import * as pdfjsLib from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { assessPptxSlide, parsePptxDeck, toArrayBuffer } from './pptxRender/parseDeck.js'

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl

const OFFICE_EXT = ['ppt', 'pptx', 'doc', 'docx', 'xls', 'xlsx']
const VIDEO_EXT = ['mp4', 'mov', 'avi', 'mkv']
const IMAGE_EXT = ['png', 'jpg', 'jpeg']

export const hasDesktop = () => typeof window !== 'undefined' && !!window.bubuDesktop

export function classifyExt(ext) {
  ext = String(ext || '').toLowerCase()
  if (ext === 'pdf') return 'pdf'
  if (OFFICE_EXT.includes(ext)) return 'office'
  if (VIDEO_EXT.includes(ext)) return 'video'
  if (IMAGE_EXT.includes(ext)) return 'image'
  return 'unknown'
}

function toUint8(bytes) {
  if (!bytes) return new Uint8Array()
  if (bytes instanceof Uint8Array) return bytes
  if (bytes instanceof ArrayBuffer) return new Uint8Array(bytes)
  if (Array.isArray(bytes)) return new Uint8Array(bytes)
  if (bytes.data) return new Uint8Array(bytes.data) // 序列化后的 Node Buffer
  return new Uint8Array(bytes)
}

export function formatSize(bytes) {
  if (!bytes) return ''
  const mb = bytes / 1024 / 1024
  if (mb >= 1) return `${mb.toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

// 把 PDF 字节渲染成逐页图片（dataURL）
export async function renderPdfBytes(bytes, { scale = 1.5, maxPages = 0, onProgress } = {}) {
  const data = toUint8(bytes)
  const pdf = await pdfjsLib.getDocument({ data }).promise
  const total = pdf.numPages
  const count = maxPages > 0 ? Math.min(maxPages, total) : total
  const pages = []
  for (let i = 1; i <= count; i++) {
    const page = await pdf.getPage(i)
    const viewport = page.getViewport({ scale })
    const canvas = document.createElement('canvas')
    canvas.width = Math.ceil(viewport.width)
    canvas.height = Math.ceil(viewport.height)
    const ctx = canvas.getContext('2d')
    await page.render({ canvasContext: ctx, viewport }).promise
    pages.push({
      page: i,
      dataUrl: canvas.toDataURL('image/jpeg', 0.82),
      w: canvas.width,
      h: canvas.height
    })
    onProgress?.(i, total)
  }
  return { pageCount: total, pages }
}

async function parsePickedFile(picked, { onStage, onRenderProgress } = {}) {
  const { filePath, fileName, ext, size } = picked
  const kind = classifyExt(ext)
  const base = { name: fileName, ext, size, kind, filePath }
  const emitStage = (stage, detail) => onStage?.(stage, { fileName, ext, size, detail })

  if (kind === 'video') {
    emitStage('read', `读取视频文件 ${formatSize(size)}`)
    const bytes = await window.bubuDesktop.readFileBytes(filePath)
    const mime = ext === 'mov' ? 'video/quicktime' : ext === 'avi' ? 'video/x-msvideo' : ext === 'mkv' ? 'video/x-matroska' : 'video/mp4'
    const videoUrl = URL.createObjectURL(new Blob([toUint8(bytes)], { type: mime }))
    return { ...base, pageCount: 1, video: true, pages: [{ page: 1, videoUrl }] }
  }

  if (kind === 'image') {
    emitStage('read', `读取图片文件 ${formatSize(size)}`)
    const bytes = await window.bubuDesktop.readFileBytes(filePath)
    const url = URL.createObjectURL(new Blob([toUint8(bytes)]))
    return { ...base, pageCount: 1, pages: [{ page: 1, dataUrl: url }] }
  }

  if (kind === 'pdf') {
    emitStage('read', `读取 PDF 文件 ${formatSize(size)}`)
    const bytes = await window.bubuDesktop.readFileBytes(filePath)
    emitStage('render', '开始逐页渲染 PDF')
    const result = await renderPdfBytes(bytes, { onProgress: onRenderProgress })
    return { ...base, ...result }
  }

  if (kind === 'office') {
    let pptxDeck = null
    let pptxBlobUrls = []
    if (ext === 'pptx') {
      emitStage('parse-pptx', '解析 PPTX 可编辑层与媒体资源')
      try {
        const sourceBytes = await window.bubuDesktop.readFileBytes(filePath)
        pptxDeck = await parsePptxDeck(toArrayBuffer(sourceBytes), { urlSink: pptxBlobUrls })
      } catch (error) {
        console.warn('[pptx-editable-parse-failed]', error)
        pptxDeck = null
        pptxBlobUrls = []
      }
    }
    emitStage('convert', '转换为高保真预览 PDF')
    const { bytes } = await window.bubuDesktop.officeToPdf(filePath)
    emitStage('render', '开始逐页渲染预览')
    const result = await renderPdfBytes(bytes, { onProgress: onRenderProgress })
    if (pptxDeck?.slides?.length) {
      const pages = result.pages.map((page, index) => {
        const pptxSlide = pptxDeck.slides[index]
        if (!pptxSlide) return page
        const assessed = assessPptxSlide(pptxSlide)
        return {
          ...page,
          pptxElements: pptxSlide.elements || [],
          pptxFill: pptxSlide.fill,
          pptxSize: pptxDeck.size,
          renderMode: assessed.mode,
          renderReason: assessed.reason
        }
      })
      return {
        ...base,
        ...result,
        pages,
        pptxEditable: true,
        pptxSize: pptxDeck.size,
        pptxParseMs: pptxDeck.parseMs,
        pptxBlobUrls
      }
    }
    return { ...base, ...result }
  }

  const err = new Error('暂不支持的文件类型：.' + ext)
  err.code = 'UNSUPPORTED'
  throw err
}

export async function parseCoursewareFilePath(filePath, options = {}) {
  if (!hasDesktop()) {
    const err = new Error('请在桌面应用中导入文件（Office/视频解析需要桌面端 LibreOffice 支持）')
    err.code = 'NO_DESKTOP'
    throw err
  }
  const fileName = String(filePath || '').split(/[\\/]/).pop() || '未命名文件'
  const ext = (fileName.split('.').pop() || '').toLowerCase()
  return parsePickedFile({ filePath, fileName, ext, size: options.size || 0 }, options)
}

// 选择文件并解析为统一结构 { name, ext, size, kind, pageCount, pages[], video? }
export async function pickAndParse({ onStage, onRenderProgress } = {}) {
  if (!hasDesktop()) {
    const err = new Error('请在桌面应用中导入文件（Office/视频解析需要桌面端 LibreOffice 支持）')
    err.code = 'NO_DESKTOP'
    throw err
  }
  onStage?.('picking', { detail: '等待选择本地课件文件' })
  const picked = await window.bubuDesktop.openCoursewareFile()
  if (!picked) return null
  return parsePickedFile(picked, { onStage, onRenderProgress })
}

// 把解析结果暂存，供编辑器读取（Stage5 衔接用）
const IMPORT_KEY = 'bubu:imported-deck'
export function stashImportedDeck(deck) {
  try { window.__bubuImportedDeck = deck } catch {}
  try {
    // dataUrl 体积大，sessionStorage 仅存元信息 + 页图引用走内存
    sessionStorage.setItem(IMPORT_KEY, JSON.stringify({ name: deck.name, kind: deck.kind, pageCount: deck.pageCount, at: Date.now() }))
  } catch {}
}
export function readImportedDeck() {
  if (typeof window !== 'undefined' && window.__bubuImportedDeck) return window.__bubuImportedDeck
  return null
}

// 调试钩子：便于在桌面端直接验证导入管线
if (typeof window !== 'undefined') {
  window.__bubuImport = { renderPdfBytes, pickAndParse, parseCoursewareFilePath, classifyExt, stashImportedDeck, readImportedDeck }
}
