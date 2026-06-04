// 白板端真实课件导入引擎（浏览器 File 版）：
// - PDF：浏览器 pdf.js 直接逐页渲染成图。
// - Office(PPT/PPTX/DOC/DOCX/XLS/XLSX)：POST 到本地 Node 旁路服务，LibreOffice 转 PDF 后回传，再 pdf.js 渲染。
// 真转换需本机 LibreOffice + 运行 `npm run convert`（旁路服务，默认 http://localhost:4191）。
import * as pdfjsLib from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl

const OFFICE_EXT = ['ppt', 'pptx', 'doc', 'docx', 'xls', 'xlsx']

export const CONVERT_ENDPOINT =
  (typeof window !== 'undefined' && window.__BUBU_CONVERT_URL) || 'http://localhost:4191/convert'

export function classifyExt(ext) {
  ext = String(ext || '').toLowerCase()
  if (ext === 'pdf') return 'pdf'
  if (OFFICE_EXT.includes(ext)) return 'office'
  return 'unknown'
}

export function formatSize(bytes) {
  if (!bytes) return ''
  const mb = bytes / 1024 / 1024
  if (mb >= 1) return `${mb.toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

function toUint8(bytes) {
  if (!bytes) return new Uint8Array()
  if (bytes instanceof Uint8Array) return bytes
  if (bytes instanceof ArrayBuffer) return new Uint8Array(bytes)
  return new Uint8Array(bytes)
}

// 把 PDF 字节渲染成逐页图片（dataURL）
export async function renderPdfBytes(bytes, { scale = 1.6, onProgress } = {}) {
  const data = toUint8(bytes)
  const pdf = await pdfjsLib.getDocument({ data }).promise
  const total = pdf.numPages
  const pages = []
  for (let i = 1; i <= total; i++) {
    const page = await pdf.getPage(i)
    const viewport = page.getViewport({ scale })
    const canvas = document.createElement('canvas')
    canvas.width = Math.ceil(viewport.width)
    canvas.height = Math.ceil(viewport.height)
    const ctx = canvas.getContext('2d')
    await page.render({ canvasContext: ctx, viewport }).promise
    pages.push({ page: i, dataUrl: canvas.toDataURL('image/jpeg', 0.85), w: canvas.width, h: canvas.height })
    onProgress?.(i, total)
  }
  return { pageCount: total, pages }
}

// Office → PDF：走本地 Node + LibreOffice 旁路服务
async function convertOfficeToPdf(file) {
  let res
  try {
    res = await fetch(CONVERT_ENDPOINT, {
      method: 'POST',
      headers: {
        'content-type': 'application/octet-stream',
        'x-filename': encodeURIComponent(file.name),
      },
      body: file,
    })
  } catch (networkErr) {
    const err = new Error('转换服务未启动，无法转换 Office 课件')
    err.code = 'NO_SERVER'
    throw err
  }
  if (!res.ok) {
    const detail = await res.text().catch(() => '')
    const err = new Error(detail || `转换服务返回 ${res.status}`)
    err.code = res.status === 503 ? 'NO_LIBREOFFICE' : 'CONVERT_FAIL'
    throw err
  }
  return await res.arrayBuffer()
}

// 导入一个 File，返回统一结构 { name, ext, kind, pageCount, pages:[{page,dataUrl,w,h}] }
export async function importFile(file, { onStage, onProgress } = {}) {
  const ext = (file.name.split('.').pop() || '').toLowerCase()
  const kind = classifyExt(ext)
  const base = { name: file.name, ext, kind, size: file.size }

  if (kind === 'pdf') {
    onStage?.('render', `读取 PDF（${formatSize(file.size)}）· 逐页渲染`)
    const buf = await file.arrayBuffer()
    const result = await renderPdfBytes(buf, { onProgress })
    return { ...base, ...result }
  }

  if (kind === 'office') {
    onStage?.('convert', 'LibreOffice 转换 PPT → PDF…')
    const pdfBuf = await convertOfficeToPdf(file)
    onStage?.('render', '逐页渲染预览…')
    const result = await renderPdfBytes(pdfBuf, { onProgress })
    return { ...base, ...result }
  }

  const err = new Error(`暂不支持的文件类型：.${ext}`)
  err.code = 'UNSUPPORTED'
  throw err
}
