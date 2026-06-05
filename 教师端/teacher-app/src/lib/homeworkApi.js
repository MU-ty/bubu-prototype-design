import { api } from './api.js'

function fmtDeadline(value) {
  if (!value) return '未设置'
  return String(value).replace('T', ' ').slice(0, 16)
}

function reviewState(item) {
  const submit = item.submitCount || 0
  const graded = item.reviewedCount || 0
  if (submit > 0 && graded >= submit) return '批阅中'
  return '待批阅'
}

export function mapRow(item) {
  const classTargets = item.className
    ? [{
        name: item.className,
        classId: item.classId || '',
        pubId: item.id,
        stage: item.status === 'review_pending' ? 'graded' : 'grading',
        state: item.status === 'review_pending' ? '待讲评' : reviewState(item),
        submit: item.submitCount || 0,
        graded: item.reviewedCount || 0,
        total: item.studentCount || 0,
        deadline: fmtDeadline(item.deadline),
      }]
    : []

  return {
    id: item.id,
    name: item.name,
    klass: item.className || '待选班级',
    count: item.questionCount || 0,
    deadline: fmtDeadline(item.deadline),
    created: item.updatedAt || '',
    classTargets,
    submit: item.submitCount || 0,
    total: item.studentCount || 0,
    graded: item.reviewedCount || 0,
    state: classTargets[0]?.state || '草稿',
  }
}

export async function loadHomeworkListData() {
  const [draftRes, reviewRes, lectureRes] = await Promise.all([
    api.get('/homeworks', { params: { status: 'draft', pageSize: 100 } }),
    api.get('/homeworks', { params: { status: 'published_reviewing', pageSize: 100 } }),
    api.get('/homeworks', { params: { status: 'review_pending', pageSize: 100 } }),
  ])

  return {
    未发布: (draftRes.items || []).map(mapRow),
    待批阅: (reviewRes.items || []).map(mapRow),
    待讲评: (lectureRes.items || []).map(mapRow),
  }
}

export async function createHomework({ name, classId, description }) {
  return api.post('/homeworks', { name, classId, description })
}

export async function getHomework(id) {
  const data = await api.get(`/homeworks/${id}`)
  const items = (data.questions || []).map((q, index) => ({
    id: q.legacyId || q.id,
    apiId: q.id,
    no: q.number ?? index + 1,
    stem: q.content,
    type: q.type === '解答题' || q.type === '应用题' ? '解决问题' : q.type,
    lines: q.lines || [],
    score: q.score || 0,
    kp: q.knowledgePoint || '',
    group: q.type === '解答题' || q.type === '应用题' ? '解决问题' : q.type,
  }))
  return { ...data, items }
}

export async function updateHomework(id, body) {
  return api.patch(`/homeworks/${id}`, body)
}

export async function setHomeworkQuestions(id, questionIds) {
  return api.put(`/homeworks/${id}/questions`, { questionIds }, { params: { mode: 'replace' } })
}

export async function publishHomework(id, { deadline } = {}) {
  if (deadline) {
    const iso = deadline.includes('T') ? new Date(deadline).toISOString() : deadline
    await updateHomework(id, { deadline: iso })
  }
  return api.post(`/homeworks/${id}/publish`)
}

export async function deleteHomework(id) {
  return api.delete(`/homeworks/${id}`)
}

export async function getSubmissions(homeworkId) {
  return api.get(`/homeworks/${homeworkId}/submissions`)
}

export async function gradeHomework(id) {
  return api.post(`/homeworks/${id}/reviews/batch-auto`)
}

export async function loadReviewContext(homeworkId) {
  const [hw, subs] = await Promise.all([
    getHomework(homeworkId),
    getSubmissions(homeworkId),
  ])
  const students = (subs || []).map((item, index) => ({
    id: item.studentId,
    name: item.studentName || `学生${index + 1}`,
    no: index + 1,
    submitted: !!item.submittedAt,
    status: item.status === 'reviewed' ? '已批' : item.submittedAt ? '待批' : '未提交',
    score: item.totalScore,
    submittedAt: item.submittedAt,
    answers: [],
  }))
  const submit = students.filter((s) => s.submitted).length
  const graded = students.filter((s) => s.status === '已批').length
  return {
    pubId: homeworkId,
    homeworkId,
    name: hw.name,
    className: hw.className || '',
    items: hw.items || [],
    students,
    submit,
    graded,
    maxScore: (hw.items || []).reduce((sum, item) => sum + (item.score || 0), 0),
  }
}
