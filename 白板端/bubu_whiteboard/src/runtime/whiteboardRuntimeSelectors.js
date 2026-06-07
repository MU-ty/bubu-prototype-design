import { classControlData, cloudSpaceData, homeData, teacherAccountData, textbookData } from '../data/whiteboardModel.js'
import { createVisualComponentProps, motionPreset, staticFixtureContracts } from '../contracts/whiteboardVisualContracts.js'

function countStudents(students = []) {
  const total = students.length
  const online = students.filter((student) => student.connectionStatus === 'online').length
  const weak = students.filter((student) => student.connectionStatus === 'abnormal').length
  const offline = students.filter((student) => student.connectionStatus === 'offline').length
  const abnormalStudents = students.filter((student) => ['abnormal', 'offline'].includes(student.connectionStatus))
  return {
    total,
    online,
    weak,
    offline,
    abnormal: weak + offline,
    selected: `${online} / ${total}`,
    abnormalDetail: [
      weak ? `网络异常：${weak}人` : null,
      offline ? `离线未连接：${offline}人` : null,
    ].filter(Boolean),
    abnormalStudents,
    students,
  }
}

function deviceLabel(value, fallback) {
  if (value === 'online' || value === 'ready' || value === 'standby') return fallback
  if (value === 'degraded') return '网络波动'
  if (value === 'muted') return '已静音'
  if (value === 'error') return '需重连'
  if (value === 'offline') return '异常'
  return fallback
}

function isAnswerVisible(answerVisibility) {
  return answerVisibility === 'visible' || answerVisibility === 'lecturePublic'
}

export function filterPublicPracticePayload(progress = {}, answerVisibility = 'hidden') {
  const publicVisible = isAnswerVisible(answerVisibility)
  const publicPayload = {
    submitted: progress.submitted ?? 0,
    graded: progress.graded ?? 0,
    pending: progress.pending ?? 0,
    autoGraded: progress.autoGraded ?? 0,
    exception: progress.exception ?? 0,
    correctRate: publicVisible ? progress.correctRate ?? 0 : null,
    leaderboard: publicVisible ? progress.leaderboard ?? [] : [],
  }
  return {
    ...publicPayload,
    correctAnswer: undefined,
    referenceAnswer: undefined,
    teacherHint: undefined,
    teacherReviewStats: undefined,
  }
}

