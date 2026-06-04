export const visualContractVersion = 'whiteboard-visual-contract-20260604-c0'

export const motionPreset = {
  id: 'w00-apple-soft-glass-v1',
  dragStartThreshold: 6,
  edgeSnapThreshold: 72,
  collapsedVisibleSize: 34,
  autoCollapseDelayMs: 420,
  spring: {
    durationMs: 360,
    easing: 'cubic-bezier(.2,.9,.22,1.08)',
    reboundEasing: 'cubic-bezier(.16,1,.3,1)',
  },
  glass: {
    blurPx: 24,
    saturation: 1.28,
    shadow: '0 24px 70px rgba(38, 64, 120, .22)',
  },
  glow: {
    voiceRadiusPx: 260,
    voiceOpacity: 0.72,
    confirmRadiusPx: 180,
  },
  reducedMotion: {
    durationMs: 80,
    disableLargeTranslate: true,
  },
}

export const staticFixtureContracts = {
  C02: {
    componentKey: 'FloatingBall',
    mode: 'dock-collapsed',
    fixtureId: 'floatingBall.collapsed',
    runtimeSceneId: 'ball.dock',
    anchorPath: 'C:\\Users\\Stardust\\Desktop\\群项目\\Plan\\Plan_2\\白板端UI概念图_新版锚点\\已确认样式锚点_可拖动边栏\\W00C02_v3_基于理想底图_AI悬浮球无字干净收起.png',
  },
  B01: {
    componentKey: 'HomeView',
    mode: 'precheck',
    fixtureId: 'homeData',
    runtimeSceneId: 'home.precheck',
    anchorPath: 'C:\\Users\\Stardust\\Desktop\\群项目\\Plan\\Plan_2\\白板端UI概念图_新版锚点\\已确认样式锚点_可拖动边栏\\W00B01_主页_回到Windows桌面效果.png',
  },
  B02: {
    componentKey: 'CloudSpacePopover',
    mode: 'cloud-space',
    fixtureId: 'cloudSpaceData',
    runtimeSceneId: 'cloud.space',
    anchorPath: 'C:\\Users\\Stardust\\Desktop\\群项目\\Plan\\Plan_2\\白板端UI概念图_新版锚点\\已确认样式锚点_可拖动边栏\\W00B02_v3_云空间_参考教师端课件列表.png',
  },
  B04: {
    componentKey: 'ClassControlPopover',
    mode: 'class-control',
    fixtureId: 'classControlData',
    runtimeSceneId: 'class.control',
    anchorPath: 'C:\\Users\\Stardust\\Desktop\\群项目\\Plan\\Plan_2\\白板端UI概念图_新版锚点\\已确认样式锚点_可拖动边栏\\W00B04_点击课堂控制_投屏与同步.png',
  },
  B05: {
    componentKey: 'TeacherAccountPopover',
    mode: 'account-switch',
    fixtureId: 'teacherAccountData',
    runtimeSceneId: 'teacher.account',
    anchorPath: 'C:\\Users\\Stardust\\Desktop\\群项目\\Plan\\Plan_2\\白板端UI概念图_新版锚点\\已确认样式锚点_可拖动边栏\\W00B05_点击登录头像_切换教师账号.png',
  },
  A03: {
    componentKey: 'BallScenario',
    mode: 'capture',
    fixtureId: 'ballCaptureModes',
    runtimeSceneId: 'ball.capture',
    anchorPath: 'C:\\Users\\Stardust\\Desktop\\群项目\\Plan\\Plan_2\\白板端UI概念图_新版锚点\\已确认样式锚点_可拖动边栏\\W00A03_悬浮球_点击截屏_三向拖动目标.png',
  },
  W01A: {
    componentKey: 'W01View',
    mode: 'waiting',
    fixtureId: 'mockPractice.waiting',
    runtimeSceneId: 'practice.recycle',
    anchorPath: 'C:\\Users\\Stardust\\Desktop\\群项目\\Plan\\Plan_2\\白板端UI概念图_新版锚点\\未固化_随堂练语音助手_暂存\\W01A_v3_随堂练推送后_等待统计回收界面.png',
  },
  W01B2: {
    componentKey: 'W01View',
    mode: 'case',
    fixtureId: 'mockPractice.caseSelect',
    runtimeSceneId: 'practice.caseSelect',
    anchorPath: 'C:\\Users\\Stardust\\Desktop\\群项目\\Plan\\Plan_2\\白板端UI概念图_新版锚点\\未固化_随堂练语音助手_暂存\\W01B_v3_随堂练自动批阅后_讲解白板端界面.png',
    weakAnchorReason: 'WSF 交接中 W01B2 无独立命名锚点，按 W01B_v3 配套案例页复核。',
  },
}

