import {
  mockPractice,
  pushTargets,
  runtimeCloudLibrary,
  runtimeCloudStorage,
  runtimeClassroomSession,
  runtimeHomeDeviceChecklist,
  runtimePages,
  runtimeStudents,
  runtimeTeacherAccounts,
  voiceActions,
} from '../data/whiteboardRuntime.js'

const delay = (value) => value
const practiceSessions = new Map()
const messageReceiptHistory = []
const annotationCopies = []
let randomCursor = 0

function mockMeta(endpoint) {
  return {
    requestId: `mock-${Date.now()}-${Math.round(Math.random() * 9999)}`,
    source: 'mock',
    version: 'whiteboard-mvp-20260604',
    endpoint,
    timestamp: new Date().toISOString(),
  }
}

function withMockMeta(data, endpoint) {
  const meta = mockMeta(endpoint)
  return {
    ...data,
    data,
    error: null,
    meta,
  }
}

function pickRandomStudents(count = 6) {
  const pool = runtimeStudents.filter((student) => student.status !== 'offline')
  const start = randomCursor % Math.max(pool.length, 1)
  randomCursor += 3
  return Array.from({ length: Math.min(count, pool.length) }, (_, index) => pool[(start + index) % pool.length].id)
}

function getTeacherAccount(teacherId = 'teacher-xu') {
  return runtimeTeacherAccounts.find((teacher) => teacher.id === teacherId) ?? runtimeTeacherAccounts[0]
}

function buildTeacherSession(teacherId = 'teacher-xu') {
  const teacher = getTeacherAccount(teacherId)
  return {
    teacher: {
      id: teacher.id,
      name: teacher.name,
      avatar: teacher.avatar,
      subject: teacher.subject,
      account: teacher.account,
    },
    classInfo: teacher.classInfo,
    lesson: teacher.lesson,
    nextLesson: teacher.nextLesson,
    scheduleToday: teacher.scheduleToday,
    cloudSummary: teacher.cloudSummary,
    preClassNotice: teacher.preClassNotice,
    device: runtimeHomeDeviceChecklist,
  }
}

function buildStudentConnections(scenario = 'current') {
  return runtimeStudents.map((student, index) => {
    const forcedOffline = scenario === 'mixed' && [5, 13, 21, 28].includes(index)
    const forcedAbnormal = scenario === 'mixed' && [0, 10, 17].includes(index)
    const offline = forcedOffline || student.status === 'offline'
    return {
      ...student,
      connectionStatus: offline ? 'offline' : forcedAbnormal ? 'abnormal' : 'online',
      deviceType: index % 3 === 0 ? 'pad' : index % 3 === 1 ? 'tablet' : 'student-app',
      lastHeartbeatAt: offline ? '09:32:18' : forcedAbnormal ? '09:44:02' : `09:${String(50 + (index % 8)).padStart(2, '0')}:${String(10 + index).padStart(2, '0')}`,
      locked: false,
      isCasting: false,
      castState: 'idle',
      receiptState: offline ? 'failed' : forcedAbnormal ? 'retryable' : 'received',
      messageReceipt: {
        lastMessageId: scenario === 'mixed' ? 'preclass-reminder' : 'class-precheck',
        delivered: !offline,
        retryable: offline || forcedAbnormal,
      },
    }
  })
}

function typeFromCloudTab(tab = 'courseware') {
  if (tab === 'homework') return 'homework'
  if (tab === 'record') return 'record'
  return 'courseware'
}

function normalizeCloudResource(item) {
  return {
    ...item,
    title: item.displayTitle ?? item.title,
    fileTitle: item.title,
    isHomework: item.type === 'homework',
    isRecord: item.type === 'record',
    readonlyLabel: item.readonly ? '只读源文件' : '可编辑',
    sourceLayerPolicy: item.readonly ? 'source_readonly' : 'source_editable',
    sourceChecksumBefore: item.sourceChecksum,
    sourceChecksumAfter: item.sourceChecksum,
  }
}

function findCloudResource(resourceId) {
  return runtimeCloudLibrary.find((item) => item.id === resourceId) ?? null
}

function denyCloudAction({ resourceId, teacherId, action, reason }) {
  const messages = {
    resource_not_found: '资源不存在或已被移除',
    resource_not_owned: '该资源不属于当前教师账号',
    action_not_allowed: '当前资源不支持该操作',
    source_readonly: '源文件只读，白板端不能编辑教师云空间源文件',
  }
  return {
    allowed: false,
    resourceId,
    teacherId,
    action,
    reason,
    message: messages[reason] ?? '云空间操作被拒绝',
    readonlySource: true,
    sourceMutated: false,
    sourceChecksumBefore: null,
    sourceChecksumAfter: null,
  }
}