export function selectHomeViewProps(runtime) {
  const { state, actions } = runtime
  const teacherName = state.homeState?.teacher?.name ?? homeData.teacher
  const className = state.homeState?.classInfo?.name ?? homeData.precheck[0].main
  const subjectName = state.homeState?.lesson?.subject ?? state.homeState?.teacher?.subject ?? '数学'
  const nextSubjectName = state.homeState?.nextLesson?.subject ?? subjectName
  const connection = countStudents(state.students)
  const device = state.homeState?.device ?? {}
  const data = {
    ...homeData,
    teacher: teacherName,
    courseTitle: subjectName,
    topStatus: [
      { icon: 'Users', label: `${className} ${connection.online}/${connection.total}` },
      { icon: 'Wifi', label: deviceLabel(device.network, '网络良好') },
      { icon: 'Mic', label: deviceLabel(device.microphone, '麦克风正常') },
      { icon: 'MonitorUp', label: deviceLabel(device.cast, '投屏可用') },
    ],
    precheck: [
      { icon: 'UsersRound', title: '当前班级', main: className, sub: `学生人数：${connection.total}人` },
      { icon: 'BookOpen', title: '当前课节', main: subjectName, sub: state.homeState?.lesson?.period ? `第 ${state.homeState.lesson.period} 节` : homeData.precheck[1].sub },
      { icon: 'Clock', title: '下一节课', main: nextSubjectName, sub: state.homeState?.nextLesson?.time ?? homeData.precheck[2].sub },
    ],
    connection,
    statusCards: [
      { id: 'net', icon: 'Wifi', title: '网络', value: deviceLabel(device.network, '良好'), sub: state.apiStatus ?? homeData.statusCards[0].sub, tone: ['offline', 'degraded'].includes(device.network) ? 'red' : 'green', device: 'network' },
      { id: 'mic', icon: 'Mic', title: '麦克风', value: deviceLabel(device.microphone, '正常'), sub: '课堂语音可用', tone: ['offline', 'muted'].includes(device.microphone) ? 'red' : 'green', device: 'microphone' },
      { id: 'cast', icon: 'MonitorUp', title: '投屏状态', value: state.castState?.whiteboardToStudents === 'casting' ? '已投屏' : deviceLabel(device.cast, '备用'), sub: state.castState?.reconnectHint ?? homeData.statusCards[2].sub, tone: device.cast === 'error' ? 'red' : 'blue', device: 'cast' },
    ],
    teacherNotice: {
      title: '教师课前发布',
      text: state.homeState?.preClassNotice?.text ?? homeData.teacherNotice.text,
      time: state.homeState?.preClassNotice?.time ?? homeData.teacherNotice.time,
    },
    actionBar: [
      { id: 'refreshHome', label: '刷新课表', icon: 'RefreshCcw', tone: 'blue' },
      { id: 'refreshConnections', label: '刷新连接', icon: 'RefreshCcw', tone: 'green' },
      { id: 'remindUnconnected', label: '提醒未连接', icon: 'Bell', tone: 'orange' },
      { id: 'loadReceipts', label: '查看回执', icon: 'ReceiptText', tone: 'slate' },
    ],
    receiptList: state.homeState?.receiptList,
    lastReminderReceipt: state.homeState?.lastReminderReceipt,
    homeSync: state.homeState?.lastSyncedAt ? `同步 ${new Date(state.homeState.lastSyncedAt).toLocaleTimeString('zh-CN', { hour12: false })}` : null,
    scheduleSummary: state.homeState?.scheduleToday,
    cloudSummary: state.homeState?.cloudSummary,
  }
  return createVisualComponentProps({
    componentKey: 'HomeView',
    mode: 'B01',
    data,
    uiState: {
      source: 'runtime',
      stripPosition: state.stripState ? { x: state.stripState.x, y: state.stripState.y, edge: state.stripState.edge, collapsed: state.stripState.collapsed } : null,
      activePanel: state.stripState?.activePanel,
      panelLifecycle: state.stripState?.lifecycle,
      handleVisibility: state.stripState?.collapsed ? 'handle-only' : 'visible',
      currentMaterialReadonly: true,
      studentSummary: state.studentConnectionState?.summary,
      deviceStatus: state.homeState?.device,
      preClassNotice: state.homeState?.preClassNotice,
      receiptStatus: state.homeState?.receiptList?.status,
      activeOverlay: state.homeState?.activeOverlay ?? (state.homeState?.lastReminderReceipt ? 'receipt' : 'abnormal'),
      lastAction: state.transientLayer?.feedbackBanner?.kind ?? state.apiStatus,
      apiStatus: state.apiStatus,
    },
    callbacks: {
      onRefresh: actions.refreshHome,
      onRefreshConnections: () => actions.simulateConnections(state.homeState?.connectionScenario === 'mixed' ? 'current' : 'mixed'),
      onRemindUnconnected: actions.remindUnconnected,
      onLoadReceipts: actions.loadReceipts,
      onShowAbnormal: () => actions.dispatch({ type: 'SET_HOME_OVERLAY', overlay: 'abnormal' }),
      onToggleDevice: actions.toggleDevice,
    },
    contract: staticFixtureContracts.B01,
  })
}

