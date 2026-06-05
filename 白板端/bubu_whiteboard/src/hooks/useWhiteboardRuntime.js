import { useEffect, useMemo, useReducer } from 'react'
import {
  confirmCopy,
  mockPractice,
  pushTargets,
  runtimeHomeDeviceChecklist,
  runtimeClassroomSession,
  runtimePages,
  runtimeStripPanels,
  runtimeStudents,
  runtimeTeacherAccounts,
  voiceActions,
} from '../data/whiteboardRuntime.js'
import { getWhiteboardApi } from '../services/whiteboardApi.js'
import { whiteboardMockApi as syncMockApi } from '../services/whiteboardMockApi.js'

const whiteboardApi = getWhiteboardApi()

function resolveApi(value) {
  return value && typeof value.then === 'function' ? value : Promise.resolve(value)
}

function activeCoursewareId(state) {
  return state.cloudSpaceState.openedResource?.id
    ?? state.cloudSpaceState.selectedResourceId
    ?? 'cw-math-inequality'
}

const initialCourseware = syncMockApi.getCourseware('cw-math-inequality')
const initialClassroomSession = syncMockApi.getClassroomSession()
const initialTeacherProfile = syncMockApi.getTeacherProfile(runtimeClassroomSession.teacher.id)
const initialCloudResources = syncMockApi.listCloudResources({ teacherId: initialTeacherProfile.teacher.id, tab: 'courseware' })
const initialStudents = createStudentConnectionStates(runtimeStudents)

const floatingBallStorageKey = 'bubu-whiteboard-live-floating-ball'
const runtimeStorageKey = 'bubu-whiteboard-live-runtime-snapshot-v1'
const defaultFloatingBall = {
  x: 760,
  y: 270,
  size: 76,
  edge: 'none',
  collapsed: false,
  dragPhase: 'idle',
  hoverTarget: 'none',
  dropResult: 'none',
}

const floatingToolHierarchy = {
  pen: { ringLevel: 'secondary-ready', secondary: ['fountain', 'highlighter', 'brush'], tertiary: ['color', 'width'] },
  eraser: { ringLevel: 'secondary-ready', secondary: ['stroke', 'local', 'annotation-only', 'box-clear', 'color-clear'], tertiary: ['clear-confirm'] },
  capture: { ringLevel: 'transient-targets', secondary: ['area', 'fullscreen'], tertiary: ['delete', 'save', 'send'] },
  subject: { ringLevel: 'secondary-ready', secondary: ['math', 'chinese', 'english'], tertiary: ['tool-panel'] },
  select: { ringLevel: 'secondary-ready', secondary: ['rect', 'free', 'smart'], tertiary: ['manual-range'] },
  more: { ringLevel: 'secondary-ready', secondary: ['voice', 'settings', 'random-pick'], tertiary: ['confirm-policy'] },
  undo: { ringLevel: 'single-action', secondary: [], tertiary: ['whiteboard-history-only'] },
}

function getFloatingToolState(tool = 'pen') {
  const hierarchy = floatingToolHierarchy[tool] ?? floatingToolHierarchy.pen
  return {
    primaryTool: tool,
    ringLevel: hierarchy.ringLevel,
    secondaryOptions: hierarchy.secondary,
    tertiaryOptions: hierarchy.tertiary,
    mutuallyExclusive: true,
    lastChangedAt: new Date().toISOString(),
  }
}

function readFloatingBallState() {
  if (typeof window === 'undefined') return defaultFloatingBall
  try {
    const raw = window.localStorage.getItem(floatingBallStorageKey)
    if (!raw) return defaultFloatingBall
    const parsed = JSON.parse(raw)
    return { ...defaultFloatingBall, ...parsed, dragPhase: 'idle', hoverTarget: 'none', dropResult: 'none' }
  } catch {
    return defaultFloatingBall
  }
}

function readRuntimeSnapshot() {
  if (typeof window === 'undefined') return null
  try {
    // ?clean=1：忽略并清除历史快照，保证进入即干净（此前 clean 参数从未被处理）
    const params = new URLSearchParams(window.location.search)
    if (params.get('clean') === '1') {
      window.localStorage.removeItem(runtimeStorageKey)
      return null
    }
    const raw = window.localStorage.getItem(runtimeStorageKey)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed?.version === 1 ? parsed : null
  } catch {
    return null
  }
}

function createSourceLayers(pages) {
  return Object.fromEntries(pages.map((page, index) => [
    page.id,
    {
      id: `source-${page.id}`,
      pageId: page.id,
      type: page.type === 'practice' ? 'interaction-page' : page.type,
      order: index,
      readonly: true,
      checksum: `${page.id}:${page.title}:${page.body.join('|')}`,
    },
  ]))
}

function createObjectLayers(pages) {
  return Object.fromEntries(pages.map((page) => [
    page.id,
    {
      pageId: page.id,
      annotations: page.annotations ?? [],
      objects: [],
      saveState: 'clean',
      history: [],
    },
  ]))
}

function createBoardState(pages) {
  return {
    sourceLayers: createSourceLayers(pages),
    objectLayers: createObjectLayers(pages),
    activeLayer: 'object',
    historyCursor: -1,
    undoStack: [],
    redoStack: [],
    saveState: 'clean',
  }
}

function normalizeObjectLayers(baseLayers, savedLayers) {
  if (!savedLayers || typeof savedLayers !== 'object') return baseLayers
  return Object.fromEntries(Object.entries(baseLayers).map(([pageId, baseLayer]) => {
    const savedLayer = savedLayers[pageId]
    if (!savedLayer || typeof savedLayer !== 'object') return [pageId, baseLayer]
    return [
      pageId,
      {
        ...baseLayer,
        annotations: Array.isArray(savedLayer.annotations) ? savedLayer.annotations : baseLayer.annotations,
        objects: Array.isArray(savedLayer.objects) ? savedLayer.objects : baseLayer.objects,
        saveState: savedLayer.saveState ?? baseLayer.saveState,
        history: Array.isArray(savedLayer.history) ? savedLayer.history.slice(-8) : baseLayer.history,
      },
    ]
  }))
}

function createStudentConnectionStates(students) {
  return students.map((student, index) => {
    const offline = student.status === 'offline'
    return {
      ...student,
      connectionStatus: offline ? 'offline' : index % 11 === 0 ? 'abnormal' : 'online',
      deviceType: index % 3 === 0 ? 'pad' : index % 3 === 1 ? 'tablet' : 'student-app',
      lastHeartbeatAt: offline ? '09:38:12' : `09:${String(50 + (index % 8)).padStart(2, '0')}:${String(10 + index).padStart(2, '0')}`,
      locked: false,
      isCasting: false,
      castState: 'idle',
      receiptState: offline ? 'failed' : 'received',
      messageReceipt: {
        lastMessageId: 'class-precheck',
        delivered: !offline,
        retryable: offline,
      },
    }
  })
}

function mergeStudentConnectionState(currentStudents, nextStudents) {
  return nextStudents.map((nextStudent) => {
    const current = currentStudents.find((student) => student.id === nextStudent.id)
    return {
      ...current,
      ...nextStudent,
      connectionStatus: nextStudent.connectionStatus ?? current?.connectionStatus ?? (nextStudent.status === 'offline' ? 'offline' : 'online'),
      deviceType: nextStudent.deviceType ?? current?.deviceType ?? 'pad',
      lastHeartbeatAt: nextStudent.lastHeartbeatAt ?? current?.lastHeartbeatAt ?? '09:50:00',
      locked: nextStudent.locked ?? current?.locked ?? false,
      isCasting: nextStudent.isCasting ?? current?.isCasting ?? false,
      castState: nextStudent.castState ?? current?.castState ?? 'idle',
      receiptState: nextStudent.receiptState ?? current?.receiptState ?? 'received',
      messageReceipt: nextStudent.messageReceipt ?? current?.messageReceipt ?? { lastMessageId: 'practice', delivered: true, retryable: false },
    }
  })
}

function summarizeStudentConnections(students) {
  return {
    total: students.length,
    online: students.filter((student) => student.connectionStatus === 'online').length,
    offline: students.filter((student) => student.connectionStatus === 'offline').length,
    abnormal: students.filter((student) => student.connectionStatus === 'abnormal').length,
  }
}

function createHomeState(profile, students, overrides = {}) {
  const summary = summarizeStudentConnections(students)
  return {
    activeTeacherId: profile.teacher?.id ?? runtimeClassroomSession.teacher.id,
    accounts: profile.accounts ?? runtimeTeacherAccounts.map((teacher) => ({
      id: teacher.id,
      name: teacher.name,
      avatar: teacher.avatar,
      subject: teacher.subject,
    })),
    teacher: profile.teacher ?? runtimeClassroomSession.teacher,
    classInfo: profile.classInfo ?? runtimeClassroomSession.classInfo,
    lesson: profile.lesson ?? runtimeClassroomSession.lesson,
    nextLesson: profile.nextLesson ?? runtimeTeacherAccounts[0].nextLesson,
    scheduleToday: profile.scheduleToday ?? runtimeTeacherAccounts[0].scheduleToday,
    cloudSummary: profile.cloudSummary ?? runtimeTeacherAccounts[0].cloudSummary,
    preClassNotice: profile.preClassNotice ?? runtimeTeacherAccounts[0].preClassNotice,
    device: profile.device ?? runtimeHomeDeviceChecklist,
    currentTimeLabel: overrides.currentTimeLabel ?? '09:54',
    attendanceRate: summary.total ? Math.round((summary.online / summary.total) * 100) : 0,
    connectionScenario: overrides.connectionScenario ?? 'current',
    lastReminderReceipt: overrides.lastReminderReceipt ?? null,
    receiptList: overrides.receiptList ?? {
      status: 'idle',
      receipts: [],
      total: 0,
      unreadFailureCount: 0,
      lastLoadedAt: null,
    },
    loginForm: overrides.loginForm ?? {
      account: profile.teacher?.account ?? runtimeTeacherAccounts[0].account,
      password: '',
      mode: 'password',
    },
    autoSwitchPreview: profile.nextLesson ?? runtimeTeacherAccounts[0].nextLesson,
    loginState: overrides.loginState ?? 'logged-in',
    lastSyncedAt: new Date().toISOString(),
  }
}

function createCloudSpaceState(result, overrides = {}) {
  const resources = result.items ?? []
  const selectedResourceId = overrides.selectedResourceId && resources.some((resource) => resource.id === overrides.selectedResourceId)
    ? overrides.selectedResourceId
    : resources[0]?.id ?? null
  return {
    activeTab: overrides.activeTab ?? result.tab ?? 'courseware',
    query: overrides.query ?? result.query ?? '',
    resources,
    totals: result.totals ?? { courseware: 0, homework: 0, record: 0 },
    storage: result.storage,
    selectedResourceId,
    openedResource: overrides.openedResource ?? null,
    readonlyGuard: overrides.readonlyGuard ?? null,
    annotationCopy: overrides.annotationCopy ?? null,
    backendSearch: overrides.backendSearch ?? {
      endpointContract: result.endpointContract ?? 'GET /api/whiteboard/cloud/resources',
      query: result.query ?? '',
      count: resources.length,
      source: result.meta?.source ?? 'mock',
      searchedAt: new Date().toISOString(),
    },
    searchStatus: overrides.searchStatus ?? 'ready',
    sourceChecksumSnapshot: overrides.sourceChecksumSnapshot ?? null,
    lastSyncedAt: new Date().toISOString(),
  }
}

function getPageMode(page) {
  if (!page) return 'courseware'
  if (page.type === 'practice') return 'practice'
  if (page.type === 'explain') return 'lecture'
  return page.type === 'board' ? 'board' : 'courseware'
}

function syncSessionToPage(session, page) {
  return {
    ...session,
    mode: getPageMode(page),
    currentMaterial: {
      ...session.currentMaterial,
      type: page?.type === 'board' ? 'whiteboard' : 'courseware',
      pageId: page?.id ?? session.currentMaterial.pageId,
    },
  }
}

function serializeRuntimeState(state) {
  const currentPage = state.pages[state.pageIndex] ?? state.pages[0]
  return {
    version: 1,
    savedAt: new Date().toISOString(),
    pageId: currentPage?.id,
    selectedTargetId: state.selectedTarget?.id,
    selectedStudentIds: state.selectedStudentIds,
    practiceSession: state.practiceSession,
    practiceStage: state.practiceStage,
    practiceProgress: state.practiceProgress,
    answerVisibility: state.answerVisibility,
    students: state.students,
    boardObjectLayers: state.boardState.objectLayers,
    clearedPage: state.clearedPage,
    savedCaptures: state.savedCaptures,
    castState: state.castState,
    stripState: state.stripState,
    classroomSession: state.classroomSession,
    homeState: state.homeState,
    cloudSpaceState: state.cloudSpaceState,
    textbookState: state.textbookState,
    floatingBall: state.floatingBall,
    floatingToolState: state.floatingToolState,
    activeTool: state.activeTool,
    inkStyle: state.inkStyle,
    inkClearSignal: state.inkClearSignal,
    inkEngaged: state.inkEngaged,
    selectMode: state.selectMode,
    captureMode: state.captureMode,
    activeSubtool: state.activeSubtool,
    captureStatus: state.captureStatus,
    selectionActive: state.selectionActive,
    voiceOpen: state.voiceOpen,
    voiceMode: state.voiceMode,
  }
}

