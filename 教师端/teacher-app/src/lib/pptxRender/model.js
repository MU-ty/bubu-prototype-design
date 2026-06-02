import JSZip from 'jszip'

const MIME_BY_EXT = {
  png: 'image/png',
  gif: 'image/gif',
  bmp: 'image/bmp',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg'
}

export function safeClipPath(el) {
  if (el.type !== 'shape' || !el.path || !el.shapType || el.shapType === 'rect') return undefined
  const value = String(el.path).trim()
  if (!/^[Mm]/.test(value) || value.length > 20000) return undefined
  return `path('${value}')`
}

export function fillToCss(fill) {
  if (!fill) return null
  if (typeof fill === 'string') return fill
  if (fill.type === 'image' || (fill.value && fill.value.ref)) {
    const url = fill.value && (fill.value.resolvedUrl || (typeof fill.value.base64 === 'string' && fill.value.base64.startsWith('data:') ? fill.value.base64 : null))
    return url ? `center / cover no-repeat url("${url}")` : null
  }
  if (typeof fill.value === 'string' && fill.value) return fill.value
  const gradient = Array.isArray(fill.colors) ? fill : (fill.value && typeof fill.value === 'object' ? fill.value : null)
  if (gradient && Array.isArray(gradient.colors) && gradient.colors.length) {
    const stops = gradient.colors.map((colorStop) => `${colorStop.color}${colorStop.pos ? ' ' + colorStop.pos : ''}`).join(', ')
    if (gradient.path && gradient.path !== 'line') return `radial-gradient(circle, ${stops})`
    const deg = (typeof gradient.rot === 'number' ? gradient.rot : 0) + 90
    return `linear-gradient(${deg}deg, ${stops})`
  }
  return null
}

export function sortByOrder(elements) {
  if (!Array.isArray(elements)) return elements
  return elements
    .map((element) => (element.type === 'group' && Array.isArray(element.elements) ? { ...element, elements: sortByOrder(element.elements) } : element))
    .sort((first, second) => (first.order ?? 0) - (second.order ?? 0))
}

function extractParagraphMetrics(html) {
  const source = String(html || '')
  const paragraphMatches = source.match(/<p\b[\s\S]*?<\/p>/gi)
  const blocks = paragraphMatches?.length ? paragraphMatches : [source]
  return blocks.map((block) => {
    const fontSizes = [...block.matchAll(/font-size:\s*([\d.]+)pt/gi)].map((match) => Number(match[1])).filter(Boolean)
    const lineHeights = [...block.matchAll(/line-height:\s*([\d.]+)/gi)].map((match) => Number(match[1])).filter(Boolean)
    const text = block.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim()
    return {
      text,
      fontSize: fontSizes.length ? Math.max(...fontSizes) : 14,
      lineHeight: lineHeights.length ? Math.max(...lineHeights) : 1.2
    }
  }).filter((item) => item.text)
}

function estimateTextElementHeight(element) {
  const paragraphs = extractParagraphMetrics(element.content || element.text)
  if (!paragraphs.length) return 0
  const inset = element.textInset || {}
  const textHeight = paragraphs.reduce((total, paragraph) => total + paragraph.fontSize * paragraph.lineHeight, 0)
  return Math.max(1, textHeight + (inset.t || 0) + (inset.b || 0))
}

export function normalizeZeroHeightTextElements(elements) {
  const walk = (items) => {
    for (const element of items || []) {
      const hasText = (element.type === 'text' || element.type === 'shape') && String(element.content || element.text || '').replace(/<[^>]+>/g, '').trim()
      if (hasText && Number(element.height || 0) < 1) {
        const measuredHeight = estimateTextElementHeight(element)
        if (measuredHeight > 0) {
          const anchor = element.vAlign || 'mid'
          const top = anchor === 'down'
            ? element.top - measuredHeight
            : anchor === 'mid'
              ? element.top - measuredHeight / 2
              : element.top
          element.top = Math.round(top * 1000) / 1000
          element.height = Math.round(measuredHeight * 1000) / 1000
          element.normalizedFromZeroHeight = true
        }
      }
      if (element.type === 'group' && Array.isArray(element.elements)) walk(element.elements)
    }
  }
  walk(elements)
  return elements
}