export function selectTeacherAccountProps(runtime) {
  const { state, actions } = runtime
  const accounts = state.homeState?.accounts ?? []
  const currentTeacher = state.homeState?.teacher
  const others = accounts
    .filter((account) => account.id !== state.homeState?.activeTeacherId)
    .map((account) => ({
      id: account.id,
      name: account.name,
      subject: account.subject,
    }))
  const data = {
    current: {
      name: currentTeacher?.name ?? teacherAccountData.current.name,
      avatar: currentTeacher?.avatar,
      info: `${currentTeacher?.subject ?? '数学'} · ${state.homeState?.classInfo?.name ?? '五年级（3）班'}`,
      lesson: `当前授课：${state.homeState?.lesson?.title ?? '8.2 一元一次不等式'}`,
    },
    others: others.length ? others : teacherAccountData.others,
    loginForm: state.homeState?.loginForm,
    scheduleToday: state.homeState?.scheduleToday,
    cloudSummary: state.homeState?.cloudSummary,
    autoSwitchPreview: state.homeState?.autoSwitchPreview,
  }
  return createVisualComponentProps({
    componentKey: 'TeacherAccountPopover',
    mode: 'B05',
    data,
    uiState: {
      source: 'runtime',
      loginState: state.homeState?.loginState,
      apiStatus: state.apiStatus,
    },
    callbacks: {
      onLoginFieldChange: actions.updateLoginField,
      onLoginSubmit: actions.loginTeacher,
      onSwitchRequest: () => actions.switchTeacher(others[0]?.id ?? 'teacher-li'),
      onSwitchTeacher: actions.switchTeacher,
      onAddTeacher: actions.addTeacher,
      onLogout: actions.logoutTeacher,
    },
    contract: staticFixtureContracts.B05,
  })
}

export function selectCloudSpaceProps(runtime) {
  const { state, actions } = runtime
  const cloudState = state.cloudSpaceState ?? {}
  const totals = cloudState.totals ?? { courseware: 0, homework: 0, record: 0 }
  const activeTab = cloudState.activeTab ?? 'courseware'
  const resources = cloudState.resources ?? []
  const selectedResource = resources.find((resource) => resource.id === cloudState.selectedResourceId) ?? resources[0]
  const data = {
    ...cloudSpaceData,
    storage: cloudState.storage ?? cloudSpaceData.storage,
    tabs: [
      { id: 'courseware', label: '课件', count: totals.courseware ?? 0 },
      { id: 'homework', label: '作业', count: totals.homework ?? 0 },
      { id: 'record', label: '课堂记录', count: totals.record ?? 0 },
    ],
    filters: [
      { label: '学科', value: state.homeState?.teacher?.subject ?? cloudSpaceData.filters[0].value },
      { label: '班级', value: state.homeState?.classInfo?.name ?? cloudSpaceData.filters[1].value },
      { label: '来源', value: '教师端云空间' },
      { label: '课节', value: state.homeState?.lesson?.title ?? '全部' },
    ],
    courses: resources.map((resource) => ({
      ...resource,
      title: resource.title,
      meta: resource.meta,
      updated: resource.updated,
      tone: resource.tone,
      isHomework: resource.type === 'homework',
      isRecord: resource.type === 'record',
      readonly: true,
      allowedActions: resource.allowedActions ?? [],
    })),
    openedResource: cloudState.openedResource
      ? {
          ...cloudState.openedResource,
          modeLabel: cloudState.openedResource.mode === 'present'
            ? '课件正在放映'
            : cloudState.openedResource.mode === 'review'
              ? '作业只读讲评'
              : cloudState.openedResource.mode === 'display'
                ? '只读展示'
                : '已打开只读源',
        }
      : null,
    readonlyGuard: cloudState.readonlyGuard,
    annotationCopy: cloudState.annotationCopy,
    backendSearch: cloudState.backendSearch,
    footerNote: '源文件只读 · 批注另存到教师云空间副本 · 不回写原课件',
  }
  return createVisualComponentProps({
    componentKey: 'CloudSpacePopover',
    mode: 'B02',
    data,
    uiState: {
      source: 'runtime',
      activeTab,
      query: cloudState.query ?? '',
      selectedResourceId: selectedResource?.id,
      readonlyPolicy: 'source-readonly-copy-on-annotate',
      backendSearchStatus: cloudState.searchStatus ?? 'ready',
      apiStatus: state.apiStatus,
      activeTeacherId: state.homeState?.activeTeacherId,
      currentLessonId: state.homeState?.lesson?.id,
    },
    callbacks: {
      onTabChange: actions.changeCloudTab,
      onQueryChange: actions.updateCloudQuery,
      onSearch: actions.searchCloudResources,
      onReset: actions.resetCloudSearch,
      onOpenResource: actions.openCloudResource,
      onPresentResource: actions.presentCloudResource,
      onRejectEdit: actions.rejectCloudEdit,
      onSaveAnnotationCopy: actions.saveCloudAnnotationCopy,
    },
    contract: staticFixtureContracts.B02,
  })
}