function restoreRuntimeState(baseState) {
  const snapshot = readRuntimeSnapshot()
  if (!snapshot) {
    return {
      ...baseState,
      persistenceState: {
        source: 'default',
        restored: false,
        savedAt: null,
      },
    }
  }

  const restoredPageIndex = snapshot.pageId
    ? baseState.pages.findIndex((page) => page.id === snapshot.pageId)
    : -1
  const pageIndex = restoredPageIndex >= 0 ? restoredPageIndex : baseState.pageIndex
  const restoredStudents = Array.isArray(snapshot.students)
    ? mergeStudentConnectionState(baseState.students, snapshot.students)
    : baseState.students
  const studentSummary = summarizeStudentConnections(restoredStudents)
  const selectedTarget = pushTargets.find((target) => target.id === snapshot.selectedTargetId) ?? baseState.selectedTarget
  const boardObjectLayers = normalizeObjectLayers(baseState.boardState.objectLayers, snapshot.boardObjectLayers)
  const restoredHomeState = snapshot.homeState ? { ...baseState.homeState, ...snapshot.homeState } : baseState.homeState
  const restoredCloudSpaceState = snapshot.cloudSpaceState ? { ...baseState.cloudSpaceState, ...snapshot.cloudSpaceState } : baseState.cloudSpaceState
  const restoredTextbookState = snapshot.textbookState ? { ...baseState.textbookState, ...snapshot.textbookState } : baseState.textbookState
  const restoredStripState = snapshot.stripState
    ? {
        ...baseState.stripState,
        ...snapshot.stripState,
        lifecycle: ['dragging', 'targetHover'].includes(snapshot.stripState.lifecycle) ? 'ready' : snapshot.stripState.lifecycle ?? baseState.stripState.lifecycle,
      }
    : baseState.stripState
  const restoredClassroomSession = snapshot.classroomSession
    ? { ...baseState.classroomSession, ...snapshot.classroomSession }
    : syncSessionToPage(baseState.classroomSession, baseState.pages[pageIndex])
  const practiceStage = ['idle', 'waiting', 'explain', 'finished'].includes(snapshot.practiceStage)
    ? snapshot.practiceStage
    : baseState.practiceStage
  const answerVisibility = practiceStage === 'explain'
    ? 'lecturePublic'
    : snapshot.answerVisibility === 'lecturePublic' && practiceStage !== 'waiting'
      ? 'lecturePublic'
      : 'hidden'

  return {
    ...baseState,
    pageIndex,
    classroomSession: {
      ...restoredClassroomSession,
      teacher: restoredHomeState.teacher,
      classInfo: restoredHomeState.classInfo,
      lesson: restoredHomeState.lesson,
      device: restoredHomeState.device,
      studentSummary,
    },
    studentConnectionState: {
      students: restoredStudents,
      summary: studentSummary,
      lastUpdatedAt: new Date().toISOString(),
    },
    boardState: {
      ...baseState.boardState,
      objectLayers: boardObjectLayers,
      saveState: snapshot.boardObjectLayers ? 'dirty' : baseState.boardState.saveState,
    },
    castState: snapshot.castState ? { ...baseState.castState, ...snapshot.castState } : baseState.castState,
    stripState: restoredStripState,
    homeState: restoredHomeState,
    cloudSpaceState: restoredCloudSpaceState,
    textbookState: restoredTextbookState,
    floatingBall: snapshot.floatingBall
      ? { ...defaultFloatingBall, ...snapshot.floatingBall, dragPhase: 'idle', hoverTarget: 'none', dropResult: 'none' }
      : baseState.floatingBall,
    floatingToolState: snapshot.floatingToolState ?? baseState.floatingToolState,
    selectedTarget,
    selectedStudentIds: Array.isArray(snapshot.selectedStudentIds) && snapshot.selectedStudentIds.length
      ? snapshot.selectedStudentIds
      : baseState.selectedStudentIds,
    practiceSession: snapshot.practiceSession ?? baseState.practiceSession,
    practiceStage,
    practiceProgress: snapshot.practiceProgress ?? baseState.practiceProgress,
    answerVisibility,
    students: restoredStudents,
    clearedPage: snapshot.clearedPage ?? baseState.clearedPage,
    savedCaptures: Array.isArray(snapshot.savedCaptures) ? snapshot.savedCaptures : baseState.savedCaptures,
    // 瞬时工具态一律不从快照恢复：根治「上次停在 select/绘制/开环 → 每次进入即残留」
    activeTool: baseState.activeTool,
    inkStyle: snapshot.inkStyle ?? baseState.inkStyle,
    inkEngaged: false,
    selectMode: null,
    subjectToolWindow: baseState.subjectToolWindow,
    ballOpen: false,
    toolPanelOpen: false,
    captureStatus: baseState.captureStatus,
    selectionActive: false,
    voiceOpen: Boolean(snapshot.voiceOpen),
    voiceMode: snapshot.voiceMode ?? baseState.voiceMode,
    interactionLog: [`session.restore(localStorage) → ${snapshot.savedAt ?? 'unknown'} · source=mock`, ...baseState.interactionLog].slice(0, 4),
    apiStatus: 'runtime restored · source=mock',
    apiLog: [`GET localStorage/${runtimeStorageKey} → restored ${snapshot.pageId ?? 'unknown'} · source=mock`, ...baseState.apiLog].slice(0, 4),
    persistenceState: {
      source: 'localStorage',
      restored: true,
      savedAt: snapshot.savedAt ?? null,
    },
  }
}

function makeTransient(type, trigger, phase = 'open', payload = {}) {
  return {
    id: `transient-${type}-${Date.now()}`,
    type,
    trigger,
    phase,
    motion: {
      style: 'appleGlass',
      durationMs: 220,
      canReduce: true,
    },
    autoDismissMs: type === 'toast' ? 1800 : null,
    blocking: ['lightConfirm', 'strongConfirm', 'endClassDialog'].includes(type),
    retryable: phase === 'failure',
    payload,
  }
}

function nextFeedback(kind, message, retryable = false) {
  return {
    kind,
    message,
    retryable,
    autoDismissMs: 1800,
  }
}

function updateObjectLayer(boardState, pageId, updater) {
  const currentLayer = boardState.objectLayers[pageId] ?? {
    pageId,
    annotations: [],
    objects: [],
    saveState: 'clean',
    history: [],
  }
  const nextLayer = updater(currentLayer)
  return {
    ...boardState,
    objectLayers: {
      ...boardState.objectLayers,
      [pageId]: nextLayer,
    },
    saveState: 'dirty',
  }
}

function classifyBallEdge(x, y, bounds, size) {
  const threshold = 46
  if (x <= threshold) return 'left'
  if (x >= bounds.width - size - threshold) return 'right'
  if (y <= threshold) return 'top'
  if (y >= bounds.height - size - threshold) return 'bottom'
  return 'none'
}

function clampBallToBounds(x, y, bounds, size) {
  return {
    x: Math.max(0, Math.min(x, bounds.width - size)),
    y: Math.max(0, Math.min(y, bounds.height - size)),
  }
}

function snapBallToEdge(ball, bounds) {
  const size = ball.size ?? defaultFloatingBall.size
  if (ball.edge === 'left') return { ...ball, x: Math.round(size * -0.52), collapsed: true }
  if (ball.edge === 'right') return { ...ball, x: Math.round(bounds.width - size * 0.48), collapsed: true }
  if (ball.edge === 'top') return { ...ball, y: Math.round(size * -0.52), collapsed: true }
  if (ball.edge === 'bottom') return { ...ball, y: Math.round(bounds.height - size * 0.48), collapsed: true }
  return { ...ball, collapsed: false }
}

function normalizeStripPanelId(panelId) {
  if (panelId === 'login') return 'teacher'
  if (panelId === 'classControl') return 'classroom'
  return panelId
}

function clampStripToBounds(x, y, bounds) {
  const stripWidth = 72
  const stripHeight = 560
  return {
    x: Math.max(0, Math.min(x, bounds.width - stripWidth)),
    y: Math.max(10, Math.min(y, bounds.height - stripHeight)),
  }
}

function classifyStripEdge(x, bounds) {
  const threshold = 54
  if (x <= threshold) return 'left'
  if (x >= bounds.width - 126) return 'right'
  return 'none'
}

function snapStripToEdge(strip, bounds) {
  if (strip.edge === 'left') return { ...strip, x: 16 }
  if (strip.edge === 'right') return { ...strip, x: Math.max(16, bounds.width - 72) }
  return strip
}

function expandCollapsedBall(ball, bounds) {
  const size = ball.size ?? defaultFloatingBall.size
  if (ball.edge === 'left') return { ...ball, x: 18, collapsed: false }
  if (ball.edge === 'right') return { ...ball, x: Math.max(18, bounds.width - size - 18), collapsed: false }
  if (ball.edge === 'top') return { ...ball, y: 18, collapsed: false }
  if (ball.edge === 'bottom') return { ...ball, y: Math.max(18, bounds.height - size - 18), collapsed: false }
  return { ...ball, collapsed: false }
}

const baseInitialState = {
  pages: initialCourseware.pages,
  pageIndex: 0,
  classroomSession: {
    ...runtimeClassroomSession,
    ...initialClassroomSession,
    teacher: initialTeacherProfile.teacher ?? runtimeClassroomSession.teacher,
    classInfo: initialTeacherProfile.classInfo ?? runtimeClassroomSession.classInfo,
    lesson: initialTeacherProfile.lesson ?? runtimeClassroomSession.lesson,
    device: initialTeacherProfile.device ?? runtimeClassroomSession.device,
    currentMaterial: {
      ...runtimeClassroomSession.currentMaterial,
      pageId: initialCourseware.pages[0].id,
    },
    studentSummary: summarizeStudentConnections(initialStudents),
  },
  studentConnectionState: {
    students: initialStudents,
    summary: summarizeStudentConnections(initialStudents),
    lastUpdatedAt: new Date().toISOString(),
  },
  homeState: createHomeState(initialTeacherProfile, initialStudents),
  cloudSpaceState: createCloudSpaceState(initialCloudResources),
  textbookState: {
    activeSubject: '数学',
    pageNumber: 45,
    followMode: 'force',
    annotationSync: true,
    lastSyncState: 'synced',
    lastSyncedAt: new Date().toISOString(),
  },
  boardState: createBoardState(initialCourseware.pages),
  castState: {
    whiteboardToStudents: 'standby',
    studentToWhiteboard: 'idle',
    requestQueue: initialStudents
      .filter((student) => student.connectionStatus === 'online')
      .slice(0, 3)
      .map((student, index) => ({
        id: student.id,
        name: student.name,
        cls: index === 0 ? '等待投屏 · 课件容器' : runtimeClassroomSession.classInfo.name,
        source: 'castState.requestQueue',
      })),
    activeSource: null,
    reconnectHint: null,
  },
  stripState: {
    x: 18,
    y: 86,
    edge: 'left',
    collapsed: false,
    activePanel: 'home',
    lifecycle: 'ready',
  },
  floatingBall: readFloatingBallState(),
  transientLayer: {
    overlayStack: [],
    dragState: {
      targetType: 'none',
      phase: 'idle',
      hoverTarget: 'none',
      dropResult: 'none',
    },
    feedbackBanner: nextFeedback('success', '运行态已就绪：静态复刻路由保持独立'),
  },
  interactionLog: ['session.restore → source=mock'],
  apiStatus: 'courseware loaded · source=mock',
  apiLog: [`GET /api/whiteboard/courseware/${initialCourseware.coursewareId} → ${initialCourseware.pages.length} pages · source=${initialCourseware.meta?.source ?? 'mock'}`],
  mockBoundary: {
    source: initialCourseware.meta?.source ?? 'mock',
    version: initialCourseware.meta?.version ?? 'whiteboard-mvp-20260604',
    envelope: {
      hasData: Boolean(initialCourseware.data),
      hasError: Object.prototype.hasOwnProperty.call(initialCourseware, 'error'),
      hasMeta: Boolean(initialCourseware.meta),
    },
  },
  activeTool: null,
  inkStyle: { color: '#2f6bff', width: 3, penType: 'hard', eraserMode: 'local' },
  inkClearSignal: 0,
  inkEngaged: false,
  selectMode: null,
  captureMode: null,
  activeSubtool: null,
  subjectToolWindow: { open: false, subjectId: null },
  floatingToolState: getFloatingToolState('pen'),
  ballOpen: false,
  toolPanelOpen: false,
  captureStatus: 'idle',
  captureTask: null,
  savedCaptures: [],
  selectionActive: false,
  clearedPage: null,
  confirmation: null,
  selectedTarget: pushTargets[0],
  selectedStudentIds: runtimeStudents.slice(0, 4).map((student) => student.id),
  practiceSession: null,
  students: initialStudents,
  practiceStage: 'idle',
  answerVisibility: 'hidden',
  practiceProgress: {
    submitted: 0,
    graded: 0,
    pending: 0,
    autoGraded: 0,
    exception: 0,
    correctRate: 0,
    topStudents: [],
    leaderboard: [],
  },
  voiceOpen: false,
  voiceListening: false,
  voiceMode: 'idle',
  voiceTranscript: '长按控制笔说话，松手执行',
  randomPick: null,
  toast: '运行态已就绪：静态复刻路由保持独立',
  interactionStateMachine: {
    currentState: 'ready',
    lastEvent: 'session.restore',
    transitions: [
      {
        from: 'boot',
        to: 'ready',
        event: 'session.restore',
        riskLevel: 'none',
        sideEffects: ['mockApi'],
        undoPolicy: 'notUndoable',
      },
    ],
  },
}

const initialState = restoreRuntimeState(baseInitialState)

function makeConfirmation(action, source = 'manual', payload = {}) {
  return confirmCopy[action] ? { action, source, payload, ...confirmCopy[action] } : null
}

function isPracticePage(state) {
  return state.pages[state.pageIndex]?.type === 'practice'
}

function canEnterPage(state, pageIndex) {
  const page = state.pages[pageIndex]
  if (!page) return false
  if (page.type !== 'explain') return true
  return state.practiceStage === 'explain' || state.practiceStage === 'finished'
}

function blockExplainPage(state) {
  return withFeedback({
    ...state,
    apiStatus: 'explain page guarded',
    apiLog: [`GUARD /whiteboard/navigation → explain page blocked before lecture · source=mock`, ...state.apiLog].slice(0, 4),
  }, 'fail', '讲解页需先完成推送与回收，不能提前跳转暴露讲解内容')
}

function withPageIndex(state, pageIndex) {
  const nextIndex = Math.max(0, Math.min(pageIndex, state.pages.length - 1))
  const nextPage = state.pages[nextIndex] ?? state.pages[0]
  return {
    ...state,
    pageIndex: nextIndex,
    classroomSession: syncSessionToPage(state.classroomSession, nextPage),
    // 翻页即退出一切就地绘制/选择态，避免工具状态跨页滞留
    inkEngaged: false,
    selectMode: null,
    selectionActive: false,
  }
}

function withFeedback(state, kind, message, retryable = false) {
  const previousState = state.interactionStateMachine?.currentState ?? 'unknown'
  const nextState = kind === 'fail' ? 'failure' : kind === 'loading' ? 'loading' : kind === 'cancel' ? 'cancelled' : 'success'
  return {
    ...state,
    transientLayer: {
      ...state.transientLayer,
      feedbackBanner: nextFeedback(kind, message, retryable),
      overlayStack: [
        makeTransient('toast', { source: 'runtime', action: 'apiEvent', sourceId: kind }, kind === 'fail' ? 'failure' : 'success', { message }),
        ...state.transientLayer.overlayStack,
      ].slice(0, 4),
    },
    interactionStateMachine: {
      ...(state.interactionStateMachine ?? {}),
      currentState: nextState,
      lastEvent: message,
      transitions: [
        {
          from: previousState,
          to: nextState,
          event: message,
          riskLevel: state.confirmation?.level === 'strong' ? 'strongConfirm' : state.confirmation?.level === 'light' ? 'lightConfirm' : 'normal',
          sideEffects: retryable ? ['apiCall', 'retryableFeedback'] : ['uiState'],
          undoPolicy: retryable ? 'crossDeviceReceipt' : 'whiteboardHistory',
        },
        ...(state.interactionStateMachine?.transitions ?? []),
      ].slice(0, 10),
    },
    toast: message,
  }
}

