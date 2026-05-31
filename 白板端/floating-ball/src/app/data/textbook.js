import textbookManifest from './textbook-manifest.json'

export const SUBJECT_COLORS = {
  语文: '#e65a3a',
  数学: '#2c6bff',
  英语: '#23c06b',
  科学: '#36b5c0',
  道德与法治: '#9d5af5',
  美术: '#f5943a',
  音乐: '#e54d70',
  信息科技: '#0f8b8d',
}

const STUDENT_ASSET_ROOT = /^assets\/images\//

function toPublicAssetPath(path) {
  return `textbook_assets/${String(path || '').replace(STUDENT_ASSET_ROOT, '')}`
}

function pageAssetPath(pattern, index) {
  return toPublicAssetPath(pattern).replace('###', String(index + 1).padStart(3, '0'))
}

function displayName(book) {
  const edition = book.edition && book.edition !== '2024版' ? `（${book.edition}）` : ''
  return `${book.subject}${edition} ${book.grade}年级${book.semester}`
}

function hydrateBook(book) {
  const pageCount = Number(book.pageCount) || 0
  const bodyStartPageIndex = Number(book.bodyStartPageIndex) || 0
  const bodyPageCount = Number(book.bodyPageCount) || Math.max(pageCount - bodyStartPageIndex, pageCount)

  return {
    ...book,
    pageCount,
    bodyStartPageIndex,
    bodyPageCount,
    coverPageIndex: Number(book.coverPageIndex) || 0,
    color: SUBJECT_COLORS[book.subject] || '#2c6bff',
    displayName: displayName(book),
    shortName: `${book.subject} ${book.grade}年级${book.semester}`,
    coverAsset: toPublicAssetPath(book.cover),
    pageAssets: Array.from({ length: pageCount }, (_, index) => pageAssetPath(book.pagePattern, index)),
  }
}

export const TEXTBOOK_CATALOG = textbookManifest.map(hydrateBook)

export const TEXTBOOK_META = {
  press: '学生端真实教材库',
  grade: '五年级',
  subject: '全科',
  unit: `已接入 ${TEXTBOOK_CATALOG.length} 本真实教材`,
}

export const TEXTBOOK_SUBJECTS = [
  '全部',
  ...TEXTBOOK_CATALOG.reduce((subjects, book) => (
    subjects.includes(book.subject) ? subjects : [...subjects, book.subject]
  ), []),
]

export const RECENT_READING = {
  textbookId: 'g5-up-shuxue',
  bodyPage: 45,
}

export function assetUrl(assetPath) {
  if (!assetPath) return ''
  return `${import.meta.env.BASE_URL || './'}${assetPath}`
}

export function getTextbooksBySubject(subject) {
  if (!subject || subject === '全部') return TEXTBOOK_CATALOG
  return TEXTBOOK_CATALOG.filter((book) => book.subject === subject)
}

export function pageDisplayLabel(book, pageIndex, compact = false) {
  if (!book || pageIndex < 0 || pageIndex >= book.pageCount) {
    return compact ? '-' : '未导入'
  }

  const bodyPage = pageIndex - book.bodyStartPageIndex + 1
  if (bodyPage >= 1) return compact ? `${bodyPage}` : `第 ${bodyPage} 页`
  if (pageIndex === book.coverPageIndex) return '封面'
  if (bodyPage === 0) return compact ? '正文前' : '正文前页'
  return compact ? `前${pageIndex + 1}` : `前置页 ${pageIndex + 1}`
}

export function pageRangeLabel(book, pageIndexes) {
  if (!book || !pageIndexes.length) return '0 / 0'
  const labels = pageIndexes.map((page) => pageDisplayLabel(book, page, true))
  const range = labels.length === 1 ? labels[0] : `${labels[0]}-${labels[labels.length - 1]}`
  return `${range} / 正文 ${book.bodyPageCount} 页`
}

export function initialPageForBook(book) {
  if (!book) return 0
  if (book.id === RECENT_READING.textbookId) {
    return Math.min(book.pageCount - 1, book.bodyStartPageIndex + RECENT_READING.bodyPage - 1)
  }
  return Math.min(book.pageCount - 1, Math.max(0, book.bodyStartPageIndex))
}
