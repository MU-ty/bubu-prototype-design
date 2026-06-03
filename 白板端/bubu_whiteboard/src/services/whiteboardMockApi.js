import { mockPractice, pushTargets, runtimePages, runtimeStudents, voiceActions } from '../data/whiteboardRuntime.js'

const delay = (value) => value
const practiceSessions = new Map()
let randomCursor = 0

function pickRandomStudents(count = 6) {
  const pool = runtimeStudents.filter((student) => student.status !== 'offline')
  const start = randomCursor % Math.max(pool.length, 1)
  randomCursor += 3
  return Array.from({ length: Math.min(count, pool.length) }, (_, index) => pool[(start + index) % pool.length].id)
}

export const whiteboardMockApi = {
  getCourseware(coursewareId = 'cw-math-inequality') {
    return delay({
      coursewareId,
      title: '一元一次不等式',
      pages: runtimePages,
      readonlySource: true,
      annotationPolicy: 'annotations_saved_separately',
    })
  },

  setCoursewarePage(coursewareId, pageId) {
    return delay({
      coursewareId,
      pageId,
      syncedAt: new Date().toISOString(),
      receipt: { successCount: 39, failedCount: 3, retryableStudentIds: ['s-06', 's-18', 's-27'] },
    })
  },

  pushPractice(payload = {}) {
    const target = pushTargets.find((item) => item.id === payload.targetType) ?? pushTargets[0]
    const selectedIds = payload.targetStudentIds?.length
      ? payload.targetStudentIds
      : runtimeStudents.slice(0, 4).map((student) => student.id)
    const selectedStudentIds = target.id === 'selected'
      ? selectedIds
      : target.id === 'random'
        ? pickRandomStudents(target.count)
        : runtimeStudents.map((student) => student.id)
    const targetCount = selectedStudentIds.length
    const failedCount = Math.min(target.id === 'all' ? 3 : 1, targetCount)
    const successCount = Math.max(targetCount - failedCount, 0)
    const session = {
      sessionId: 'practice-live-001',
      targetType: target.id,
      targetLabel: target.label,
      targetCount,
      targetStudentIds: selectedStudentIds,
      phase: 'collecting',
      receipt: { successCount, failedCount, retryableStudentIds: selectedStudentIds.slice(0, failedCount) },
    }
    practiceSessions.set(session.sessionId, { ...session, progressTick: 0 })

    return delay(session)
  },

  sendCapture(payload = {}) {
    if (!payload.taskId) {
      return delay({
        blocked: true,
        reason: 'missing_capture_task',
        pushedToTablet: false,
        receipt: { successCount: 0, failedCount: 0, retryableStudentIds: [] },
      })
    }
    const taskId = payload.taskId
    return delay({
      taskId,
      pageId: payload.pageId ?? runtimePages[0].id,
      result: payload.result ?? 'send',
      source: payload.source ?? {
        type: 'courseware',
        pageId: payload.pageId ?? runtimePages[0].id,
        title: payload.title ?? '课件截图',
        capturedAt: payload.capturedAt ?? '09:54',
      },
      pushedToTablet: true,
      receipt: { successCount: 38, failedCount: 4, retryableStudentIds: ['s-06', 's-08', 's-10', 's-12'] },
    })
  },

  getPracticeProgress(sessionId = 'practice-live-001') {
    const session = practiceSessions.get(sessionId) ?? {
      targetCount: mockPractice.total,
      targetStudentIds: runtimeStudents.map((student) => student.id),
      progressTick: 0,
    }
    const nextTick = Math.min((session.progressTick ?? 0) + 1, 4)
    practiceSessions.set(sessionId, { ...session, progressTick: nextTick })
    const submitted = Math.min(session.targetCount, Math.round(session.targetCount * (0.62 + nextTick * 0.09)))
    const graded = Math.min(submitted, Math.round(submitted * (0.58 + nextTick * 0.08)))
    const activeStudentIds = new Set(session.targetStudentIds)
    const students = runtimeStudents.map((student, index) => {
      if (!activeStudentIds.has(student.id)) return { ...student, status: 'idle', review: 'pending', correct: false }
      if (index < graded) return { ...student, status: 'graded', review: index % 4 === 2 ? 'wrong' : 'correct', correct: index % 4 !== 2 }
      if (index < submitted) return { ...student, status: 'submitted', review: index % 3 === 0 ? 'partial' : 'pending', correct: false }
      return { ...student, status: index % 6 === 0 ? 'offline' : 'pending', review: 'pending', correct: false }
    })
    const correct = students.filter((student) => activeStudentIds.has(student.id) && student.review === 'correct').length
    const topStudents = students
      .filter((student) => activeStudentIds.has(student.id) && student.review === 'correct')
      .slice(0, 10)
      .map((student) => student.name)
    return delay({
      sessionId,
      total: session.targetCount,
      submitted,
      graded,
      correctRate: graded === 0 ? 0 : Math.round((correct / graded) * 100),
      students,
      topStudents,
    })
  },

  setPracticePhase(sessionId, phase) {
    const session = practiceSessions.get(sessionId)
    if (session) practiceSessions.set(sessionId, { ...session, phase })
    return delay({
      sessionId,
      phase,
      backgroundGradingContinues: phase === 'explaining',
    })
  },

  reviewStudent(sessionId, studentId, review) {
    return delay({
      sessionId,
      studentId,
      review,
      status: review === 'pending' ? 'submitted' : 'graded',
      correct: review === 'correct',
    })
  },

  finishExplaining(sessionId) {
    return delay({
      sessionId,
      phase: 'finished',
      nextCoursewarePage: runtimePages[2],
    })
  },

  parseVoiceCommand(phrase) {
    const command = voiceActions.find((item) => phrase.includes(item.phrase) || phrase.includes(item.label))
    const resolved = command ?? voiceActions.find((item) => item.id === 'unknown')
    return delay({
      ...resolved,
      transcript: phrase,
      command: {
        type: resolved.action,
        risk: resolved.risk,
        payload: resolved.payload ?? {},
      },
    })
  },
}