function applyTeacherHomeState(state, result, connections, message, cloudResources) {
  const nextStudents = connections?.students
    ? mergeStudentConnectionState([], connections.students)
    : state.students
  const summary = connections?.summary ?? summarizeStudentConnections(nextStudents)
  const nextHomeState = createHomeState(result, nextStudents, {
    connectionScenario: connections?.scenario ?? 'current',
    lastReminderReceipt: null,
    receiptList: {
      status: 'idle',
      receipts: [],
      total: 0,
      unreadFailureCount: 0,
      lastLoadedAt: null,
    },
    loginForm: {
      account: result.account ?? result.teacher?.account ?? state.homeState.loginForm?.account ?? runtimeTeacherAccounts[0].account,
      password: '',
      mode: 'password',
    },
    loginState: result.loginState ?? result.switchState ?? result.addState ?? state.homeState.loginState,
  })
  const nextSession = syncSessionToPage({
    ...state.classroomSession,
    teacher: result.teacher ?? state.classroomSession.teacher,
    classInfo: result.classInfo ?? state.classroomSession.classInfo,
    lesson: result.lesson ?? state.classroomSession.lesson,
    device: result.device ?? state.classroomSession.device,
    studentSummary: summary,
  }, state.pages[state.pageIndex])

  return withFeedback({
    ...state,
    classroomSession: nextSession,
    students: nextStudents,
    studentConnectionState: {
      students: nextStudents,
      summary,
      lastUpdatedAt: new Date().toISOString(),
    },
    homeState: nextHomeState,
    cloudSpaceState: cloudResources
      ? createCloudSpaceState(cloudResources, {
          activeTab: cloudResources.tab ?? state.cloudSpaceState.activeTab,
          query: cloudResources.query ?? state.cloudSpaceState.query,
        })
      : state.cloudSpaceState,
    stripState: {
      ...state.stripState,
      activePanel: 'home',
      lifecycle: 'ready',
    },
    apiStatus: 'teacher home synced',
    apiLog: [
      `${message} → ${nextHomeState.teacher.name} / ${nextHomeState.classInfo.name} · source=${result.meta?.source ?? 'mock'}`,
      ...state.apiLog,
    ].slice(0, 4),
  }, 'success', `${nextHomeState.teacher.name}已同步：课表、云空间、班级和学生连接已刷新`)
}

function applyAction(state, action, payload = {}) {
  switch (action) {
    case 'NEXT_PAGE': {
      const nextIndex = Math.min(state.pageIndex + 1, state.pages.length - 1)
      if (!canEnterPage(state, nextIndex)) return blockExplainPage(state)
      return withFeedback({
        ...withPageIndex(state, nextIndex),
        apiStatus: 'page synced',
        apiLog: [`POST /api/whiteboard/courseware/cw-math-inequality/page → ${state.pages[nextIndex].id} · source=mock`, ...state.apiLog].slice(0, 4),
      }, 'success', '已切到下一页，并同步学生端页码')
    }
    case 'PREV_PAGE': {
      const nextIndex = Math.max(state.pageIndex - 1, 0)
      if (!canEnterPage(state, nextIndex)) return blockExplainPage(state)
      return withFeedback({
        ...withPageIndex(state, nextIndex),
        apiStatus: 'page synced',
        apiLog: [`POST /api/whiteboard/courseware/cw-math-inequality/page → ${state.pages[nextIndex].id} · source=mock`, ...state.apiLog].slice(0, 4),
      }, 'success', '已切到上一页，并同步学生端页码')
    }
    case 'SYNC_PAGE':
      return withFeedback({
        ...state,
        classroomSession: syncSessionToPage(state.classroomSession, state.pages[state.pageIndex]),
        apiStatus: 'page synced',
        apiLog: [`POST /api/whiteboard/sessions/${state.classroomSession.id}/sync-page → ${state.pages[state.pageIndex].id} · source=mock`, ...state.apiLog].slice(0, 4),
      }, 'success', '已同步当前页到学生端，失败学生已进入回执列表')
    case 'CAST_WHITEBOARD':
      return withFeedback({
        ...state,
        castState: {
          ...state.castState,
          whiteboardToStudents: 'casting',
          activeSource: { type: 'whiteboard', pageId: state.pages[state.pageIndex].id },
        },
        apiStatus: 'whiteboard cast started',
        apiLog: [`POST /api/whiteboard/cast/whiteboard-to-students → all readonly · source=mock`, ...state.apiLog].slice(0, 4),
      }, 'success', '白板已投到全班学生端，学生端只读观看')
    case 'LOCK_CLASS':
      const lockedStudents = state.students.map((student) => (
        student.connectionStatus === 'offline' ? student : { ...student, locked: true, receiptState: 'locked' }
      ))
      return withFeedback({
        ...state,
        students: lockedStudents,
        studentConnectionState: {
          students: lockedStudents,
          summary: summarizeStudentConnections(lockedStudents),
          lastUpdatedAt: new Date().toISOString(),
        },
        apiStatus: 'class locked',
        apiLog: ['POST /api/whiteboard/class-control/lock → online students · source=mock', ...state.apiLog].slice(0, 4),
      }, 'success', '已锁定在线学生平板，离线学生记录异常')
    case 'UNLOCK_CLASS': {
      const unlockedStudents = state.students.map((student) => ({
        ...student,
        locked: false,
        receiptState: student.connectionStatus === 'offline' ? 'failed' : 'received',
      }))
      return withFeedback({
        ...state,
        students: unlockedStudents,
        studentConnectionState: {
          students: unlockedStudents,
          summary: summarizeStudentConnections(unlockedStudents),
          lastUpdatedAt: new Date().toISOString(),
        },
        apiStatus: 'class unlocked',
        apiLog: ['POST /api/whiteboard/class-control/unlock → online students · source=mock', ...state.apiLog].slice(0, 4),
      }, 'success', '已解除在线学生平板锁定')
    }
    case 'SEND_CAPTURE':
      return withFeedback({
        ...state,
        captureStatus: 'sent',
      }, 'success', '截图已发送：39 人收到，3 人失败，可重试', true)
    case 'SEND_CAPTURE_RESULT': {
      const receipt = payload.receipt ?? { successCount: 38, failedCount: 4 }
      return withFeedback({
        ...state,
        confirmation: null,
        captureStatus: 'sent',
        captureTask: payload.task ? { ...payload.task, result: 'sent' } : state.captureTask,
        apiStatus: 'capture sent',
        apiLog: [`POST /api/whiteboard/screenshots/send → send_capture 成功${receipt.successCount}/失败${receipt.failedCount} · source=mock`, ...state.apiLog].slice(0, 4),
      }, 'success', `截图已发送：${receipt.successCount} 人收到，${receipt.failedCount} 人失败，可重试`, receipt.failedCount > 0)
    }
    case 'PUSH_PRACTICE':
      const targetCount = state.selectedTarget?.count ?? mockPractice.total
      const failedCount = Math.min(state.selectedTarget?.id === 'all' ? 3 : 1, targetCount)
      return withFeedback({
        ...withPageIndex(state, Math.min(1, state.pages.length - 1)),
        practiceSession: {
          sessionId: 'practice-live-001',
          interactionPageId: state.pages[Math.min(1, state.pages.length - 1)].id,
          status: 'collecting',
          targetType: state.selectedTarget.id,
          targetLabel: state.selectedTarget.label,
          targetCount,
          targetStudentIds: state.selectedTarget.id === 'selected' ? state.selectedStudentIds : state.students.map((student) => student.id),
          answerVisibility: 'hidden',
          receipt: {
            successCount: targetCount - failedCount,
            failedCount,
          },
        },
        practiceStage: 'waiting',
        answerVisibility: 'hidden',
        practiceProgress: {
          submitted: Math.min(mockPractice.submitted, targetCount),
          graded: Math.min(mockPractice.graded, targetCount),
          pending: Math.max(targetCount - mockPractice.submitted, 0),
          autoGraded: Math.min(mockPractice.graded, targetCount),
          exception: failedCount,
          correctRate: mockPractice.correctRate,
          topStudents: mockPractice.topStudents,
          leaderboard: mockPractice.topStudents.map((name, index) => ({ rank: index + 1, name, status: 'listed' })),
        },
        apiStatus: 'practice collecting',
        apiLog: [`POST /api/whiteboard/practice/push → ${state.selectedTarget.label} ${targetCount}人 · source=mock`, ...state.apiLog].slice(0, 4),
      }, 'success', `随堂练已推送给${state.selectedTarget.label}，开始回收与预批改`)
    case 'PUSH_PRACTICE_RESULT': {
      const session = payload.session?.targetCount
        ? payload.session
        : {
            sessionId: 'practice-live-001',
            targetType: state.selectedTarget.id,
            targetLabel: state.selectedTarget.label,
            targetCount: state.selectedTarget.count,
            receipt: {
              successCount: Math.max(state.selectedTarget.count - (state.selectedTarget.id === 'all' ? 3 : 1), 0),
              failedCount: Math.min(state.selectedTarget.id === 'all' ? 3 : 1, state.selectedTarget.count),
            },
          }
      const progress = payload.progress ?? mockPractice
      const progressStudents = progress.students ? mergeStudentConnectionState(state.students, progress.students) : state.students
      return withFeedback({
        ...withPageIndex(state, Math.min(1, state.pages.length - 1)),
        confirmation: null,
        practiceSession: {
          ...session,
          answerVisibility: session.answerVisibility ?? 'hidden',
        },
        practiceStage: 'waiting',
        answerVisibility: 'hidden',
        students: progressStudents,
        studentConnectionState: {
          students: progressStudents,
          summary: summarizeStudentConnections(progressStudents),
          lastUpdatedAt: new Date().toISOString(),
        },
        practiceProgress: {
          submitted: Math.min(progress.submitted, session.targetCount),
          graded: Math.min(progress.graded, session.targetCount),
          pending: progress.pending ?? Math.max(session.targetCount - progress.submitted, 0),
          autoGraded: progress.autoGraded ?? progress.graded,
          exception: progress.exception ?? session.receipt?.failedCount ?? 0,
          correctRate: progress.correctRate,
          topStudents: progress.topStudents ?? [],
          leaderboard: progress.leaderboard ?? [],
        },
        apiStatus: 'practice collecting',
        apiLog: [`POST /api/whiteboard/practice/push → ${session.targetLabel} ${session.targetCount}人，成功${session.receipt.successCount}/失败${session.receipt.failedCount} · source=mock`, ...state.apiLog].slice(0, 4),
      }, 'success', `随堂练已推送给${session.targetLabel}，回执 ${session.receipt.successCount}/${session.targetCount}`)
    }
    case 'CLEAR_PAGE':
      return withFeedback({
        ...state,
        clearedPage: {
          pageId: state.pages[state.pageIndex].id,
          pageIndex: state.pageIndex,
          snapshot: state.boardState.objectLayers[state.pages[state.pageIndex].id],
        },
        boardState: updateObjectLayer(state.boardState, state.pages[state.pageIndex].id, (layer) => ({
          ...layer,
          annotations: ['当前页上层对象已清空，可恢复'],
          objects: [],
          saveState: 'dirty',
          history: [...layer.history, { type: 'clear', at: new Date().toISOString() }],
        })),
        apiLog: [`POST /api/whiteboard/pages/${state.pages[state.pageIndex].id}/clear → objectLayerOnly · source=mock`, ...state.apiLog].slice(0, 4),
      }, 'success', '当前页上层批注已清空，底层课件保持只读')
    case 'END_CLASS':
      return withFeedback({
        ...state,
        boardState: { ...state.boardState, saveState: 'saving' },
        castState: { ...state.castState, whiteboardToStudents: 'ending', studentToWhiteboard: 'ending' },
        apiStatus: 'ending class transaction',
        apiLog: ['POST /api/whiteboard/classroom/end → save_board, stop_cast, sync_record · source=mock', ...state.apiLog].slice(0, 4),
      }, 'success', '已进入结束授课事务：保存板书、停止投屏、同步记录')
    case 'END_CAST':
      return withFeedback({
        ...state,
        castState: {
          ...state.castState,
          whiteboardToStudents: 'standby',
          studentToWhiteboard: 'idle',
          activeSource: null,
          reconnectHint: '若学生投屏断线，需老师重新发起或点名',
        },
        apiStatus: 'cast ending',
        apiLog: ['POST /api/whiteboard/cast/end → 等待断开学生投屏回执 · source=mock', ...state.apiLog].slice(0, 4),
      }, 'success', '正在结束投屏并等待学生端回执')
    case 'RANDOM_STUDENT': {
      const onlineStudents = state.students.filter((student) => student.status !== 'offline')
      const pick = onlineStudents[(state.apiLog.length + state.pageIndex) % onlineStudents.length] ?? state.students[0]
      return withFeedback({
        ...state,
        randomPick: pick,
        apiStatus: 'random student picked',
        apiLog: [`POST /api/whiteboard/classroom/random-student → ${pick.name} · source=mock`, ...state.apiLog].slice(0, 4),
      }, 'success', `随机点名：${pick.name}`)
    }
    case 'GENERATE_PRACTICE': {
      const generatedPage = {
        id: `p-generated-${Date.now()}`,
        type: 'practice',
        title: 'AI 生成互动页：同类型不等式',
        subtitle: '语音助手生成 · 播放时可推送',
        body: ['判断 x < 3 的数轴表示', 'A. 空心点向左', 'B. 实心点向右', 'C. 实心点向左', 'D. 空心点向右'],
        promptNote: '语音已生成互动页；推送前仍隐藏正确答案',
        answerNote: '正确答案：A；严格小于使用空心点，方向向左',
        annotations: ['AI 生成题 · 待老师确认推送'],
        interactionButtons: [
          { id: 'push_ai_practice', label: '推送 AI 生成题', action: 'PUSH_PRACTICE', kind: 'primary' },
        ],
      }
      const pages = [...state.pages]
      pages.splice(state.pageIndex + 1, 0, generatedPage)
      const nextState = {
        ...state,
        pages,
        boardState: {
          ...state.boardState,
          sourceLayers: {
            ...state.boardState.sourceLayers,
            ...createSourceLayers([generatedPage]),
          },
          objectLayers: {
            ...state.boardState.objectLayers,
            ...createObjectLayers([generatedPage]),
          },
          saveState: 'dirty',
        },
        apiStatus: 'voice generated practice page',
        apiLog: ['POST /api/whiteboard/voice/generate-practice → interaction page · source=mock', ...state.apiLog].slice(0, 4),
      }
      return withFeedback(withPageIndex(nextState, state.pageIndex + 1), 'success', '语音已生成同类型互动页，推送前不展示答案')
    }
    case 'GENERATE_SHAPE': {
      const pageId = state.pages[state.pageIndex].id
      const shapeObject = {
        id: `shape-${Date.now()}`,
        type: 'ai-shape',
        shape: payload.shape ?? 'isosceles-triangle',
        label: 'AI 生成图形',
        createdBy: 'voice',
      }
      return withFeedback({
        ...state,
        boardState: updateObjectLayer(state.boardState, pageId, (layer) => ({
          ...layer,
          objects: [...layer.objects, shapeObject],
          annotations: [...new Set([...layer.annotations, 'AI 生成图形已进入对象层'])],
          saveState: 'dirty',
          history: [...layer.history, { type: 'create-shape', objectId: shapeObject.id }],
        })),
        apiStatus: 'voice generated board object',
        apiLog: [`POST /api/whiteboard/pages/${pageId}/objects → ${shapeObject.shape} · source=mock`, ...state.apiLog].slice(0, 4),
      }, 'success', '语音已生成简单图形，作为上层白板对象可选中/撤销')
    }
    default:
      return state
  }
}