export function selectTextbookProps(runtime) {
  const { state, actions } = runtime
  const textbookState = state.textbookState ?? {}
  const activeSubject = textbookState.activeSubject ?? state.homeState?.lesson?.subject ?? '数学'
  const pageNumber = textbookState.pageNumber ?? 45
  const activeBook = textbookData.books.find((book) => book.subject === activeSubject) ?? textbookData.books.find((book) => book.active) ?? textbookData.books[0]
  const data = {
    ...textbookData,
    classInfo: `${state.homeState?.classInfo?.name ?? '五年级（3）班'} · ${activeBook?.press?.split(' · ')?.[0] ?? '人教版'}`,
    activeSubject,
    pageIndex: pageNumber,
    books: textbookData.books.map((book) => ({
      ...book,
      active: book.subject === activeSubject,
      read: book.subject === activeSubject ? `当前阅读 第 ${pageNumber} 页` : book.read,
    })),
    readerChapter: `${activeBook?.press ?? '人教版 · 五年级上册'}  ＞  第8章 一元一次不等式  ＞  第 ${pageNumber} 页`,
    footer: {
      recent: `${activeSubject}（${activeBook?.press ?? '人教版 · 五年级上册'}）· 第 ${pageNumber} 页`,
      sync: textbookState.lastSyncState === 'synced' ? `学生端 ${state.studentConnectionState?.summary?.online ?? 0} / ${state.studentConnectionState?.summary?.total ?? state.students.length} 已同步` : '等待同步学生端',
      readonly: textbookState.annotationSync === false ? '课本底层只读，批注同步已暂停' : '课本底层只读，老师操作上层批注',
    },
  }
  return createVisualComponentProps({
    componentKey: 'TextbookPopover',
    mode: 'B03',
    data,
    uiState: {
      source: 'runtime',
      activeSubject,
      pageIndex: pageNumber,
      followMode: textbookState.followMode ?? 'force',
      annotationSync: textbookState.annotationSync ?? true,
      lastSyncState: textbookState.lastSyncState ?? 'synced',
      lastSyncedAt: textbookState.lastSyncedAt,
      sourceReadonly: true,
      apiStatus: state.apiStatus,
    },
    callbacks: {
      onOpenSchedule: () => actions.dispatch({ type: 'TEXTBOOK_OPEN_SCHEDULE' }),
      onClose: () => actions.closeStripPanel('textbook'),
      onChangeSubject: (subject) => actions.dispatch({ type: 'TEXTBOOK_CHANGE_SUBJECT', subject }),
      onBookSelect: (subject) => actions.dispatch({ type: 'TEXTBOOK_CHANGE_SUBJECT', subject }),
      onPrevPage: () => actions.dispatch({ type: 'TEXTBOOK_PREV_PAGE' }),
      onNextPage: () => actions.dispatch({ type: 'TEXTBOOK_NEXT_PAGE' }),
      onSetPage: (pageNumber) => actions.dispatch({ type: 'TEXTBOOK_SET_PAGE', pageNumber }),
      onReaderAction: (actionId) => {
        if (actionId === 'syncStudents') actions.dispatch({ type: 'TEXTBOOK_SYNC_PAGE' })
        if (actionId === 'annotationSync') actions.dispatch({ type: 'TEXTBOOK_TOGGLE_ANNOTATION_SYNC' })
        if (actionId === 'forceFollow') actions.dispatch({ type: 'TEXTBOOK_SET_FOLLOW_MODE', followMode: 'force' })
        if (actionId === 'freeBrowse') actions.dispatch({ type: 'TEXTBOOK_SET_FOLLOW_MODE', followMode: 'free' })
      },
    },
    contract: staticFixtureContracts.B03,
  })
}