function authorizeCloudAction({ resourceId, teacherId = 'teacher-xu', action }) {
  const rawResource = findCloudResource(resourceId)
  if (!rawResource) {
    return { denied: denyCloudAction({ resourceId, teacherId, action, reason: 'resource_not_found' }) }
  }
  if (rawResource.ownerTeacherId !== teacherId) {
    return { denied: denyCloudAction({ resourceId, teacherId, action, reason: 'resource_not_owned' }) }
  }
  if (action && !(rawResource.allowedActions ?? []).includes(action)) {
    return {
      denied: {
        ...denyCloudAction({ resourceId, teacherId, action, reason: 'action_not_allowed' }),
        resourceTitle: rawResource.displayTitle ?? rawResource.title,
        sourceChecksumBefore: rawResource.sourceChecksum,
        sourceChecksumAfter: rawResource.sourceChecksum,
      },
    }
  }
  return { resource: normalizeCloudResource(rawResource) }
}

function cloudOpenArgs(resourceIdOrOptions, mode = 'open') {
  if (typeof resourceIdOrOptions === 'object' && resourceIdOrOptions !== null) {
    return {
      teacherId: resourceIdOrOptions.teacherId ?? 'teacher-xu',
      resourceId: resourceIdOrOptions.resourceId,
      mode: resourceIdOrOptions.mode ?? mode,
    }
  }
  return {
    teacherId: 'teacher-xu',
    resourceId: resourceIdOrOptions,
    mode,
  }
}