function reducer(state, event) {
  switch (event.type) {
    case 'TOGGLE_BALL': {
      const bounds = event.bounds ?? { width: 1180, height: 664 }
      const openingFromCollapsed = !state.ballOpen && state.floatingBall.collapsed
      const floatingBall = openingFromCollapsed
        ? expandCollapsedBall(state.floatingBall, bounds)
        : state.ballOpen && state.floatingBall.edge !== 'none'
          ? snapBallToEdge({ ...state.floatingBall, dragPhase: 'idle' }, bounds)
          : {
              ...state.floatingBall,
              dragPhase: 'idle',
            }
      return {
        ...state,
        ballOpen: !state.ballOpen,
        toolPanelOpen: false,
        // 点球开/收环即退出就地绘制态：绘制需再次显式选笔，避免默认/残留绘制态
        inkEngaged: false,
        floatingBall,
        transientLayer: {
          ...state.transientLayer,
          overlayStack: [
            makeTransient('floatingRing', { source: 'floatingBall', action: 'click', sourceId: 'ai-ball' }, !state.ballOpen ? 'opening' : 'closing', { edge: floatingBall.edge }),
            ...state.transientLayer.overlayStack,
          ].slice(0, 4),
        },
      }
    }
    case 'CLOSE_FLOATING_TOOL':
      return withFeedback({
        ...state,
        ballOpen: false,
        toolPanelOpen: false,
        captureStatus: state.captureStatus === 'dragging' ? 'ready' : state.captureStatus,
        selectionActive: false,
        transientLayer: {
          ...state.transientLayer,
          dragState: null,
          overlayStack: [
            makeTransient('floatingRing', { source: 'floatingBall', action: 'centerClick', sourceId: 'ai-ball' }, 'closing', { edge: state.floatingBall.edge }),
            ...state.transientLayer.overlayStack,
          ].slice(0, 4),
        },
      }, 'cancel', 'AI 悬浮球已收回')
    case 'BALL_DRAG_START':
      return {
        ...state,
        ballOpen: false,
        toolPanelOpen: false,
        floatingBall: {
          ...state.floatingBall,
          collapsed: false,
          dragPhase: 'dragging',
          hoverTarget: 'none',
          dropResult: 'none',
        },
        transientLayer: {
          ...state.transientLayer,
          dragState: {
            targetType: 'floatingBall',
            phase: 'dragging',
            hoverTarget: 'none',
            dropResult: 'none',
          },
        },
      }
    case 'BALL_DRAG_MOVE': {
      const bounds = event.bounds ?? { width: 1180, height: 664 }
      const size = state.floatingBall.size ?? defaultFloatingBall.size
      const clamped = clampBallToBounds(event.x, event.y, bounds, size)
      const edge = classifyBallEdge(clamped.x, clamped.y, bounds, size)
      const phase = edge === 'none' ? 'dragging' : 'targetHover'
      return {
        ...state,
        floatingBall: {
          ...state.floatingBall,
          ...clamped,
          edge,
          collapsed: false,
          dragPhase: phase,
          hoverTarget: edge === 'none' ? 'none' : `edge${edge[0].toUpperCase()}${edge.slice(1)}`,
        },
        transientLayer: {
          ...state.transientLayer,
          dragState: {
            targetType: 'floatingBall',
            phase,
            hoverTarget: edge === 'none' ? 'none' : `edge${edge[0].toUpperCase()}${edge.slice(1)}`,
            dropResult: 'none',
          },
        },
      }
    }
    case 'BALL_DRAG_END': {
      const bounds = event.bounds ?? { width: 1180, height: 664 }
      const size = state.floatingBall.size ?? defaultFloatingBall.size
      const clamped = clampBallToBounds(event.x, event.y, bounds, size)
      const edge = classifyBallEdge(clamped.x, clamped.y, bounds, size)
      const snapped = snapBallToEdge({
        ...state.floatingBall,
        ...clamped,
        edge,
        dragPhase: edge === 'none' ? 'rebounding' : 'snapping',
        hoverTarget: edge === 'none' ? 'none' : `edge${edge[0].toUpperCase()}${edge.slice(1)}`,
      }, bounds)
      return withFeedback({
        ...state,
        ballOpen: false,
        floatingBall: {
          ...snapped,
          dragPhase: 'idle',
          dropResult: edge === 'none' ? 'rebounded' : 'snapped',
        },
        transientLayer: {
          ...state.transientLayer,
          dragState: {
            targetType: 'floatingBall',
            phase: edge === 'none' ? 'rebounding' : 'committed',
            hoverTarget: edge === 'none' ? 'none' : `edge${edge[0].toUpperCase()}${edge.slice(1)}`,
            dropResult: edge === 'none' ? 'rebounded' : 'snapped',
          },
        },
        apiStatus: 'floating ball ui-state saved',
        apiLog: [`PATCH /api/whiteboard/sessions/${state.classroomSession.id}/ui-state/floating-ball → edge=${edge}, collapsed=${edge !== 'none'} · source=mock`, ...state.apiLog].slice(0, 4),
      }, 'success', edge === 'none' ? '悬浮球已回弹到可见区域' : '悬浮球已吸附到边缘并半收')
    }
    // 展开态拖动：按住中心 AI 拖动整个辐射环，保持 ballOpen/toolPanelOpen 不收环，仅移动位置（不吸边）
    case 'BALL_RING_DRAG_MOVE': {
      const bounds = event.bounds ?? { width: 1180, height: 664 }
      const size = state.floatingBall.size ?? defaultFloatingBall.size
      const clamped = clampBallToBounds(event.x, event.y, bounds, size)
      return {
        ...state,
        floatingBall: {
          ...state.floatingBall,
          ...clamped,
          edge: 'none',
          collapsed: false,
          dragPhase: 'dragging',
          hoverTarget: 'none',
        },
      }
    }
    case 'BALL_RING_DRAG_END':
      return {
        ...state,
        floatingBall: { ...state.floatingBall, dragPhase: 'idle', dropResult: 'none' },
      }
    case 'SYNC_STRIP_ACTIVE_PANEL': {
      const panelId = normalizeStripPanelId(event.panelId ?? state.stripState.activePanel)
      if (state.stripState.activePanel === panelId) return state
      return {
        ...state,
        stripState: {
          ...state.stripState,
          activePanel: panelId,
          lifecycle: state.stripState.collapsed ? 'collapsed' : 'ready',
        },
      }
    }
    case 'OPEN_STRIP_PANEL': {
      const panelId = normalizeStripPanelId(event.panelId)
      const panel = runtimeStripPanels.find((item) => item.id === panelId) ?? runtimeStripPanels[0]
      const opensMoreTool = panel.id === 'more'
      return withFeedback({
        ...state,
        ballOpen: false,
        toolPanelOpen: opensMoreTool,
        activeTool: opensMoreTool ? 'more' : state.activeTool,
        floatingToolState: opensMoreTool ? getFloatingToolState('more') : state.floatingToolState,
        captureStatus: opensMoreTool ? 'idle' : state.captureStatus,
        selectionActive: opensMoreTool ? false : state.selectionActive,
        stripState: {
          ...state.stripState,
          activePanel: panel.id,
          collapsed: false,
          lifecycle: panel.status === 'ready' ? 'ready' : 'empty',
        },
        transientLayer: {
          ...state.transientLayer,
          overlayStack: [
            makeTransient('stripPanel', { source: 'strip', action: 'click', sourceId: panel.id }, 'opening', { panelId: panel.id }),
            ...state.transientLayer.overlayStack,
          ].slice(0, 4),
        },
      }, panel.status === 'ready' ? 'success' : 'confirm', `已打开条形组件「${panel.label}」：${panel.status === 'ready' ? '接入运行态' : 'MVP 契约占位'}`)
    }
    case 'CLOSE_STRIP_PANEL': {
      const panelId = normalizeStripPanelId(event.panelId ?? state.stripState.activePanel)
      return withFeedback({
        ...state,
        ballOpen: false,
        toolPanelOpen: false,
        selectionActive: false,
        captureStatus: state.captureStatus === 'dragging' ? 'ready' : state.captureStatus,
        stripState: {
          ...state.stripState,
          activePanel: 'home',
          lifecycle: 'closed',
        },
        transientLayer: {
          ...state.transientLayer,
          dragState: null,
          overlayStack: [
            makeTransient('stripPanel', { source: 'strip', action: 'toggle-close', sourceId: panelId }, 'closing', { panelId }),
            ...state.transientLayer.overlayStack,
          ].slice(0, 4),
        },
      }, 'cancel', `已收起条形组件「${panelId}」`)
    }
    case 'TOGGLE_STRIP_COLLAPSE': {
      const collapsed = typeof event.collapsed === 'boolean' ? event.collapsed : !state.stripState.collapsed
      return withFeedback({
        ...state,
        stripState: {
          ...state.stripState,
          collapsed,
          edge: collapsed ? (state.stripState.edge === 'right' ? 'right' : 'left') : state.stripState.edge,
          x: collapsed ? (state.stripState.edge === 'right' ? state.stripState.x : 0) : Math.max(16, state.stripState.x || 16),
          lifecycle: collapsed ? 'collapsed' : 'ready',
        },
        apiStatus: 'strip ui-state saved',
        apiLog: [`PATCH /api/whiteboard/sessions/${state.classroomSession.id}/ui-state/side-strip → collapsed=${String(collapsed)} edge=${state.stripState.edge} · source=mock`, ...state.apiLog].slice(0, 4),
      }, 'success', collapsed ? '条形组件已收起为边缘把手' : '条形组件已展开')
    }
    case 'STRIP_DRAG_START':
      return {
        ...state,
        stripState: {
          ...state.stripState,
          collapsed: false,
          lifecycle: 'dragging',
        },
        transientLayer: {
          ...state.transientLayer,
          dragState: {
            targetType: 'sideStrip',
            phase: 'dragging',
            hoverTarget: 'none',
            dropResult: 'none',
          },
        },
      }
    case 'STRIP_DRAG_MOVE': {
      const bounds = event.bounds ?? { width: 1180, height: 664 }
      const clamped = clampStripToBounds(event.x, event.y, bounds)
      const edge = classifyStripEdge(clamped.x, bounds)
      return {
        ...state,
        stripState: {
          ...state.stripState,
          ...clamped,
          edge,
          collapsed: false,
          lifecycle: edge === 'none' ? 'dragging' : 'targetHover',
        },
        transientLayer: {
          ...state.transientLayer,
          dragState: {
            targetType: 'sideStrip',
            phase: edge === 'none' ? 'dragging' : 'targetHover',
            hoverTarget: edge === 'none' ? 'none' : `edge${edge[0].toUpperCase()}${edge.slice(1)}`,
            dropResult: 'none',
          },
        },
      }
    }
    case 'STRIP_DRAG_END': {
      const bounds = event.bounds ?? { width: 1180, height: 664 }
      const clamped = clampStripToBounds(event.x, event.y, bounds)
      const edge = classifyStripEdge(clamped.x, bounds)
      const snapped = snapStripToEdge({
        ...state.stripState,
        ...clamped,
        edge,
        collapsed: false,
        lifecycle: 'ready',
      }, bounds)
      return withFeedback({
        ...state,
        stripState: snapped,
        transientLayer: {
          ...state.transientLayer,
          dragState: {
            targetType: 'sideStrip',
            phase: edge === 'none' ? 'rebounding' : 'committed',
            hoverTarget: edge === 'none' ? 'none' : `edge${edge[0].toUpperCase()}${edge.slice(1)}`,
            dropResult: edge === 'none' ? 'positioned' : 'snapped',
          },
        },
        apiStatus: 'strip ui-state saved',
        apiLog: [`PATCH /api/whiteboard/sessions/${state.classroomSession.id}/ui-state/side-strip → x=${snapped.x},y=${snapped.y},edge=${edge},collapsed=false · source=mock`, ...state.apiLog].slice(0, 4),
      }, 'success', edge === 'none' ? '条形组件已移动到当前位置' : '条形组件已吸附到边缘')
    }
    case 'UPDATE_LOGIN_FORM':
      return {
        ...state,
        homeState: {
          ...state.homeState,
          loginForm: {
            ...state.homeState.loginForm,
            [event.field]: event.value,
          },
        },
      }
    case 'LOGIN_FORM_ERROR':
      return withFeedback({
        ...state,
        homeState: {
          ...state.homeState,
          loginState: 'login-form-error',
        },
      }, 'fail', '请输入教师端账号和密码后再登录')
    case 'SET_HOME_OVERLAY':
      return {
        ...state,
        homeState: {
          ...state.homeState,
          activeOverlay: event.overlay,
        },
      }
    case 'TEACHER_LOGIN_RESULT':
    case 'TEACHER_SWITCH_RESULT':
    case 'ADD_TEACHER_RESULT':
      return applyTeacherHomeState(
        state,
        event.result,
        event.connections,
        event.type === 'TEACHER_LOGIN_RESULT'
          ? 'POST /api/whiteboard/teachers/login'
          : event.type === 'ADD_TEACHER_RESULT'
            ? 'POST /api/whiteboard/teachers/accounts'
            : 'POST /api/whiteboard/teachers/switch',
        event.cloudResources,
      )
    case 'TEACHER_LOGOUT':
      return withFeedback({
        ...state,
        homeState: {
          ...state.homeState,
          loginState: 'logged-out',
          loginForm: {
            ...state.homeState.loginForm,
            password: '',
          },
          lastSyncedAt: new Date().toISOString(),
        },
        apiStatus: 'teacher account logged out',
        apiLog: [`POST /api/whiteboard/teachers/logout → ${state.homeState.activeTeacherId} · source=mock`, ...state.apiLog].slice(0, 4),
      }, 'success', '教师账号已退出，课堂未下课')
    case 'HOME_REFRESH_RESULT': {
      const schedule = event.result
      const nextHomeState = {
        ...state.homeState,
        lesson: schedule.currentLesson ?? state.homeState.lesson,
        nextLesson: schedule.nextLesson ?? state.homeState.nextLesson,
        scheduleToday: schedule.scheduleToday ?? state.homeState.scheduleToday,
        cloudSummary: schedule.cloudSummary ?? state.homeState.cloudSummary,
        preClassNotice: schedule.preClassNotice ?? state.homeState.preClassNotice,
        autoSwitchPreview: schedule.nextLesson ?? state.homeState.autoSwitchPreview,
        lastSyncedAt: new Date().toISOString(),
      }
      return withFeedback({
        ...state,
        classroomSession: {
          ...state.classroomSession,
          lesson: nextHomeState.lesson,
        },
        homeState: nextHomeState,
        apiStatus: 'home schedule refreshed',
        apiLog: [`GET /api/whiteboard/teachers/${nextHomeState.activeTeacherId}/schedule/today → ${nextHomeState.scheduleToday.length} lessons · source=${schedule.meta?.source ?? 'mock'}`, ...state.apiLog].slice(0, 4),
      }, 'success', '主页课表、云空间摘要和教师端课前信息已刷新')
    }
    case 'STUDENT_CONNECTIONS_RESULT': {
      const nextStudents = mergeStudentConnectionState(state.students, event.result.students ?? state.students)
      const summary = event.result.summary ?? summarizeStudentConnections(nextStudents)
      return withFeedback({
        ...state,
        students: nextStudents,
        studentConnectionState: {
          students: nextStudents,
          summary,
          lastUpdatedAt: new Date().toISOString(),
        },
        classroomSession: {
          ...state.classroomSession,
          studentSummary: summary,
        },
        homeState: {
          ...state.homeState,
          attendanceRate: summary.total ? Math.round((summary.online / summary.total) * 100) : 0,
          connectionScenario: event.result.scenario ?? state.homeState.connectionScenario,
          activeOverlay: 'abnormal',
          lastSyncedAt: new Date().toISOString(),
        },
        apiStatus: 'student connections refreshed',
        apiLog: [`GET /api/whiteboard/sessions/current/students → online ${summary.online}/offline ${summary.offline}/abnormal ${summary.abnormal} · source=${event.result.meta?.source ?? 'mock'}`, ...state.apiLog].slice(0, 4),
      }, event.result.scenario === 'mixed' ? 'fail' : 'success', event.result.scenario === 'mixed' ? '已模拟离线/异常学生，主页和课堂控制同步告警' : '学生连接状态已刷新')
    }
    case 'REMIND_UNCONNECTED_RESULT': {
      const receipt = event.result
      const targetIds = new Set(receipt.targetStudentIds ?? [])
      const nextStudents = state.students.map((student) => (
        targetIds.has(student.id)
          ? {
              ...student,
              receiptState: student.connectionStatus === 'offline' ? 'failed' : 'received',
              messageReceipt: {
                lastMessageId: receipt.messageId,
                delivered: student.connectionStatus !== 'offline',
                retryable: student.connectionStatus === 'offline',
              },
            }
          : student
      ))
      const summary = summarizeStudentConnections(nextStudents)
      return withFeedback({
        ...state,
        students: nextStudents,
        studentConnectionState: {
          students: nextStudents,
          summary,
          lastUpdatedAt: new Date().toISOString(),
        },
        homeState: {
          ...state.homeState,
          lastReminderReceipt: receipt,
          activeOverlay: 'receipt',
          receiptList: {
            ...state.homeState.receiptList,
            status: 'stale',
            receipts: [
              receipt,
              ...(state.homeState.receiptList?.receipts ?? []).filter((item) => item.messageId !== receipt.messageId),
            ].slice(0, 5),
            total: Math.max(state.homeState.receiptList?.total ?? 0, 1),
            unreadFailureCount: receipt.failedCount,
            lastLoadedAt: state.homeState.receiptList?.lastLoadedAt ?? null,
          },
          lastSyncedAt: new Date().toISOString(),
        },
        apiStatus: 'unconnected reminder sent',
        apiLog: [`POST /api/whiteboard/class-control/remind-unconnected → success ${receipt.successCount}/failed ${receipt.failedCount} · source=${receipt.meta?.source ?? 'mock'}`, ...state.apiLog].slice(0, 4),
      }, receipt.failedCount > 0 ? 'fail' : 'success', `已提醒未连接学生：成功${receipt.successCount}，失败${receipt.failedCount}，可重试${receipt.retryableStudentIds?.length ?? 0}`)
    }
    case 'MESSAGE_RECEIPTS_RESULT': {
      const receiptResult = event.result
      return withFeedback({
        ...state,
        homeState: {
          ...state.homeState,
          activeOverlay: 'receipt',
          receiptList: {
            status: 'ready',
            receipts: receiptResult.receipts ?? [],
            total: receiptResult.total ?? 0,
            unreadFailureCount: receiptResult.unreadFailureCount ?? 0,
            lastLoadedAt: new Date().toISOString(),
          },
          lastSyncedAt: new Date().toISOString(),
        },
        apiStatus: 'message receipts loaded',
        apiLog: [`GET /api/whiteboard/class-control/receipts → ${receiptResult.total ?? 0} receipts · source=${receiptResult.meta?.source ?? 'mock'}`, ...state.apiLog].slice(0, 4),
      }, (receiptResult.unreadFailureCount ?? 0) > 0 ? 'fail' : 'success', `已查看消息回执：共${receiptResult.total ?? 0}条，失败${receiptResult.unreadFailureCount ?? 0}人次`)
    }
    case 'TOGGLE_DEVICE_STATUS': {
      const current = state.homeState.device[event.device]
      const nextValue = event.device === 'network'
        ? current === 'online' ? 'degraded' : 'online'
        : event.device === 'microphone'
          ? current === 'ready' ? 'muted' : 'ready'
          : current === 'standby' ? 'error' : 'standby'
      const nextDevice = {
        ...state.homeState.device,
        [event.device]: nextValue,
      }
      return withFeedback({
        ...state,
        classroomSession: {
          ...state.classroomSession,
          device: nextDevice,
        },
        homeState: {
          ...state.homeState,
          device: nextDevice,
          lastSyncedAt: new Date().toISOString(),
        },
        apiStatus: 'home device checklist updated',
        apiLog: [`PATCH /api/whiteboard/home/device-check → ${event.device}:${nextValue} · source=mock`, ...state.apiLog].slice(0, 4),
      }, nextValue === 'online' || nextValue === 'ready' || nextValue === 'standby' ? 'success' : 'fail', `课前检查设备状态：${event.device}=${nextValue}`)
    }
    case 'CLOUD_QUERY_CHANGE':
      return {
        ...state,
        cloudSpaceState: {
          ...state.cloudSpaceState,
          query: event.value,
          searchStatus: 'editing',
        },
      }
    case 'CLOUD_RESOURCES_RESULT': {
      const result = event.result
      const nextCloudSpaceState = createCloudSpaceState(result, {
        activeTab: result.tab ?? event.tab ?? state.cloudSpaceState.activeTab,
        query: result.query ?? event.query ?? state.cloudSpaceState.query,
        selectedResourceId: state.cloudSpaceState.selectedResourceId,
        openedResource: state.cloudSpaceState.openedResource,
        readonlyGuard: state.cloudSpaceState.readonlyGuard,
        annotationCopy: state.cloudSpaceState.annotationCopy,
        sourceChecksumSnapshot: state.cloudSpaceState.sourceChecksumSnapshot,
      })
      return withFeedback({
        ...state,
        cloudSpaceState: nextCloudSpaceState,
        stripState: {
          ...state.stripState,
          activePanel: 'cloud',
          lifecycle: 'ready',
        },
        apiStatus: 'cloud resources searched',
        apiLog: [`${result.meta?.endpoint ?? 'GET /api/whiteboard/cloud/resources'} → ${nextCloudSpaceState.resources.length} items · searchMode=${result.searchMode ?? 'backend-index'} · source=${result.meta?.source ?? 'mock'}`, ...state.apiLog].slice(0, 4),
      }, 'success', `云空间后端检索完成：${nextCloudSpaceState.resources.length} 条`)
    }
    case 'CLOUD_OPEN_RESULT': {
      const result = event.result
      if (result.allowed === false) {
        return withFeedback({
          ...state,
          cloudSpaceState: {
            ...state.cloudSpaceState,
            selectedResourceId: result.resourceId ?? state.cloudSpaceState.selectedResourceId,
            readonlyGuard: result,
            searchStatus: 'ready',
            lastSyncedAt: new Date().toISOString(),
          },
          apiStatus: 'cloud resource open rejected',
          apiLog: [`${result.meta?.endpoint ?? 'POST /api/whiteboard/cloud/resources/open'} → allowed=false reason=${result.reason} teacher=${result.teacherId ?? state.homeState.activeTeacherId} · source=${result.meta?.source ?? 'mock'}`, ...state.apiLog].slice(0, 4),
        }, 'fail', result.message ?? '当前教师无权打开该云空间资源')
      }
      const resource = result.resource
      const openedResource = {
        ...resource,
        mode: result.mode ?? event.mode,
        sourceChecksumBefore: result.sourceChecksumBefore,
        sourceChecksumAfter: result.sourceChecksumAfter,
        openedAt: result.openedAt,
      }
      const materialType = resource.type === 'homework'
        ? 'homework-review'
        : resource.type === 'record'
          ? 'class-record'
          : 'courseware'
      const nextSession = {
        ...state.classroomSession,
        mode: materialType,
        currentMaterial: {
          ...state.classroomSession.currentMaterial,
          type: materialType,
          resourceId: resource.id,
          sourceId: resource.id,
          title: resource.title,
          mode: openedResource.mode,
          readonly: true,
          annotationPolicy: resource.annotationPolicy,
          sourceChecksum: resource.sourceChecksum,
        },
      }
      return withFeedback({
        ...state,
        classroomSession: nextSession,
        cloudSpaceState: {
          ...state.cloudSpaceState,
          selectedResourceId: resource.id,
          openedResource,
          readonlyGuard: null,
          searchStatus: 'ready',
          sourceChecksumSnapshot: {
            resourceId: resource.id,
            before: result.sourceChecksumBefore,
            after: result.sourceChecksumAfter,
            sourceMutated: result.sourceMutated,
          },
          lastSyncedAt: new Date().toISOString(),
        },
        apiStatus: 'cloud resource opened',
        apiLog: [`${result.meta?.endpoint ?? 'POST /api/whiteboard/cloud/resources/open'} → ${resource.id}:${result.mode} readonly=${String(result.readonlySource)} checksumStable=${String(result.sourceChecksumBefore === result.sourceChecksumAfter)} · source=${result.meta?.source ?? 'mock'}`, ...state.apiLog].slice(0, 4),
      }, 'success', result.mode === 'present' ? `已放映课件：${resource.title}` : `已打开只读资源：${resource.title}`)
    }
    case 'CLOUD_EDIT_REJECTED': {
      const result = event.result
      return withFeedback({
        ...state,
        cloudSpaceState: {
          ...state.cloudSpaceState,
          selectedResourceId: result.resourceId,
          readonlyGuard: result,
          sourceChecksumSnapshot: {
            resourceId: result.resourceId,
            before: result.sourceChecksumBefore,
            after: result.sourceChecksumAfter,
            sourceMutated: result.sourceMutated,
          },
          lastSyncedAt: new Date().toISOString(),
        },
        apiStatus: 'cloud source edit rejected',
        apiLog: [`${result.meta?.endpoint ?? 'POST /api/whiteboard/cloud/resources/edit-guard'} → allowed=false checksumStable=${String(result.sourceChecksumBefore === result.sourceChecksumAfter)} · source=${result.meta?.source ?? 'mock'}`, ...state.apiLog].slice(0, 4),
      }, 'fail', result.message ?? '源文件只读，编辑请求已拒绝')
    }
    case 'CLOUD_ANNOTATION_COPY_RESULT': {
      const result = event.result
      if (result.allowed === false) {
        return withFeedback({
          ...state,
          cloudSpaceState: {
            ...state.cloudSpaceState,
            selectedResourceId: result.resourceId ?? state.cloudSpaceState.selectedResourceId,
            readonlyGuard: result,
            lastSyncedAt: new Date().toISOString(),
          },
          apiStatus: 'cloud annotation copy rejected',
          apiLog: [`${result.meta?.endpoint ?? 'POST /api/whiteboard/cloud/resources/annotation-copies'} → allowed=false reason=${result.reason} teacher=${result.teacherId ?? state.homeState.activeTeacherId} · source=${result.meta?.source ?? 'mock'}`, ...state.apiLog].slice(0, 4),
        }, 'fail', result.message ?? '当前资源不能另存批注副本')
      }
      return withFeedback({
        ...state,
        boardState: {
          ...state.boardState,
          saveState: 'clean',
        },
        cloudSpaceState: {
          ...state.cloudSpaceState,
          selectedResourceId: result.copy?.resourceId ?? state.cloudSpaceState.selectedResourceId,
          annotationCopy: result.copy,
          sourceChecksumSnapshot: {
            resourceId: result.copy?.resourceId,
            before: result.sourceChecksumBefore,
            after: result.sourceChecksumAfter,
            sourceMutated: result.sourceMutated,
          },
          lastSyncedAt: new Date().toISOString(),
        },
        apiStatus: 'cloud annotation copy saved',
        apiLog: [`${result.meta?.endpoint ?? 'POST /api/whiteboard/cloud/resources/annotation-copies'} → copy=${result.copy?.copyId} sourceMutated=${String(result.sourceMutated)} checksumStable=${String(result.sourceChecksumBefore === result.sourceChecksumAfter)} · source=${result.meta?.source ?? 'mock'}`, ...state.apiLog].slice(0, 4),
      }, 'success', `批注已另存到教师云空间：${result.copy?.resourceTitle}`)
    }
    case 'OPEN_WHITEBOARD':
      // 点「白板」=进入空白可写白板（与课件只读播放分离）
      return {
        ...state,
        classroomSession: {
          ...state.classroomSession,
          mode: 'board',
          currentMaterial: {
            ...state.classroomSession.currentMaterial,
            type: 'whiteboard',
            mode: 'board',
            resourceId: 'local-board',
            title: '空白白板',
            readonly: false,
          },
        },
        apiStatus: 'whiteboard opened',
      }
    case 'SET_INK_STYLE':
      // 三环：设置笔迹颜色/粗细，环保持展开，不收起
      return {
        ...state,
        inkStyle: {
          ...(state.inkStyle ?? { color: '#2f6bff', width: 3 }),
          ...(event.color ? { color: event.color } : {}),
          ...(event.width ? { width: event.width } : {}),
        },
        toast: event.color ? '已切换笔迹颜色' : '已调整笔迹粗细',
      }
    case 'BALL_SUBTOOL_SELECT': {
      // 二环子项：保持环展开并给反馈；笔型/板擦模式真实作用到就地墨迹层
      const baseInk = state.inkStyle ?? { color: '#2f6bff', width: 3, penType: 'hard', eraserMode: 'local' }
      const isPen = event.parentId === 'pen'
      const isEraser = event.parentId === 'eraser'
      const isSelect = event.parentId === 'select'
      const isCapture = event.parentId === 'capture'
      const wantClear = isEraser && event.itemId === 'clear'
      // 截屏子模式：收起环 → 进入就地截屏层（选择区域拖框 / 截取全屏）
      if (isCapture) {
        return {
          ...state,
          ballOpen: false,
          toolPanelOpen: false,
          activeTool: 'capture',
          captureMode: event.itemId,
          activeSubtool: { parent: 'capture', id: event.itemId },
          toast: event.itemId === 'screen' ? '已截取全屏' : '请拖动选择截图区域',
        }
      }
      // 选择子模式：收起环 → 进入就地选区层让用户框选
      if (isSelect) {
        return {
          ...state,
          ballOpen: false,
          toolPanelOpen: false,
          activeTool: 'select',
          selectionActive: true,
          selectMode: event.itemId,
          activeSubtool: { parent: 'select', id: event.itemId },
          toast: `选择模式：${event.label ?? event.itemId}，请在画面上框选`,
        }
      }
      return {
        ...state,
        ballOpen: true,
        toolPanelOpen: true,
        activeSubtool: { parent: event.parentId, id: event.itemId },
        inkStyle: isPen
          ? { ...baseInk, penType: event.itemId }
          : (isEraser && !wantClear)
            ? { ...baseInk, eraserMode: event.itemId }
            : baseInk,
        inkClearSignal: wantClear ? (state.inkClearSignal ?? 0) + 1 : (state.inkClearSignal ?? 0),
        subjectToolWindow: event.parentId === 'subject'
          ? { open: true, subjectId: event.itemId }
          : state.subjectToolWindow,
        toast: wantClear
          ? '已清空当前页笔迹'
          : event.label ? `已选择「${event.label}」` : '已选择子工具',
      }
    }
    case 'CLOSE_SUBJECT_TOOL':
      return { ...state, subjectToolWindow: { open: false, subjectId: null } }
    case 'SELECTION_MENU_ACTION':
      return { ...state, toast: `选区操作：${event.label}（演示占位）` }
    case 'CLEAR_SELECTION':
      // 退出选择态：清空选区并回到「无选中工具」(正常光标)，不残留为持续可框选
      return {
        ...state,
        selectMode: null,
        selectionActive: false,
        activeTool: null,
        inkEngaged: false,
        floatingToolState: getFloatingToolState('pen'),
      }
    case 'CLEAR_CAPTURE':
      // 退出截屏态：回到「无选中工具」
      return { ...state, captureMode: null, activeTool: null }
    case 'RESET_TOOL_STATE':
      // 进入场景时复位为「无选中工具」：休息态页面可交互、环展开无蓝、无残留
      return {
        ...state,
        activeTool: null,
        inkEngaged: false,
        selectMode: null,
        captureMode: null,
        selectionActive: false,
        activeSubtool: null,
        ballOpen: false,
        toolPanelOpen: false,
        subjectToolWindow: { open: false, subjectId: null },
        floatingToolState: getFloatingToolState('pen'),
      }
    case 'SELECT_TOOL':
      const nextCaptureTask = event.tool === 'capture'
        ? {
            taskId: `capture-local-${state.pages[state.pageIndex].id}-${Date.now()}`,
            sourceType: 'courseware',
            pageId: state.pages[state.pageIndex].id,
            title: state.pages[state.pageIndex].title,
            capturedAt: '09:54',
        }
        : null
      const nextFloatingBall = state.floatingBall.edge !== 'none'
        ? snapBallToEdge({ ...state.floatingBall, dragPhase: 'idle' }, event.bounds ?? { width: 1180, height: 664 })
        : { ...state.floatingBall, dragPhase: 'idle' }
      // 笔/板擦/撤销 = 就地工具：选中后收起环，立即在「当前界面」生效（写字/擦除），不跳静态屏。
      // 更多/学科/选择/截屏 = 保留环并展开二/三环子项（同样在当前界面就地展开）。
      const ringStaysOpen = !['pen', 'eraser', 'undo'].includes(event.tool)
      return {
        ...state,
        activeTool: event.tool,
        floatingToolState: getFloatingToolState(event.tool),
        ballOpen: ringStaysOpen,
        toolPanelOpen: ringStaysOpen,
        // 仅显式选「笔/板擦」才进入就地绘制态；其它工具一律不绘制
        inkEngaged: event.tool === 'pen' || event.tool === 'eraser',
        // 选一环工具时重置子工具选择/截屏模式，保证二环展开时无预选蓝、不误触截屏层
        activeSubtool: null,
        captureMode: null,
        floatingBall: nextFloatingBall,
        transientLayer: {
          ...state.transientLayer,
          overlayStack: [
            makeTransient(
              event.tool === 'capture' ? 'screenshotTarget' : event.tool === 'select' ? 'selectionMenu' : 'floatingRing',
              { source: 'floatingBall', action: 'click', sourceId: event.tool },
              'open',
              { tool: event.tool },
            ),
            ...state.transientLayer.overlayStack,
          ].slice(0, 4),
        },
        selectionActive: event.tool === 'select',
        captureStatus: event.tool === 'capture' ? 'ready' : 'idle',
        captureTask: nextCaptureTask,
        toast: event.tool === 'undo' ? '已撤销上一笔操作，可恢复' : `已切换到「${event.label}」`,
      }
    case 'REQUEST_ACTION':
      if (event.action === 'PUSH_PRACTICE' && !isPracticePage(state)) {
        return withFeedback({
          ...state,
          confirmation: null,
          voiceListening: false,
          voiceMode: event.source?.startsWith?.('voice:') ? 'idle' : state.voiceMode,
          voiceTranscript: event.phrase ?? state.voiceTranscript,
        }, 'fail', '当前页不是随堂练互动页，已阻止推题操作')
      }
      if (event.action === 'SEND_CAPTURE' && !state.captureTask) {
        return withFeedback({
          ...state,
          confirmation: null,
        }, 'fail', '还没有截图任务：请先点悬浮球「截屏」生成截图卡', true)
      }
      const confirmation = makeConfirmation(event.action, event.source, event.payload)
      return {
        ...state,
        confirmation,
        transientLayer: confirmation
          ? {
              ...state.transientLayer,
              overlayStack: [
                makeTransient(confirmation.level === 'strong' ? 'strongConfirm' : 'lightConfirm', { source: event.source ?? 'manual', action: 'confirm', sourceId: event.action }, 'open', { action: event.action }),
                ...state.transientLayer.overlayStack,
              ].slice(0, 4),
            }
          : state.transientLayer,
        voiceListening: false,
        voiceMode: event.source?.startsWith?.('voice:') ? 'pendingConfirm' : state.voiceMode,
        voiceTranscript: event.phrase ?? state.voiceTranscript,
      }
    case 'RUN_DIRECT_ACTION':
      return applyAction({
        ...state,
        voiceListening: false,
        voiceMode: 'executing',
        voiceTranscript: event.phrase ?? state.voiceTranscript,
      }, event.action, event.payload)
    case 'SEND_CAPTURE_RESULT':
    case 'PUSH_PRACTICE_RESULT':
      return applyAction(state, event.type, event)
    case 'CONFIRM_ACTION':
      if (!state.confirmation) return state
      return {
        ...applyAction(state, state.confirmation.action, state.confirmation.payload),
        confirmation: null,
        voiceMode: 'executing',
      }
    case 'CANCEL_CONFIRM':
      return withFeedback({
        ...state,
        confirmation: null,
      }, 'cancel', '已取消操作，没有影响全班状态')
    case 'TEXTBOOK_NEXT_PAGE':
      return applyAction({
        ...state,
        textbookState: {
          ...state.textbookState,
          pageNumber: Math.min((state.textbookState?.pageNumber ?? 45) + 2, 180),
          lastSyncState: 'synced',
          lastSyncedAt: new Date().toISOString(),
        },
      }, 'NEXT_PAGE')
    case 'TEXTBOOK_PREV_PAGE':
      return applyAction({
        ...state,
        textbookState: {
          ...state.textbookState,
          pageNumber: Math.max((state.textbookState?.pageNumber ?? 45) - 2, 1),
          lastSyncState: 'synced',
          lastSyncedAt: new Date().toISOString(),
        },
      }, 'PREV_PAGE')
    case 'TEXTBOOK_SYNC_PAGE':
      return applyAction({
        ...state,
        textbookState: {
          ...state.textbookState,
          lastSyncState: 'synced',
          lastSyncedAt: new Date().toISOString(),
        },
      }, 'SYNC_PAGE')
    case 'TEXTBOOK_CHANGE_SUBJECT':
      return withFeedback({
        ...state,
        textbookState: {
          ...state.textbookState,
          activeSubject: event.subject ?? state.textbookState?.activeSubject ?? '数学',
          pageNumber: event.subject === '语文' ? 28 : event.subject === '英语' ? 30 : state.textbookState?.pageNumber ?? 45,
        },
        apiStatus: 'textbook switched',
        apiLog: [`POST /api/whiteboard/textbooks/select → ${event.subject ?? '数学'} · source=mock`, ...state.apiLog].slice(0, 4),
      }, 'success', `已切换电子课本：${event.subject ?? '数学'}，底层课本仍只读`)
    case 'TEXTBOOK_SET_FOLLOW_MODE':
      return withFeedback({
        ...state,
        textbookState: {
          ...state.textbookState,
          followMode: event.followMode ?? 'force',
        },
        apiStatus: 'textbook follow mode updated',
        apiLog: [`POST /api/whiteboard/textbooks/follow-mode → ${event.followMode ?? 'force'} · source=mock`, ...state.apiLog].slice(0, 4),
      }, 'success', event.followMode === 'free' ? '学生端已允许自由浏览电子课本' : '学生端已强制跟随老师页码')
    case 'TEXTBOOK_TOGGLE_ANNOTATION_SYNC': {
      const annotationSync = !state.textbookState?.annotationSync
      return withFeedback({
        ...state,
        textbookState: {
          ...state.textbookState,
          annotationSync,
        },
        apiStatus: 'textbook annotation sync updated',
        apiLog: [`POST /api/whiteboard/textbooks/annotation-sync → ${String(annotationSync)} · source=mock`, ...state.apiLog].slice(0, 4),
      }, 'success', annotationSync ? '批注同步已开启：只同步上层批注' : '批注同步已暂停：课本底层仍只读')
    }
    case 'TEXTBOOK_OPEN_SCHEDULE':
      return withFeedback({
        ...state,
        stripState: {
          ...state.stripState,
          activePanel: 'home',
          lifecycle: 'open',
        },
      }, 'info', '已从电子课本查看当前课表入口')
    case 'NEXT_PAGE':
    case 'PREV_PAGE':
      return applyAction(state, event.type)
    case 'ADD_PAGE': {
      const nextPage = {
        id: `p-${String(state.pages.length + 1).padStart(3, '0')}`,
        title: '新增白板页',
        subtitle: '白板对象层 · 新建',
        body: ['可以继续书写、插入学生作品或保存本页'],
        note: '新增页不会回写课件源文件',
        annotations: ['空白对象层'],
      }
      const nextBoardState = {
        ...state.boardState,
        sourceLayers: {
          ...state.boardState.sourceLayers,
          ...createSourceLayers([nextPage]),
        },
        objectLayers: {
          ...state.boardState.objectLayers,
          ...createObjectLayers([nextPage]),
        },
        saveState: 'dirty',
      }
      return withFeedback(withPageIndex({
        ...state,
        pages: [...state.pages, nextPage],
        boardState: nextBoardState,
      }, state.pages.length), 'success', '已新增白板页')
    }
    case 'COPY_PAGE': {
      const current = state.pages[state.pageIndex]
      const copy = {
        ...current,
        id: `${current.id}-copy-${state.pages.length}`,
        title: `${current.title} · 副本`,
        subtitle: '白板对象层 · 复制页',
      }
      const pages = [...state.pages]
      pages.splice(state.pageIndex + 1, 0, copy)
      return withFeedback(withPageIndex({
        ...state,
        pages,
        boardState: {
          ...state.boardState,
          sourceLayers: {
            ...state.boardState.sourceLayers,
            [copy.id]: {
              ...(state.boardState.sourceLayers[current.id] ?? {}),
              id: `source-${copy.id}`,
              pageId: copy.id,
              readonly: true,
            },
          },
          objectLayers: {
            ...state.boardState.objectLayers,
            [copy.id]: {
              ...(state.boardState.objectLayers[current.id] ?? { annotations: [], objects: [], history: [] }),
              pageId: copy.id,
              saveState: 'dirty',
            },
          },
          saveState: 'dirty',
        },
      }, state.pageIndex + 1), 'success', '已复制当前页')
    }
    case 'RESTORE_PAGE':
      if (!state.clearedPage) return { ...state, toast: '没有可恢复的清屏记录' }
      const restoreIndex = state.pages.findIndex((page) => page.id === state.clearedPage.pageId)
      if (restoreIndex < 0) return { ...state, clearedPage: null, toast: '原清屏页不存在，已取消恢复' }
      return withFeedback(withPageIndex({
        ...state,
        boardState: {
          ...state.boardState,
          objectLayers: {
            ...state.boardState.objectLayers,
            [state.clearedPage.pageId]: state.clearedPage.snapshot,
          },
          saveState: 'dirty',
        },
        clearedPage: null,
      }, restoreIndex), 'success', '已恢复原页面的清屏前批注层')
    case 'START_EXPLAIN':
      return withFeedback({
        ...withPageIndex(state, Math.min(2, state.pages.length - 1)),
        practiceStage: 'explain',
        answerVisibility: 'lecturePublic',
        practiceSession: state.practiceSession ? { ...state.practiceSession, phase: 'explaining', answerVisibility: 'lecturePublic' } : state.practiceSession,
        apiStatus: 'practice explaining',
        apiLog: ['POST /api/whiteboard/practice/practice-live-001/phase → explaining；后台继续批阅 · source=mock', ...state.apiLog].slice(0, 4),
      }, 'success', '进入批阅后讲解页，后台继续批阅未完成学生')
    case 'RETURN_NEXT_PAGE':
      return {
        ...applyAction(state, 'NEXT_PAGE'),
        practiceStage: 'idle',
        apiStatus: 'practice finished',
        apiLog: ['POST /api/whiteboard/practice/practice-live-001/finish-explaining → nextCoursewarePage', ...state.apiLog].slice(0, 4),
        toast: '讲解已结束，已回到下一页课件',
      }
    case 'RETURN_NEXT_PAGE_RESULT': {
      const nextPage = event.result?.nextCoursewarePage
      const nextIndex = nextPage ? state.pages.findIndex((page) => page.id === nextPage.id) : -1
      return withFeedback(withPageIndex({
        ...state,
        practiceStage: 'idle',
        practiceSession: null,
        answerVisibility: 'hidden',
        apiStatus: 'practice finished',
        apiLog: [`POST /api/whiteboard/practice/${event.sessionId ?? 'practice-live-001'}/finish-explaining → ${nextPage?.id ?? 'nextCoursewarePage'}；wrong-question sync · source=mock`, ...state.apiLog].slice(0, 4),
      }, nextIndex >= 0 ? nextIndex : Math.min(state.pageIndex + 1, state.pages.length - 1)), 'success', '讲解已结束，错题已回流并回到课件页')
    }
    case 'TOGGLE_VOICE':
      return {
        ...state,
        voiceOpen: !state.voiceOpen,
        voiceListening: !state.voiceOpen,
        voiceMode: !state.voiceOpen ? 'listening' : 'idle',
        transientLayer: {
          ...state.transientLayer,
          overlayStack: [
            makeTransient('voicePanel', { source: 'floatingBall', action: 'longPress', sourceId: 'voice' }, !state.voiceOpen ? 'opening' : 'closing'),
            ...state.transientLayer.overlayStack,
          ].slice(0, 4),
        },
        voiceTranscript: !state.voiceOpen ? '正在听：请说出固定动作命令' : '长按控制笔说话，松手执行',
      }
    case 'VOICE_COMMAND': {
      const command = event.parsedCommand ?? voiceActions.find((item) => item.id === event.commandId)
      if (!command) return state
      const commandPayload = command.command?.payload ?? command.payload ?? {}
      if (command.risk === 'unsupported') {
        return withFeedback({
          ...state,
          voiceListening: false,
          voiceMode: 'idle',
          voiceTranscript: `识别：“${command.phrase}” · 不支持的固定动作`,
          apiStatus: 'voice unsupported',
          apiLog: [`POST /api/voice/parse-command → ${event.parsedLabel ?? 'unsupported'}，不执行任何动作 · source=mock`, ...state.apiLog].slice(0, 4),
        }, 'fail', '该语音命令不在固定动作表内，未执行任何操作')
      }
      if (command.risk === 'normal') {
        return reducer(state, {
          type: 'RUN_DIRECT_ACTION',
          action: command.action,
          payload: commandPayload,
          phrase: `识别：“${command.phrase}” · 普通命令直接执行`,
        })
      }
      return reducer(state, {
        type: 'REQUEST_ACTION',
        action: command.action,
        payload: commandPayload,
        source: `voice:${command.risk}`,
        phrase: `识别：“${command.phrase}” · ${command.risk === 'light' ? '影响全班，需轻确认' : '高风险，需强确认'}`,
      })
    }
    case 'DROP_CAPTURE': {
      if (!state.captureTask) return { ...state, toast: '没有可投放的截图任务' }
      if (event.result === 'send') {
        return applyAction(state, 'SEND_CAPTURE')
      }
      if (event.result === 'save') {
        return withFeedback({
          ...state,
          captureStatus: 'saved',
          savedCaptures: [...state.savedCaptures, { ...state.captureTask, result: 'saved' }],
          boardState: updateObjectLayer(state.boardState, state.pages[state.pageIndex].id, (layer) => ({
            ...layer,
            objects: [
              ...layer.objects,
              {
                id: `capture-${Date.now()}`,
                type: 'screenshot',
                title: state.captureTask.title,
                sourcePageId: state.captureTask.pageId,
              },
            ],
            saveState: 'dirty',
          })),
        }, 'success', `截图已保存：${state.captureTask.title}`)
      }
      return withFeedback({
        ...state,
        captureStatus: 'idle',
        captureTask: null,
      }, 'cancel', '截图已删除，没有发送给学生')
    }
    case 'CAPTURE_DRAG_START':
      if (!state.captureTask) return state
      return {
        ...state,
        captureStatus: 'dragging',
        transientLayer: {
          ...state.transientLayer,
          dragState: {
            targetType: 'screenshotCard',
            phase: 'dragging',
            hoverTarget: 'none',
            dropResult: 'none',
          },
        },
      }
    case 'CAPTURE_DRAG_MOVE':
      if (!state.captureTask) return state
      return {
        ...state,
        transientLayer: {
          ...state.transientLayer,
          dragState: {
            targetType: 'screenshotCard',
            phase: event.targetId && event.targetId !== 'none' ? 'targetHover' : 'dragging',
            hoverTarget: event.targetId ?? 'none',
            dropResult: 'none',
          },
        },
      }
    case 'CAPTURE_DRAG_END':
      if (!state.captureTask) return state
      if (['save', 'send', 'delete'].includes(event.targetId)) {
        return reducer({
          ...state,
          transientLayer: {
            ...state.transientLayer,
            dragState: {
              targetType: 'screenshotCard',
              phase: 'committed',
              hoverTarget: event.targetId,
              dropResult: event.targetId === 'send' ? 'sent' : event.targetId === 'save' ? 'saved' : 'deleted',
            },
          },
        }, { type: 'DROP_CAPTURE', result: event.targetId })
      }
      return withFeedback({
        ...state,
        captureStatus: 'ready',
        transientLayer: {
          ...state.transientLayer,
          dragState: {
            targetType: 'screenshotCard',
            phase: 'rebounding',
            hoverTarget: 'none',
            dropResult: 'rebounded',
          },
        },
      }, 'cancel', '截图未命中目标区，已回弹到画布中', true)
    case 'RETRY_CAPTURE':
      return withFeedback({
        ...state,
        captureStatus: 'sent',
        apiLog: ['POST /api/whiteboard/screenshots/retry → failed receipts · source=mock', ...state.apiLog].slice(0, 4),
      }, 'success', '已重试失败回执：3 名学生重新发送中', true)
    case 'JUMP_PAGE': {
      const nextIndex = Math.max(0, Math.min(event.pageIndex, state.pages.length - 1))
      if (!canEnterPage(state, nextIndex)) return blockExplainPage(state)
      return withFeedback({
        ...withPageIndex(state, nextIndex),
        apiStatus: 'thumbnail page synced',
        apiLog: [`POST /api/whiteboard/courseware/cw-math-inequality/page → thumbnail ${state.pages[nextIndex].id} · source=mock`, ...state.apiLog].slice(0, 4),
      }, 'success', `已通过缩略图跳到第 ${nextIndex + 1} 页`)
    }
    case 'JUMP_PAGE_RESULT': {
      const nextIndex = Math.max(0, Math.min(event.pageIndex, state.pages.length - 1))
      if (!canEnterPage(state, nextIndex)) return blockExplainPage(state)
      const receipt = event.result?.receipt
      const receiptText = receipt ? `，同步成功${receipt.successCount}/失败${receipt.failedCount}` : ''
      return withFeedback({
        ...withPageIndex(state, nextIndex),
        apiStatus: 'thumbnail page synced',
        apiLog: [`POST /api/whiteboard/courseware/cw-math-inequality/page → ${state.pages[nextIndex].id}${receiptText} · source=${event.result?.meta?.source ?? 'mock'}`, ...state.apiLog].slice(0, 4),
      }, 'success', `已通过缩略图跳到第 ${nextIndex + 1} 页${receiptText}`)
    }
    case 'SET_TARGET': {
      const target = pushTargets.find((item) => item.id === event.targetId) ?? pushTargets[0]
      return withFeedback({
        ...state,
        selectedTarget: target,
      }, 'success', `推送范围已切换为${target.label}：${target.description}`)
    }
    case 'TOGGLE_TARGET_STUDENT': {
      const exists = state.selectedStudentIds.includes(event.studentId)
      const selectedStudentIds = exists
        ? state.selectedStudentIds.filter((studentId) => studentId !== event.studentId)
        : [...state.selectedStudentIds, event.studentId]
      return withFeedback({
        ...state,
        selectedStudentIds: selectedStudentIds.length ? selectedStudentIds : [event.studentId],
      }, 'success', `指定学生已更新：${selectedStudentIds.length || 1} 人`)
    }
    case 'PRACTICE_PROGRESS_RESULT': {
      const progress = event.progress
      if (!progress) return state
      const progressStudents = progress.students ? mergeStudentConnectionState(state.students, progress.students) : state.students
      return {
        ...state,
        students: progressStudents,
        studentConnectionState: {
          students: progressStudents,
          summary: summarizeStudentConnections(progressStudents),
          lastUpdatedAt: new Date().toISOString(),
        },
        classroomSession: {
          ...state.classroomSession,
          studentSummary: summarizeStudentConnections(progressStudents),
        },
        practiceSession: state.practiceSession
          ? { ...state.practiceSession, answerVisibility: progress.answerVisibility ?? state.practiceSession.answerVisibility }
          : state.practiceSession,
        answerVisibility: progress.answerVisibility ?? state.answerVisibility,
        practiceProgress: {
          submitted: Math.min(progress.submitted, state.practiceSession?.targetCount ?? progress.total),
          graded: Math.min(progress.graded, state.practiceSession?.targetCount ?? progress.total),
          pending: progress.pending ?? Math.max((state.practiceSession?.targetCount ?? progress.total) - progress.submitted, 0),
          autoGraded: progress.autoGraded ?? progress.graded,
          exception: progress.exception ?? state.practiceProgress.exception,
          correctRate: progress.correctRate,
          topStudents: progress.topStudents ?? state.practiceProgress.topStudents ?? [],
          leaderboard: progress.leaderboard ?? state.practiceProgress.leaderboard ?? [],
        },
        apiStatus: state.practiceStage === 'explain' ? 'background grading polling' : 'practice progress polling',
        apiLog: [`GET /api/whiteboard/practice/${progress.sessionId}/progress → 已交${progress.submitted}/已批${progress.graded}/正确率${progress.correctRate}% · source=${progress.meta?.source ?? 'mock'}`, ...state.apiLog].slice(0, 4),
        toast: state.practiceStage === 'explain'
          ? '后台继续批阅中，讲解页同步刷新学情'
          : '已刷新随堂练回收与预批阅进度',
      }
    }
    case 'REVIEW_STUDENT': {
      const appliedReview = event.result?.review ?? event.review
      const nextStudents = state.students.map((student) => (
        student.id === event.studentId
          ? {
              ...student,
              review: appliedReview,
              status: appliedReview === 'pending' ? 'submitted' : 'graded',
              correct: appliedReview === 'correct',
            }
          : student
      ))
      const graded = nextStudents.filter((student) => student.status === 'graded').length
      const correct = nextStudents.filter((student) => student.review === 'correct').length
      return withFeedback({
        ...state,
        students: nextStudents,
        studentConnectionState: {
          students: nextStudents,
          summary: summarizeStudentConnections(nextStudents),
          lastUpdatedAt: new Date().toISOString(),
        },
        practiceProgress: {
          ...state.practiceProgress,
          graded,
          correctRate: graded === 0 ? 0 : Math.round((correct / graded) * 100),
          leaderboard: nextStudents
            .filter((student) => student.review === 'correct' && student.status === 'graded')
            .slice(0, 10)
            .map((student, index) => ({ rank: index + 1, studentId: student.id, name: student.name, status: 'listed' })),
        },
        apiStatus: 'student reviewed',
        apiLog: [`POST /api/whiteboard/practice/practice-live-001/review → ${event.studentId}:${appliedReview} · source=${event.result?.meta?.source ?? 'mock'}`, ...state.apiLog].slice(0, 4),
      }, 'success', `已快速批阅 ${event.studentId}：${appliedReview}`)
    }
    case 'API_BUSY':
      return {
        ...state,
        apiStatus: event.message,
        transientLayer: {
          ...state.transientLayer,
          feedbackBanner: nextFeedback('loading', event.message),
        },
        toast: `${event.message} · source=mock`,
      }
    default:
      return state
  }
}