export function selectClassControlProps(runtime) {
  const { state, actions } = runtime
  const summary = state.studentConnectionState?.summary ?? countStudents(state.students)
  const castActive = state.castState?.whiteboardToStudents === 'casting'
  const requestQueue = state.castState?.requestQueue ?? []
  const lastReceipt = state.homeState?.lastReminderReceipt ?? state.homeState?.receiptList?.receipts?.[0]
  const data = {
    ...classControlData,
    requests: requestQueue.map((request) => ({
      id: request.id ?? request.studentId ?? request.name,
      name: request.name ?? request.studentName ?? request.id,
      cls: request.cls ?? request.reason ?? state.homeState?.classInfo?.name ?? '当前班级',
      source: request.source ?? 'castState.requestQueue',
    })),
    boardCast: {
      watch: `${summary.online ?? 0} / ${summary.total ?? state.students.length}`,
      note: castActive ? '白板已投学生端，学生端只读观看' : 'MVP 仅全班投屏，断线可重发',
      actionLabel: castActive ? '已投屏' : '开始投屏',
    },
    receipt: {
      read: lastReceipt?.successCount ?? Math.max((summary.online ?? 0) - (lastReceipt?.failedCount ?? 0), 0),
      unread: lastReceipt?.failedCount ?? summary.offline ?? 0,
      last: lastReceipt ? `${lastReceipt.title ?? '提醒未连接'} · 可重试 ${lastReceipt.retryableStudentIds?.length ?? 0} 人` : '尚未发送课堂消息',
    },
    castStatus: {
      time: castActive ? '进行中' : '待发起',
      note: state.castState?.reconnectHint ?? (castActive ? '投屏中断时提示老师重新发起' : '断线后提示重新发起'),
    },
    syncButtons: [
      { id: 'lockClass', label: '全班锁屏', icon: 'Lock' },
      { id: 'unlockClass', label: '解除锁屏', icon: 'Unlock' },
      { id: 'syncPage', label: '同步学生页', icon: 'MonitorSmartphone' },
      { id: 'remindUnconnected', label: '提醒未连接', icon: 'BellRing', warn: true },
    ],
  }
  return createVisualComponentProps({
    componentKey: 'ClassControlPopover',
    mode: 'B04',
    data,
    uiState: {
      source: 'runtime',
      sharedStateReady: true,
      studentSummary: summary,
      receiptStatus: state.homeState?.receiptList?.status,
      apiStatus: state.apiStatus,
      lastAction: state.toast,
      castState: state.castState,
      requestQueue: state.castState?.requestQueue,
      lockedCount: state.students.filter((student) => student.locked).length,
    },
    callbacks: {
      onStartCast: () => actions.requestAction('CAST_WHITEBOARD', 'class-control'),
      onEndCast: () => actions.requestAction('END_CAST', 'class-control'),
      onSyncAction: (actionId) => {
        if (actionId === 'lockClass') actions.requestAction('LOCK_CLASS', 'class-control')
        if (actionId === 'unlockClass') actions.dispatch({ type: 'RUN_DIRECT_ACTION', action: 'UNLOCK_CLASS' })
        if (actionId === 'syncPage') actions.dispatch({ type: 'RUN_DIRECT_ACTION', action: 'SYNC_PAGE' })
        if (actionId === 'remindUnconnected') actions.remindUnconnected()
      },
      onLoadReceipts: actions.loadReceipts,
      onAllowStudentCast: (studentId) => actions.requestAction('STUDENT_CAST', 'class-control', { studentId }),
      onDeferStudentCast: (studentId) => actions.dispatch({ type: 'REQUEST_ACTION', action: 'DEFER_STUDENT_CAST', source: 'class-control', payload: { studentId } }),
      onRejectStudentCast: (studentId) => actions.dispatch({ type: 'REQUEST_ACTION', action: 'REJECT_STUDENT_CAST', source: 'class-control', payload: { studentId } }),
      onClearRequests: () => actions.dispatch({ type: 'REQUEST_ACTION', action: 'CLEAR_CAST_REQUESTS', source: 'class-control' }),
    },
    contract: staticFixtureContracts.B04,
  })
}