export function dataUrlToBlobUrl(dataUrl) {
  const comma = dataUrl.indexOf(',')
  const head = dataUrl.slice(0, comma)
  const mime = (head.match(/data:([^;]+)/) || [])[1] || 'image/png'
  const bin = atob(dataUrl.slice(comma + 1))
  const arr = new Uint8Array(bin.length)
  for (let index = 0; index < bin.length; index++) arr[index] = bin.charCodeAt(index)
  return URL.createObjectURL(new Blob([arr], { type: mime }))
}

export function convertImagesToBlob(elements, urlSink) {
  if (!Array.isArray(elements)) return
  elements.forEach((element) => {
    if (element.type === 'image' && typeof element.base64 === 'string' && element.base64.startsWith('data:')) {
      try {
        const url = dataUrlToBlobUrl(element.base64)
        element.src = url
        element.base64 = undefined
        urlSink?.push(url)
      } catch {}
    }
    if (element.type === 'group' && Array.isArray(element.elements)) convertImagesToBlob(element.elements, urlSink)
  })
}

export async function resolveImageFills(slides, arrayBuffer, urlSink) {
  let zip
  try { zip = await JSZip.loadAsync(arrayBuffer) } catch { return }
  const cache = {}
  const walk = async (elements) => {
    for (const element of elements || []) {
      const fillValue = element.fill && element.fill.value
      if (element.fill && element.fill.type === 'image' && fillValue && fillValue.ref && !fillValue.resolvedUrl) {
        const ref = String(fillValue.ref).replace(/^\//, '')
        if (cache[ref] === undefined) {
          try {
            const file = zip.file(ref)
            if (file) {
              const data = await file.async('uint8array')
              const ext = ref.split('.').pop().toLowerCase()
              const url = URL.createObjectURL(new Blob([data], { type: MIME_BY_EXT[ext] || 'image/jpeg' }))
              cache[ref] = url
              urlSink?.push(url)
            } else cache[ref] = null
          } catch { cache[ref] = null }
        }
        if (cache[ref]) fillValue.resolvedUrl = cache[ref]
      }
      if (element.type === 'group' && Array.isArray(element.elements)) await walk(element.elements)
    }
  }
  for (const slide of slides || []) await walk(slide.elements)
}

export function revokeBlobUrls(urls) {
  for (const url of urls || []) {
    try { URL.revokeObjectURL(url) } catch {}
  }
}

export function clonePptxElement(element) {
  if (!element) return element
  return {
    ...element,
    elements: Array.isArray(element.elements) ? element.elements.map(clonePptxElement) : element.elements,
    data: Array.isArray(element.data) ? element.data.map((row) => Array.isArray(row) ? row.map((cell) => cell ? { ...cell } : cell) : row) : element.data
  }
}

export function countUnsupportedElements(elements) {
  let unsupported = 0
  const allowed = new Set(['text', 'shape', 'image', 'group', 'table'])
  const walk = (items) => {
    for (const item of items || []) {
      if (!allowed.has(item.type)) unsupported++
      if (item.type === 'group') walk(item.elements)
    }
  }
  walk(elements)
  return unsupported
}

export function findLowFidelityElements(elements) {
  const issues = []
  const textContent = (element) => String(element.content || element.text || '').replace(/<[^>]+>/g, '').trim()
  const walk = (items, path = []) => {
    for (const [index, item] of (items || []).entries()) {
      const currentPath = [...path, index]
      const hasText = (item.type === 'text' || item.type === 'shape') && textContent(item).length > 0
      if (hasText && !item.normalizedFromZeroHeight && (Number(item.width || 0) < 1 || Number(item.height || 0) < 1)) {
        issues.push({ path: currentPath.join('.'), type: item.type, reason: '文本元素尺寸异常' })
      }
      if ((item.type === 'image' || item.type === 'table') && (Number(item.width || 0) < 1 || Number(item.height || 0) < 1)) {
        issues.push({ path: currentPath.join('.'), type: item.type, reason: '元素尺寸异常' })
      }
      if (item.type === 'group') walk(item.elements, currentPath)
    }
  }
  walk(elements)
  return issues
}
