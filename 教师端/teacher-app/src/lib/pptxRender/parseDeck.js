import { parse } from 'pptxtojson'
import { convertImagesToBlob, resolveImageFills, revokeBlobUrls, sortByOrder, countUnsupportedElements, findLowFidelityElements, normalizeZeroHeightTextElements } from './model.js'

export function toArrayBuffer(bytes) {
  if (bytes instanceof ArrayBuffer) return bytes
  if (bytes instanceof Uint8Array) return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
  if (bytes?.data) return new Uint8Array(bytes.data).buffer
  return new Uint8Array(bytes).buffer
}

export async function parsePptxDeck(bytes, { urlSink = [] } = {}) {
  const source = toArrayBuffer(bytes)
  const arrayBuffer = source.slice(0)
  const startedAt = Date.now()
  const json = await parse(source, { imageMode: 'base64', videoMode: 'none', audioMode: 'none' })
  json.parseMs = Date.now() - startedAt
  for (const slide of json.slides || []) {
    slide.elements = sortByOrder(slide.elements || [])
    normalizeZeroHeightTextElements(slide.elements)
    convertImagesToBlob(slide.elements, urlSink)
  }
  await resolveImageFills(json.slides || [], arrayBuffer, urlSink)
  return json
}

export function assessPptxSlide(slide) {
  const unsupported = countUnsupportedElements(slide?.elements || [])
  if (unsupported > 0) return { mode: 'image', reason: `含 ${unsupported} 个暂不支持元素` }
  const lowFidelity = findLowFidelityElements(slide?.elements || [])
  if (lowFidelity.length > 0) return { mode: 'image', reason: `含 ${lowFidelity.length} 个尺寸异常元素，回落原图保真` }
  return { mode: 'editable', reason: '文本/形状/图片/表格可编辑' }
}

export function disposeParsedDeck(deck) {
  revokeBlobUrls(deck?.blobUrls)
}
