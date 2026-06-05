import { api, API_BASE, getAccessToken } from './api.js'

const GRADIENTS = [
  'from-blue-100 to-indigo-200',
  'from-emerald-100 to-teal-200',
  'from-amber-100 to-orange-200',
  'from-rose-100 to-pink-200',
  'from-violet-100 to-purple-200',
  'from-sky-100 to-cyan-200',
]

function pickGradient(id = '') {
  let hash = 0
  for (let i = 0; i < id.length; i++) hash = (hash + id.charCodeAt(i)) % GRADIENTS.length
  return GRADIENTS[hash]
}

function mapCourseware(item) {
  return {
    id: item.id,
    title: item.title,
    pages: item.pageCount || 0,
    subject: item.subject || '数学',
    grade: item.grade || '',
    className: item.className || '',
    textbook: item.textbook || '人教版',
    lesson: item.lesson || '',
    updated: item.updatedAt ? item.updatedAt.replace('T', ' ').slice(0, 16) : '',
    status: item.syncStatus === 'synced' ? '已同步' : item.syncStatus || '已同步',
    interact: !!item.hasInteraction,
    gradient: pickGradient(item.id),
  }
}

export async function listCoursewares(params = {}) {
  const data = await api.get('/coursewares', {
    params: {
      pageSize: params.pageSize || 50,
      page: params.page || 1,
      keyword: params.keyword,
    },
  })

  return {
    items: (data.items || []).map(mapCourseware),
    total: data.total || 0,
  }
}

export async function saveCourseware(body) {
  const data = await api.post('/coursewares', body)
  return mapCourseware(data)
}

export async function updateCourseware(id, body) {
  const data = await api.patch(`/coursewares/${id}`, body)
  return mapCourseware(data)
}

export async function getCourseware(id) {
  return api.get(`/coursewares/${id}`)
}

export async function importUpload(file, { title, classId } = {}) {
  const form = new FormData()
  form.append('file', file)

  const params = new URLSearchParams()
  if (title) params.set('title', title)
  if (classId) params.set('classId', classId)

  const res = await fetch(`${API_BASE}/coursewares/import/upload?${params}`, {
    method: 'POST',
    headers: getAccessToken() ? { Authorization: `Bearer ${getAccessToken()}` } : {},
    body: form,
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const detail = data?.detail
    const message = typeof detail === 'object' ? detail.message : detail
    throw new Error(message || '上传失败')
  }
  return data
}