export function useWhiteboardRuntime() {
  const [state, dispatch] = useReducer(reducer, initialState)

  useEffect(() => {
    if (!state.practiceSession) return
    whiteboardApi.restorePracticeSession(state.practiceSession)
  }, [state.practiceSession?.sessionId, state.practiceSession?.targetCount, state.practiceSession?.phase, state.answerVisibility])

  useEffect(() => {
    if (!state.practiceSession || !['waiting', 'explain'].includes(state.practiceStage)) return undefined
    const refreshProgress = () => {
      const progress = whiteboardApi.getPracticeProgress(state.practiceSession.sessionId)
      dispatch({ type: 'PRACTICE_PROGRESS_RESULT', progress })
    }
    refreshProgress()
    const timer = window.setInterval(refreshProgress, 2600)
    return () => window.clearInterval(timer)
  }, [state.practiceSession?.sessionId, state.practiceStage])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const { x, y, edge, collapsed, size } = state.floatingBall
    window.localStorage.setItem(floatingBallStorageKey, JSON.stringify({ x, y, edge, collapsed, size }))
    whiteboardApi.saveUiState({ floatingBall: { x, y, edge, collapsed, size } })
  }, [state.floatingBall.x, state.floatingBall.y, state.floatingBall.edge, state.floatingBall.collapsed, state.floatingBall.size])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const snapshot = serializeRuntimeState(state)
    window.localStorage.setItem(runtimeStorageKey, JSON.stringify(snapshot))
    whiteboardApi.saveUiState({
      runtimeSnapshot: {
        pageId: snapshot.pageId,
        practiceStage: snapshot.practiceStage,
        answerVisibility: snapshot.answerVisibility,
        objectLayerPages: Object.keys(snapshot.boardObjectLayers ?? {}).length,
        savedAt: snapshot.savedAt,
      },
    })
  }, [state])

  const actions = useMemo(() => ({
    dispatch,
    openStripPanel(panelId) {
      dispatch({ type: 'OPEN_STRIP_PANEL', panelId })
    },
    closeStripPanel(panelId) {
      dispatch({ type: 'CLOSE_STRIP_PANEL', panelId })
    },
    toggleStripCollapse(collapsed) {
      dispatch({ type: 'TOGGLE_STRIP_COLLAPSE', collapsed })
    },
    startStripDrag(payload = {}) {
      dispatch({ type: 'STRIP_DRAG_START', ...payload })
    },
    moveStrip(payload) {
      dispatch({ type: 'STRIP_DRAG_MOVE', ...payload })
    },
    endStripDrag(payload) {
      dispatch({ type: 'STRIP_DRAG_END', ...payload })
    },
    requestAction(action, source = 'manual', payload = {}) {
      dispatch({ type: 'REQUEST_ACTION', action, source, payload })
    },
    cancelConfirm() {
      dispatch({ type: 'CANCEL_CONFIRM' })
    },
    confirmAction() {
      const action = state.confirmation?.action
      if (!action) return
      try {
        if (action === 'PUSH_PRACTICE') {
          dispatch({ type: 'API_BUSY', message: '正在调用 practice/push API' })
          const targetType = state.confirmation?.payload?.targetType ?? state.selectedTarget.id
          resolveApi(whiteboardApi.pushPractice({
            targetType,
            targetStudentIds: targetType === 'selected' ? state.selectedStudentIds : undefined,
            questions: state.practiceSession?.questions ?? mockPractice.questions,
          }))
            .then((session) => {
              const sessionId = session.sessionId ?? session.data?.sessionId
              return resolveApi(whiteboardApi.getPracticeProgress(sessionId)).then((progress) => ({ session, progress }))
            })
            .then(({ session, progress }) => {
              dispatch({ type: 'PUSH_PRACTICE_RESULT', session, progress })
            })
            .catch(() => dispatch({ type: 'API_BUSY', message: '推送随堂练失败' }))
          return
        }
        if (action === 'SEND_CAPTURE') {
          if (!state.captureTask) {
            dispatch({ type: 'API_BUSY', message: '没有截图任务，已阻止发送' })
            return
          }
          dispatch({ type: 'API_BUSY', message: '正在调用 interaction/send_capture mock API' })
          const result = whiteboardApi.sendCapture({
            taskId: state.captureTask.taskId,
            pageId: state.captureTask.pageId,
            title: state.captureTask.title,
            capturedAt: state.captureTask.capturedAt,
            source: state.captureTask,
          })
          dispatch({ type: 'SEND_CAPTURE_RESULT', receipt: result.receipt, task: result.source })
          return
        }
      } catch {
        dispatch({ type: 'API_BUSY', message: 'mock API 调用失败，未执行动作' })
        return
      }
      dispatch({ type: 'CONFIRM_ACTION' })
    },
    jumpPage(pageIndex) {
      if (!canEnterPage(state, pageIndex)) {
        dispatch({ type: 'JUMP_PAGE', pageIndex })
        return
      }
      dispatch({ type: 'API_BUSY', message: '正在同步课件页码 API' })
      resolveApi(whiteboardApi.setCoursewarePage(activeCoursewareId(state), pageIndex + 1))
        .then((result) => dispatch({ type: 'JUMP_PAGE_RESULT', pageIndex, result }))
        .catch(() => dispatch({ type: 'JUMP_PAGE', pageIndex }))
    },
    goPage(pageIndex) {
      const nextIndex = Math.max(0, Math.min(pageIndex, state.pages.length - 1))
      if (!canEnterPage(state, nextIndex)) {
        dispatch({ type: 'JUMP_PAGE', pageIndex: nextIndex })
        return
      }
      dispatch({ type: 'API_BUSY', message: '正在同步课件页码 API' })
      resolveApi(whiteboardApi.setCoursewarePage(activeCoursewareId(state), nextIndex + 1))
        .then((result) => dispatch({ type: 'JUMP_PAGE_RESULT', pageIndex: nextIndex, result }))
        .catch(() => dispatch({ type: 'JUMP_PAGE', pageIndex: nextIndex }))
    },
    updateLoginField(field, value) {
      dispatch({ type: 'UPDATE_LOGIN_FORM', field, value })
    },
    loginTeacher(teacherId = 'teacher-xu') {
      const account = state.homeState.loginForm?.account ?? runtimeTeacherAccounts.find((teacher) => teacher.id === teacherId)?.account
      const password = state.homeState.loginForm?.password ?? ''
      if (!account || !password) {
        dispatch({ type: 'LOGIN_FORM_ERROR' })
        return
      }
      dispatch({ type: 'API_BUSY', message: '正在用账号密码登录教师账号' })
      resolveApi(whiteboardApi.loginTeacher({ teacherId, account, password }))
        .then((result) => Promise.all([
          resolveApi(whiteboardApi.getStudentConnections(result.classInfo?.id, 'current')),
          resolveApi(whiteboardApi.listCloudResources({
            teacherId: result.teacher?.id ?? teacherId,
            tab: state.cloudSpaceState.activeTab,
            query: state.cloudSpaceState.query,
          })),
        ]).then(([connections, cloudResources]) => {
          dispatch({ type: 'TEACHER_LOGIN_RESULT', result, connections, cloudResources })
        }))
        .catch(() => dispatch({ type: 'LOGIN_FORM_ERROR' }))
    },
    switchTeacher(teacherId) {
      dispatch({ type: 'API_BUSY', message: '正在切换教师账号 mock API' })
      const result = whiteboardApi.switchTeacher(teacherId)
      const connections = whiteboardApi.getStudentConnections(result.classInfo.id, 'current')
      const cloudResources = whiteboardApi.listCloudResources({ teacherId: result.teacher.id, tab: state.cloudSpaceState.activeTab, query: state.cloudSpaceState.query })
      dispatch({ type: 'TEACHER_SWITCH_RESULT', result, connections, cloudResources })
    },
    addTeacher(teacherId = 'teacher-li') {
      dispatch({ type: 'API_BUSY', message: '正在添加教师账号 mock API' })
      const result = whiteboardApi.addTeacherAccount({ teacherId })
      const connections = whiteboardApi.getStudentConnections(result.classInfo.id, 'current')
      const cloudResources = whiteboardApi.listCloudResources({ teacherId: result.teacher.id, tab: state.cloudSpaceState.activeTab, query: state.cloudSpaceState.query })
      dispatch({ type: 'ADD_TEACHER_RESULT', result, connections, cloudResources })
    },
    logoutTeacher() {
      dispatch({ type: 'TEACHER_LOGOUT' })
    },
    refreshHome() {
      dispatch({ type: 'API_BUSY', message: '正在刷新主页课表 mock API' })
      const result = whiteboardApi.getTeacherSchedule(state.homeState.activeTeacherId)
      dispatch({ type: 'HOME_REFRESH_RESULT', result })
    },
    simulateConnections(scenario = 'mixed') {
      dispatch({ type: 'API_BUSY', message: '正在刷新学生连接 mock API' })
      const result = whiteboardApi.getStudentConnections(state.homeState.classInfo.id, scenario)
      dispatch({ type: 'STUDENT_CONNECTIONS_RESULT', result })
    },
    remindUnconnected() {
      dispatch({ type: 'API_BUSY', message: '正在提醒未连接学生 mock API' })
      const result = whiteboardApi.remindUnconnected({ students: state.students })
      dispatch({ type: 'REMIND_UNCONNECTED_RESULT', result })
    },
    loadReceipts() {
      dispatch({ type: 'API_BUSY', message: '正在读取课堂消息回执 mock API' })
      const result = whiteboardApi.listMessageReceipts({ teacherId: state.homeState.activeTeacherId })
      dispatch({ type: 'MESSAGE_RECEIPTS_RESULT', result })
    },
    updateCloudQuery(value) {
      dispatch({ type: 'CLOUD_QUERY_CHANGE', value })
    },
    searchCloudResources() {
      dispatch({ type: 'API_BUSY', message: '正在检索教师云空间 mock API' })
      const result = whiteboardApi.listCloudResources({
        teacherId: state.homeState.activeTeacherId,
        tab: state.cloudSpaceState.activeTab,
        query: state.cloudSpaceState.query,
      })
      dispatch({ type: 'CLOUD_RESOURCES_RESULT', result })
    },
    changeCloudTab(tab) {
      dispatch({ type: 'API_BUSY', message: '正在切换云空间分类 mock API' })
      const result = whiteboardApi.listCloudResources({
        teacherId: state.homeState.activeTeacherId,
        tab,
        query: state.cloudSpaceState.query,
      })
      dispatch({ type: 'CLOUD_RESOURCES_RESULT', result, tab })
    },
    resetCloudSearch() {
      dispatch({ type: 'API_BUSY', message: '正在重置云空间检索 mock API' })
      const result = whiteboardApi.listCloudResources({
        teacherId: state.homeState.activeTeacherId,
        tab: 'courseware',
        query: '',
      })
      dispatch({ type: 'CLOUD_RESOURCES_RESULT', result, tab: 'courseware', query: '' })
    },
    openCloudResource(resourceId, mode = 'open') {
      dispatch({ type: 'API_BUSY', message: '正在打开云空间资源' })
      resolveApi(whiteboardApi.openCloudResource({
        teacherId: state.homeState.activeTeacherId,
        resourceId,
        mode,
      }))
        .then((result) => dispatch({ type: 'CLOUD_OPEN_RESULT', result, mode }))
        .catch(() => dispatch({ type: 'API_BUSY', message: '打开云空间资源失败' }))
    },
    presentCloudResource(resourceId) {
      dispatch({ type: 'API_BUSY', message: '正在放映云空间课件' })
      resolveApi(whiteboardApi.openCloudResource({
        teacherId: state.homeState.activeTeacherId,
        resourceId,
        mode: 'present',
      }))
        .then((result) => dispatch({ type: 'CLOUD_OPEN_RESULT', result, mode: 'present' }))
        .catch(() => dispatch({ type: 'API_BUSY', message: '放映课件失败' }))
    },
    rejectCloudEdit(resourceId) {
      dispatch({ type: 'API_BUSY', message: '正在校验云空间源文件只读策略 mock API' })
      const result = whiteboardApi.rejectCloudSourceEdit({
        teacherId: state.homeState.activeTeacherId,
        resourceId,
      })
      dispatch({ type: 'CLOUD_EDIT_REJECTED', result })
    },
    saveCloudAnnotationCopy(resourceId) {
      const currentPage = state.pages[state.pageIndex]
      const objectLayer = state.boardState.objectLayers[currentPage.id] ?? { annotations: [], objects: [] }
      const targetResourceId = resourceId ?? state.cloudSpaceState.selectedResourceId
      const openedResource = state.cloudSpaceState.openedResource?.id === targetResourceId
        ? state.cloudSpaceState.openedResource
        : state.cloudSpaceState.resources.find((item) => item.id === targetResourceId)
      dispatch({ type: 'API_BUSY', message: '正在另存批注副本到教师云空间 mock API' })
      const result = whiteboardApi.saveCloudAnnotationCopy({
        teacherId: state.homeState.activeTeacherId,
        resourceId: targetResourceId,
        pageId: currentPage.id,
        annotations: objectLayer.annotations,
        objects: objectLayer.objects,
        resourceContext: openedResource
          ? {
              resourceId: openedResource.id,
              title: openedResource.title,
              type: openedResource.type,
              mode: openedResource.mode ?? 'open',
              sourceChecksum: openedResource.sourceChecksumBefore ?? openedResource.sourceChecksum,
              annotationPolicy: openedResource.annotationPolicy,
            }
          : null,
        classroomContext: {
          sessionId: state.classroomSession.sessionId,
          teacherId: state.homeState.activeTeacherId,
          classId: state.homeState.classInfo.id,
          lessonId: state.homeState.lesson.id,
          material: state.classroomSession.currentMaterial,
        },
      })
      dispatch({ type: 'CLOUD_ANNOTATION_COPY_RESULT', result })
    },
    toggleDevice(device) {
      dispatch({ type: 'TOGGLE_DEVICE_STATUS', device })
    },
    reviewStudent(studentId, review) {
      dispatch({ type: 'API_BUSY', message: '正在提交快速批阅 mock API' })
      const result = whiteboardApi.reviewStudent(state.practiceSession?.sessionId ?? 'practice-live-001', studentId, review)
      dispatch({ type: 'REVIEW_STUDENT', studentId, review, result })
    },
    startExplain() {
      dispatch({ type: 'API_BUSY', message: '正在切换讲解阶段 mock API' })
      const result = whiteboardApi.setPracticePhase(state.practiceSession?.sessionId ?? 'practice-live-001', 'explaining')
      dispatch({ type: 'START_EXPLAIN' })
      if (result.backgroundGradingContinues) {
        dispatch({ type: 'API_BUSY', message: '讲解已提前开始，后台继续批阅未完成学生' })
      }
    },
    returnNextPage() {
      dispatch({ type: 'API_BUSY', message: '正在结束讲解并返回课件 mock API' })
      const sessionId = state.practiceSession?.sessionId ?? 'practice-live-001'
      const result = whiteboardApi.finishExplaining(sessionId)
      dispatch({ type: 'RETURN_NEXT_PAGE_RESULT', result, sessionId })
    },
    voiceCommand(commandId) {
      const command = voiceActions.find((item) => item.id === commandId)
      if (!command) return
      dispatch({ type: 'API_BUSY', message: '正在解析语音命令 mock API' })
      const parsed = whiteboardApi.parseVoiceCommand(command.phrase)
      dispatch({ type: 'VOICE_COMMAND', commandId: parsed.id ?? commandId, parsedCommand: parsed, parsedLabel: parsed.label })
    },
  }), [state])

  return useMemo(() => ({
    state,
    dispatch,
    api: whiteboardApi,
    actions,
    currentPage: state.pages[state.pageIndex],
    pageLabel: `${state.pageIndex + 1} / ${state.pages.length}`,
  }), [actions, state])
}