export function selectWhiteboardViewProps(runtime) {
  const { state, currentPage } = runtime
  const openedResource = state.cloudSpaceState?.openedResource
  const currentMaterial = state.classroomSession?.currentMaterial ?? {}
  const sourceResource = openedResource && openedResource.id === currentMaterial.resourceId
    ? openedResource
    : state.cloudSpaceState?.resources?.find((resource) => resource.id === currentMaterial.resourceId)
  const page = currentPage ?? state.pages?.[state.pageIndex] ?? {}
  const resourceTitle = sourceResource?.displayTitle ?? sourceResource?.title ?? currentMaterial.title ?? page.title
  const displayTitle = sourceResource?.displayTitle ?? page.title ?? '白板'
  return createVisualComponentProps({
    componentKey: 'WhiteboardView',
    mode: 'B06',
    data: {
      page: {
        ...page,
        title: displayTitle,
        subtitle: page.subtitle ?? `${currentMaterial.type ?? 'courseware'} · 源层只读`,
      },
      sourceLayer: {
        resourceId: sourceResource?.id ?? currentMaterial.resourceId ?? currentMaterial.sourceId ?? 'local-board',
        title: resourceTitle,
        displayTitle,
        type: currentMaterial.type ?? sourceResource?.type ?? page.type ?? 'whiteboard',
        mode: currentMaterial.mode ?? sourceResource?.mode ?? 'open',
        readonly: currentMaterial.readonly ?? sourceResource?.readonly ?? true,
        annotationPolicy: currentMaterial.annotationPolicy ?? sourceResource?.annotationPolicy ?? 'annotations_saved_separately',
        sourceChecksum: currentMaterial.sourceChecksum ?? sourceResource?.sourceChecksumBefore ?? sourceResource?.sourceChecksum,
        openedAt: sourceResource?.openedAt,
      },
      objectLayer: state.boardState?.objectLayers?.[page.id] ?? { annotations: [], objects: [] },
      pageLabel: `${(state.pageIndex ?? 0) + 1} / ${state.pages?.length ?? 1}`,
    },
    uiState: {
      source: 'runtime',
      mode: state.classroomSession?.mode ?? 'courseware',
      activePanel: state.stripState?.activePanel,
      panelLifecycle: state.stripState?.lifecycle,
      saveState: state.boardState?.saveState,
      sourceReadonly: true,
      openedFromCloud: Boolean(sourceResource),
      apiStatus: state.apiStatus,
    },
    callbacks: {
      onSaveAnnotationCopy: runtime.actions.saveCloudAnnotationCopy,
    },
    contract: staticFixtureContracts.B06,
  })
}