export const whiteboardMockApi = {
  getTeacherProfile(teacherId = 'teacher-xu') {
    const teacherSession = buildTeacherSession(teacherId)
    return delay(withMockMeta({
      ...teacherSession,
      accounts: runtimeTeacherAccounts.map((teacher) => ({
        id: teacher.id,
        name: teacher.name,
        avatar: teacher.avatar,
        subject: teacher.subject,
        account: teacher.account,
      })),
      loggedIn: true,
    }, `GET /api/whiteboard/teachers/${teacherId}`))
  },

  loginTeacher(payload = {}) {
    const teacherId = payload.teacherId
      ?? runtimeTeacherAccounts.find((teacher) => teacher.account === payload.account)?.id
      ?? 'teacher-xu'
    const teacherSession = buildTeacherSession(teacherId)
    return delay(withMockMeta({
      ...teacherSession,
      loginState: 'logged-in',
      authMethod: payload.account && payload.password ? 'password' : 'teacherIdFallback',
      accountVerified: Boolean(payload.account && payload.password),
      account: payload.account ?? teacherSession.teacher.account,
      authToken: `mock-token-${teacherId}`,
    }, 'POST /api/whiteboard/teachers/login'))
  },

  addTeacherAccount(payload = {}) {
    const teacherId = payload.teacherId ?? 'teacher-li'
    const teacherSession = buildTeacherSession(teacherId)
    return delay(withMockMeta({
      ...teacherSession,
      addState: 'added',
      activeTeacherId: teacherId,
      accounts: runtimeTeacherAccounts.map((teacher) => ({
        id: teacher.id,
        name: teacher.name,
        avatar: teacher.avatar,
        subject: teacher.subject,
        account: teacher.account,
      })),
      authToken: `mock-token-${teacherId}`,
    }, 'POST /api/whiteboard/teachers/accounts'))
  },

  switchTeacher(teacherId = 'teacher-xu') {
    const teacherSession = buildTeacherSession(teacherId)
    return delay(withMockMeta({
      ...teacherSession,
      switchState: 'switched',
      activeTeacherId: teacherId,
    }, 'POST /api/whiteboard/teachers/switch'))
  },

  getTeacherSchedule(teacherId = 'teacher-xu') {
    const teacherSession = buildTeacherSession(teacherId)
    return delay(withMockMeta({
      teacherId,
      currentLesson: teacherSession.lesson,
      nextLesson: teacherSession.nextLesson,
      scheduleToday: teacherSession.scheduleToday,
      preClassNotice: teacherSession.preClassNotice,
      cloudSummary: teacherSession.cloudSummary,
    }, `GET /api/whiteboard/teachers/${teacherId}/schedule/today`))
  },

  getStudentConnections(classId = runtimeClassroomSession.classInfo.id, scenario = 'current') {
    const students = buildStudentConnections(scenario)
    return delay(withMockMeta({
      classId,
      scenario,
      students,
      summary: {
        total: students.length,
        online: students.filter((student) => student.connectionStatus === 'online').length,
        offline: students.filter((student) => student.connectionStatus === 'offline').length,
        abnormal: students.filter((student) => student.connectionStatus === 'abnormal').length,
      },
    }, `GET /api/whiteboard/sessions/current/students?scenario=${scenario}`))
  },

  remindUnconnected(payload = {}) {
    const students = payload.students ?? buildStudentConnections('mixed')
    const targets = students.filter((student) => ['offline', 'abnormal'].includes(student.connectionStatus))
    const receipt = {
      messageId: `remind-unconnected-${Date.now()}`,
      type: 'remind-unconnected',
      title: '提醒未连接学生',
      targetStudentIds: targets.map((student) => student.id),
      successCount: targets.filter((student) => student.connectionStatus !== 'offline').length,
      failedCount: targets.filter((student) => student.connectionStatus === 'offline').length,
      retryableStudentIds: targets.filter((student) => student.connectionStatus === 'offline').map((student) => student.id),
      deliveredAt: new Date().toISOString(),
    }
    messageReceiptHistory.unshift(receipt)
    return delay(withMockMeta(receipt, 'POST /api/whiteboard/class-control/remind-unconnected'))
  },

  listMessageReceipts(payload = {}) {
    const teacherId = payload.teacherId ?? 'teacher-xu'
    const receipts = messageReceiptHistory.length
      ? messageReceiptHistory
      : [
          {
            messageId: 'class-precheck',
            type: 'preclass-message',
            title: '课前检查信息',
            targetStudentIds: runtimeStudents.map((student) => student.id),
            successCount: runtimeStudents.filter((student) => student.status !== 'offline').length,
            failedCount: runtimeStudents.filter((student) => student.status === 'offline').length,
            retryableStudentIds: runtimeStudents.filter((student) => student.status === 'offline').map((student) => student.id),
            deliveredAt: '09:32:30',
          },
        ]
    return delay(withMockMeta({
      teacherId,
      receipts,
      total: receipts.length,
      unreadFailureCount: receipts.reduce((count, receipt) => count + receipt.failedCount, 0),
    }, 'GET /api/whiteboard/class-control/receipts'))
  },

  listCloudResources({ teacherId = 'teacher-xu', tab = 'courseware', query = '' } = {}) {
    const type = typeFromCloudTab(tab)
    const normalizedQuery = query.trim().toLowerCase()
    const items = runtimeCloudLibrary
      .filter((item) => item.ownerTeacherId === teacherId)
      .filter((item) => item.type === type)
      .filter((item) => {
        if (!normalizedQuery) return true
        return [item.title, item.displayTitle, item.subject, item.grade, item.meta]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(normalizedQuery))
      })
      .map(normalizeCloudResource)
    const totals = runtimeCloudLibrary
      .filter((item) => item.ownerTeacherId === teacherId)
      .reduce((acc, item) => ({
        ...acc,
        [item.type]: (acc[item.type] ?? 0) + 1,
      }), { courseware: 0, homework: 0, record: 0 })
    return delay(withMockMeta({
      teacherId,
      tab,
      query,
      searchMode: 'backend-index',
      endpointContract: 'GET /api/whiteboard/cloud/resources',
      items,
      totals,
      storage: runtimeCloudStorage,
    }, `GET /api/whiteboard/cloud/resources?teacherId=${teacherId}&tab=${tab}&q=${encodeURIComponent(query)}`))
  },

  openCloudResource(resourceIdOrOptions, mode = 'open') {
    const args = cloudOpenArgs(resourceIdOrOptions, mode)
    const { resource, denied } = authorizeCloudAction({ ...args, action: args.mode })
    if (denied) {
      return delay(withMockMeta(denied, `POST /api/whiteboard/cloud/resources/${args.resourceId}/${args.mode}`))
    }
    return delay(withMockMeta({
      allowed: true,
      resource,
      mode: args.mode,
      readonlySource: true,
      sourceMutated: false,
      sourceChecksumBefore: resource.sourceChecksum,
      sourceChecksumAfter: resource.sourceChecksum,
      annotationPolicy: resource.annotationPolicy,
      openedAt: new Date().toISOString(),
    }, `POST /api/whiteboard/cloud/resources/${args.resourceId}/${args.mode}`))
  },

  rejectCloudSourceEdit(resourceIdOrOptions) {
    const args = typeof resourceIdOrOptions === 'object' && resourceIdOrOptions !== null
      ? { teacherId: resourceIdOrOptions.teacherId ?? 'teacher-xu', resourceId: resourceIdOrOptions.resourceId }
      : { teacherId: 'teacher-xu', resourceId: resourceIdOrOptions }
    const { resource, denied } = authorizeCloudAction(args)
    if (denied) {
      return delay(withMockMeta(denied, `POST /api/whiteboard/cloud/resources/${args.resourceId}/edit-guard`))
    }
    return delay(withMockMeta({
      resourceId: args.resourceId,
      resourceTitle: resource.title,
      allowed: false,
      reason: 'source_readonly',
      message: '源文件只读，白板端不能编辑教师云空间源文件',
      sourceChecksumBefore: resource.sourceChecksum,
      sourceChecksumAfter: resource.sourceChecksum,
      sourceMutated: false,
    }, `POST /api/whiteboard/cloud/resources/${args.resourceId}/edit-guard`))
  },

  saveCloudAnnotationCopy({
    teacherId = 'teacher-xu',
    resourceId,
    pageId,
    annotations = [],
    objects = [],
    resourceContext = null,
    classroomContext = null,
  } = {}) {
    const { resource, denied } = authorizeCloudAction({ resourceId, teacherId, action: 'saveAnnotationCopy' })
    if (denied) {
      return delay(withMockMeta(denied, `POST /api/whiteboard/cloud/resources/${resourceId}/annotation-copies`))
    }
    const copy = {
      copyId: `cloud-copy-${Date.now()}`,
      resourceId: resource.id,
      resourceTitle: resource.title,
      resourceType: resource.type,
      resourceMode: resourceContext?.mode ?? 'open',
      resourceContext: {
        resourceId: resource.id,
        title: resource.title,
        type: resource.type,
        mode: resourceContext?.mode ?? 'open',
        annotationPolicy: resource.annotationPolicy,
        sourceChecksum: resource.sourceChecksum,
      },
      classroomContext,
      pageId,
      annotations,
      objects,
      savedAt: new Date().toISOString(),
      target: 'teacher-cloud-space',
      sourceChecksum: resource.sourceChecksum,
      sourceMutated: false,
      copyChecksum: `sha256-copy-${resource.id}-${annotations.length}-${objects.length}-${annotationCopies.length + 1}`,
    }
    annotationCopies.unshift(copy)
    return delay(withMockMeta({
      copy,
      copies: annotationCopies.slice(0, 5),
      readonlySource: true,
      savedSeparately: true,
      sourceMutated: false,
      sourceChecksumBefore: resource.sourceChecksum,
      sourceChecksumAfter: resource.sourceChecksum,
    }, `POST /api/whiteboard/cloud/resources/${resourceId}/annotation-copies`))
  },

  getClassroomSession() {
    return delay(withMockMeta(runtimeClassroomSession, 'GET /api/whiteboard/sessions/current'))
  },

  getCourseware(coursewareId = 'cw-math-inequality') {
    return delay(withMockMeta({
      coursewareId,
      title: '一元一次不等式',
      pages: runtimePages,
      readonlySource: true,
      annotationPolicy: 'annotations_saved_separately',
    }, `GET /api/whiteboard/courseware/${coursewareId}`))
  },

  setCoursewarePage(coursewareId, pageId) {
    return delay(withMockMeta({
      coursewareId,
      pageId,
      syncedAt: new Date().toISOString(),
      receipt: { successCount: 39, failedCount: 3, retryableStudentIds: ['s-06', 's-18', 's-27'] },
    }, `POST /api/whiteboard/courseware/${coursewareId}/page`))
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
      interactionPageId: payload.pageId ?? runtimePages[1].id,
      status: 'collecting',
      targetType: target.id,
      targetLabel: target.label,
      targetCount,
      targetStudentIds: selectedStudentIds,
      answerVisibility: 'hidden',
      phase: 'collecting',
      receipt: { successCount, failedCount, retryableStudentIds: selectedStudentIds.slice(0, failedCount) },
      counts: {
        target: targetCount,
        submitted: 0,
        pending: targetCount,
        autoGraded: 0,
        exception: failedCount,
      },
    }
    practiceSessions.set(session.sessionId, { ...session, progressTick: 0 })

    return delay(withMockMeta(session, 'POST /api/whiteboard/practices/practice-live-001/push'))
  },

  restorePracticeSession(session = {}) {
    if (!session.sessionId) {
      return delay(withMockMeta({
        restored: false,
        reason: 'missing_session_id',
      }, 'PATCH /api/whiteboard/practices/restore'))
    }
    practiceSessions.set(session.sessionId, {
      ...session,
      phase: session.phase ?? (session.answerVisibility === 'lecturePublic' ? 'explaining' : 'collecting'),
      progressTick: Math.max(session.progressTick ?? 1, 1),
    })
    return delay(withMockMeta({
      restored: true,
      sessionId: session.sessionId,
      phase: session.phase ?? 'collecting',
      targetCount: session.targetCount,
    }, `PATCH /api/whiteboard/practices/${session.sessionId}/restore`))
  },

  sendCapture(payload = {}) {
    if (!payload.taskId) {
      return delay(withMockMeta({
        blocked: true,
        reason: 'missing_capture_task',
        pushedToTablet: false,
        receipt: { successCount: 0, failedCount: 0, retryableStudentIds: [] },
      }, 'POST /api/whiteboard/screenshots/send'))
    }
    const taskId = payload.taskId
    return delay(withMockMeta({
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
    }, 'POST /api/whiteboard/screenshots/send'))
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
    const leaderboard = students
      .filter((student) => activeStudentIds.has(student.id) && student.status !== 'pending' && student.review === 'correct')
      .slice(0, 10)
      .map((student, index) => ({
        rank: index + 1,
        studentId: student.id,
        name: student.name,
        status: student.review === 'correct' ? 'listed' : 'removed',
      }))
    return delay(withMockMeta({
      sessionId,
      total: session.targetCount,
      submitted,
      graded,
      pending: Math.max(session.targetCount - submitted, 0),
      autoGraded: graded,
      exception: students.filter((student) => activeStudentIds.has(student.id) && student.status === 'offline').length,
      correctRate: graded === 0 ? 0 : Math.round((correct / graded) * 100),
      students,
      topStudents,
      leaderboard,
      answerVisibility: session.phase === 'explaining' ? 'lecturePublic' : 'hidden',
    }, `GET /api/whiteboard/practices/${sessionId}/progress`))
  },

  setPracticePhase(sessionId, phase) {
    const session = practiceSessions.get(sessionId)
    if (session) practiceSessions.set(sessionId, { ...session, phase })
    return delay(withMockMeta({
      sessionId,
      phase,
      answerVisibility: phase === 'explaining' ? 'lecturePublic' : 'hidden',
      backgroundGradingContinues: phase === 'explaining',
    }, `POST /api/whiteboard/practices/${sessionId}/lecture/start`))
  },

  reviewStudent(sessionId, studentId, review) {
    return delay(withMockMeta({
      sessionId,
      studentId,
      review,
      status: review === 'pending' ? 'submitted' : 'graded',
      correct: review === 'correct',
    }, `POST /api/whiteboard/practices/${sessionId}/grade`))
  },

  finishExplaining(sessionId) {
    return delay(withMockMeta({
      sessionId,
      phase: 'finished',
      nextCoursewarePage: runtimePages[3] ?? runtimePages[runtimePages.length - 1],
      wrongQuestionSync: {
        successCount: 9,
        failedCount: 1,
        retryableStudentIds: ['s-12'],
      },
    }, `POST /api/whiteboard/practices/${sessionId}/lecture/end`))
  },

  parseVoiceCommand(phrase) {
    const command = voiceActions.find((item) => phrase.includes(item.phrase) || phrase.includes(item.label))
    const resolved = command ?? voiceActions.find((item) => item.id === 'unknown')
    return delay(withMockMeta({
      ...resolved,
      transcript: phrase,
      command: {
        type: resolved.action,
        risk: resolved.risk,
        payload: resolved.payload ?? {},
      },
    }, 'POST /api/voice/parse-command'))
  },

  saveUiState(payload = {}) {
    return delay(withMockMeta({
      saved: true,
      uiState: payload,
    }, 'PATCH /api/whiteboard/sessions/current/ui-state'))
  },

  recordUiAction(payload = {}) {
    return delay(withMockMeta({
      actionId: payload.actionId ?? `ui-action-${Date.now()}`,
      status: 'success',
      payload,
    }, 'POST /api/whiteboard/sessions/current/ui-actions'))
  },
}