export const runtimeContainerContract = {
  owner: 'Codex',
  visualOwner: 'WSF',
  rule: '展示组件只接 props/callbacks；runtime container 才能读取 hook、service、API adapter。',
  forbidden: [
    '展示组件 import useWhiteboardRuntime',
    '展示组件 import whiteboardMockApi',
    '展示组件新增 wb-live-* 产品视觉',
    '用 ?view=LIVE 作为产品验收入口',
  ],
  requiredEvidence: [
    '静态 ?view= 截图与 Stage R 基线一致',
    'runtime=1 场景复用同一 WSF 展示组件',
    '公开大屏 payload 已过滤答案和教师私有提示',
    'motionPreset 覆盖拖拽、吸边、spring、渐变、柔光、reducedMotion',
  ],
}

export const visualComponentSchemas = {
  BallScenario: {
    data: ['ringItems', 'secondaryItems', 'capture', 'subjectTools', 'selectionMenu', 'morePanel', 'voicePanel'],
    uiState: ['activeId', 'expanded', 'dockEdge', 'collapsed', 'activeTool', 'ballOpen', 'floatingBall'],
    transientState: ['dragState', 'captureTargetState', 'selectionMenuState', 'morePanelState', 'voicePanelState', 'feedbackBanner'],
    callbacks: ['onToolSelect', 'onSecondarySelect', 'onCaptureDragStart', 'onCaptureDragMove', 'onCaptureDragEnd', 'onRetryCapture'],
  },
  FloatingBall: {
    data: ['size', 'position', 'edge', 'collapsed', 'visibleSize'],
    uiState: ['ballOpen', 'dragPhase', 'dockEdge', 'collapsed', 'motionPreset'],
    transientState: ['hoverTarget', 'dropResult', 'snapHint', 'feedbackBanner'],
    callbacks: ['onDragStart', 'onDragMove', 'onDragEnd', 'onToggleBall', 'onToolSelect'],
  },
  W01View: {
    data: ['mode', 'countdown', 'submissionProgress', 'leaderboardPublic', 'lecturePublicPayload', 'teacherPrivatePanel', 'caseListPublic'],
    uiState: ['practiceStage', 'answerVisibility', 'syncToStudents', 'apiStatus'],
    transientState: ['loadingState', 'exceptionState', 'lightConfirm', 'strongConfirm'],
    callbacks: ['onPushPractice', 'onStartExplain', 'onRetryPush', 'onReturnQuestion', 'onSelectCase', 'onFinishExplain'],
  },
  BubuShellStagePlayerAndBSeries: {
    data: ['stripItems', 'teacherAccount', 'homeSummary', 'cloudSpace', 'textbook', 'classControl', 'whiteboardPages', 'splitLayout', 'dismissChecklist'],
    uiState: ['stripPosition', 'activePanel', 'panelLifecycle', 'handleVisibility', 'currentMaterialReadonly', 'studentSummary', 'deviceStatus', 'preClassNotice'],
    transientState: ['panelOpening', 'panelClosing', 'toast', 'loading', 'retryableError'],
    callbacks: ['onOpenPanel', 'onClosePanel', 'onDragStrip', 'onSwitchTeacher', 'onRemindUnconnected', 'onSaveBoard', 'onEndClass'],
  },
}

export function createVisualComponentProps({
  componentKey,
  mode,
  data,
  uiState = {},
  transientState = {},
  callbacks = {},
  contract = staticFixtureContracts[mode],
  motion = motionPreset,
}) {
  return {
    componentKey,
    mode,
    data,
    uiState,
    transientState,
    motionPreset: motion,
    callbacks,
    contractVersion: visualContractVersion,
    contract,
  }
}
