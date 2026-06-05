import { api } from './api.js'

function splitKnowledgePoints(value, meta) {
  if (Array.isArray(meta?.knowledgePoints) && meta.knowledgePoints.length) {
    return meta.knowledgePoints.map(String)
  }
  if (!value) return []
  return String(value)
    .split(/[；;]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

export function parseChoiceContent(content = '') {
  const text = String(content || '')
  const marker = text.search(/(?<![0-9A-Za-z])[A-D][\.、．]\s*/)
  if (marker < 0) return { stem: text, options: [] }
  const stem = text.slice(0, marker).trim()
  const optionPart = text.slice(marker)
  const chunks = optionPart.split(/(?<![0-9A-Za-z])([A-D])[\.、．]\s*/)
  const options = []
  for (let index = 1; index < chunks.length; index += 2) {
    const letter = chunks[index]
    const body = (chunks[index + 1] || '').trim()
    options.push(`${letter}. ${body}`.trim())
  }
  return { stem: stem || text, options }
}

function mapQuestion(q, index = 0) {
  const legacyId = q.legacyId || q.id
  const numberMatch = String(legacyId).match(/(\d+)/)
  let content = q.content
  let options = q.options || []
  if (q.type === '选择题' && (!options.length || content.includes('A.'))) {
    const parsed = parseChoiceContent(q.content)
    if (parsed.options.length) {
      content = parsed.stem
      options = parsed.options
    }
  }
  return {
    id: legacyId,
    apiId: q.id,
    number: numberMatch ? Number(numberMatch[1]) : index + 1,
    content,
    type: q.type,
    difficulty: q.difficulty || '适中',
    knowledgePoints: splitKnowledgePoints(q.knowledgePoint, q.meta),
    knowledgeText: q.knowledgePoint || '',
    chapterId: q.chapterId || '',
    score: q.score || 0,
    estimatedMinutes: q.meta?.estimatedMinutes || 5,
    scene: q.meta?.scene || '作业',
    source: q.source || '校本题库',
    lines: q.lines || [],
    options,
    answer: q.answer || '',
  }
}

export async function listQuestions(params = {}) {
  const data = await api.get('/questions', {
    params: {
      pageSize: params.pageSize || 50,
      page: params.page || 1,
      keyword: params.keyword,
      type: params.type && params.type !== '全部' ? params.type : undefined,
      knowledgePoint: params.knowledgePoint,
      chapterId: params.chapterId,
    },
  })

  return {
    items: (data.items || []).map((item, index) => mapQuestion(item, index)),
    total: data.total || 0,
    page: data.page || 1,
    pageSize: data.pageSize || 50,
  }
}