export function selectBallScenarioProps(runtime, mode = 'capture') {
  const { state, actions } = runtime
  const captureTask = state.captureTask ?? {
    title: state.pages?.[state.pageIndex]?.title ?? '2x + 3 > 7',
    capturedAt: '09:54',
  }
  return createVisualComponentProps({
    componentKey: 'BallScenario',
    mode,
    data: {
      ringItems: undefined,
      secondaryItems: undefined,
      capture: {
        sourceLabel: `${captureTask.sourceType === 'studentCast' ? '学生投屏' : '课件'} · ${captureTask.capturedAt ?? '09:54'}`,
        title: captureTask.title ?? '2x + 3 > 7',
        solution: 'x > 2',
        statusText: state.captureStatus === 'dragging' ? '拖拽中 · 正在判断目标区' : '拖拽中 · 靠近目标自动吸附',
        sendStatus: state.toast?.includes('失败') ? state.toast : '38 人已收到 · 4 人失败 · 可重试',
      },
      radial: {
        activeId: mode,
        expanded: true,
      },
      subjectTools: null,
      selectionMenu: null,
      morePanel: null,
      voicePanel: null,
    },
    uiState: {
      source: 'runtime',
      activeId: mode,
      expanded: true,
      dockEdge: state.floatingBall?.edge,
      collapsed: state.floatingBall?.collapsed,
      activeTool: state.activeTool,
      floatingBall: state.floatingBall,
      ballOpen: state.ballOpen,
    },
    transientState: {
      dragState: state.transientLayer?.dragState,
      captureTargetState: state.transientLayer?.dragState,
      selectionMenuState: state.selectionActive ? 'open' : 'closed',
      morePanelState: state.activeTool === 'more' ? 'open' : 'closed',
      voicePanelState: state.voiceOpen ? state.voiceMode : 'closed',
      captureStatus: state.captureStatus,
      feedbackBanner: state.transientLayer?.feedbackBanner,
    },
    callbacks: {
      onToolSelect: (tool) => actions.dispatch({ type: 'SELECT_TOOL', tool, label: tool }),
      onCenterClick: () => actions.dispatch({ type: 'CLOSE_FLOATING_TOOL' }),
      onCaptureDragStart: () => actions.dispatch({ type: 'CAPTURE_DRAG_START' }),
      onCaptureDragMove: (targetId) => actions.dispatch({ type: 'CAPTURE_DRAG_MOVE', targetId }),
      onCaptureDragEnd: (targetId) => actions.dispatch({ type: 'CAPTURE_DRAG_END', targetId }),
      onRetryCapture: actions.dispatch ? () => actions.dispatch({ type: 'RETRY_CAPTURE' }) : undefined,
    },
    contract: staticFixtureContracts.A03,
    motion: motionPreset,
  })
}

export function selectW01RecycleProps(runtime) {
  const { state, actions } = runtime
  const publicPractice = filterPublicPracticePayload(state.practiceProgress, state.answerVisibility)
  const total = state.practiceSession?.targetCount ?? state.students?.length ?? 45
  const submitted = publicPractice.submitted || 38
  const autoGraded = publicPractice.autoGraded || 30
  const pending = publicPractice.pending || Math.max(submitted - autoGraded, 0)
  const exception = publicPractice.exception || 3
  const pct = total ? Math.round((submitted / total) * 100) : 0
  const leaderboard = publicPractice.leaderboard?.length
    ? publicPractice.leaderboard.slice(0, 4).map((item, index) => ({
        rank: item.rank ?? index + 1,
        name: item.name ?? item.studentId,
        time: item.time ?? `0:${38 + index * 6}`,
        state: '已批对',
        tone: 'ok',
      }))
    : undefined
  return createVisualComponentProps({
    componentKey: 'W01View',
    mode: 'W01A',
    data: {
      mode: 'waiting',
      title: `回收中 · ${state.practiceSession?.title ?? '小数除法'}`,
      countdown: state.practiceSession?.remainingTimeLabel ?? '02:18',
      timer: state.practiceSession?.remainingTimeLabel ?? '02:18',
      submitted,
      total,
      submissionProgress: { submitted, total, percent: pct || 84 },
      progressPercent: `${pct || 84}%`,
      statusCols: [
        { id: 'done', label: '已交', value: submitted, pct: `${pct || 84}%`, tone: 'green' },
        { id: 'ai', label: 'AI自动批阅', value: autoGraded, pct: total ? `${Math.round((autoGraded / total) * 100)}%` : '66%', tone: 'blue' },
        { id: 'manual', label: '待人工', value: pending, pct: total ? `${Math.round((pending / total) * 100)}%` : '18%', tone: 'orange' },
        { id: 'undone', label: '未交', value: Math.max(total - submitted, 0), pct: total ? `${Math.round(((total - submitted) / total) * 100)}%` : '16%', tone: 'gray' },
        { id: 'error', label: '异常', value: exception, pct: total ? `${Math.round((exception / total) * 100)}%` : '7%', tone: 'red' },
      ],
      rankList: leaderboard,
      abnormal: {
        count: exception,
        detail: '网络掉线 1 · 提交失败 1 · 重复提交 1',
      },
      leaderboardPublic: leaderboard,
      lecturePublicPayload: isAnswerVisible(state.answerVisibility) ? { correctRate: publicPractice.correctRate, leaderboard } : null,
      teacherPrivatePanel: null,
      publicPractice,
    },
    uiState: {
      source: 'runtime',
      practiceStage: state.practiceStage,
      answerVisibility: state.answerVisibility,
      apiStatus: state.apiStatus,
    },
    callbacks: {
      onPushPractice: () => actions.requestAction('PUSH_PRACTICE', 'whiteboard'),
      onStartExplain: actions.startExplain,
      onRetryPush: () => actions.requestAction('PUSH_PRACTICE', 'whiteboard:retry'),
    },
    contract: staticFixtureContracts.W01A,
  })
}

export function selectFloatingBallProps(runtime) {
  const { state, actions } = runtime
  const ball = state.floatingBall ?? {}
  return createVisualComponentProps({
    componentKey: 'FloatingBall',
    mode: 'C02',
    data: {
      size: ball.size ?? 76,
      position: {
        x: ball.x ?? 760,
        y: ball.y ?? 270,
      },
      edge: ball.edge ?? 'none',
      collapsed: Boolean(ball.collapsed),
      visibleSize: motionPreset.collapsedVisibleSize,
    },
    uiState: {
      source: 'runtime',
      ballOpen: state.ballOpen,
      dragPhase: ball.dragPhase ?? 'idle',
      dockEdge: ball.edge ?? 'none',
      collapsed: Boolean(ball.collapsed),
      motionPreset,
    },
    transientState: {
      hoverTarget: ball.hoverTarget ?? state.transientLayer?.dragState?.hoverTarget ?? 'none',
      dropResult: ball.dropResult ?? state.transientLayer?.dragState?.dropResult ?? 'none',
      snapHint: ball.edge && ball.edge !== 'none' ? `edge-${ball.edge}` : 'free',
      feedbackBanner: state.transientLayer?.feedbackBanner,
    },
    callbacks: {
      onToggleBall: (bounds) => actions.dispatch({ type: 'TOGGLE_BALL', bounds }),
      onDragStart: (payload) => actions.dispatch({ type: 'BALL_DRAG_START', ...payload }),
      onDragMove: (payload) => actions.dispatch({ type: 'BALL_DRAG_MOVE', ...payload }),
      onDragEnd: (payload) => actions.dispatch({ type: 'BALL_DRAG_END', ...payload }),
      // 展开态按住中心 AI 拖动（保持环展开，不吸边、不收环）
      onRingDragMove: (payload) => actions.dispatch({ type: 'BALL_RING_DRAG_MOVE', ...payload }),
      onRingDragEnd: (payload) => actions.dispatch({ type: 'BALL_RING_DRAG_END', ...payload }),
      onToolSelect: (tool) => actions.dispatch({ type: 'SELECT_TOOL', tool, label: tool }),
      onCenterClick: () => actions.dispatch({ type: 'CLOSE_FLOATING_TOOL' }),
    },
    contract: staticFixtureContracts.C02,
    motion: motionPreset,
  })
}
