import { useState, useEffect } from 'react'
import StagePlayer from './components/StagePlayer.jsx'
import SideStrip from './components/SideStrip.jsx'
import FloatingBall from './components/FloatingBall.jsx'
import HomeView from './components/HomeView.jsx'
import CloudSpacePopover from './components/CloudSpacePopover.jsx'
import ClassControlPopover from './components/ClassControlPopover.jsx'
import TeacherAccountPopover from './components/TeacherAccountPopover.jsx'
import ComponentsPopover from './components/ComponentsPopover.jsx'
import DismissDialog from './components/DismissDialog.jsx'
import WhiteboardView from './components/WhiteboardView.jsx'
import TextbookPopover from './components/TextbookPopover.jsx'
import SplitView from './components/SplitView.jsx'
import BallScenario from './components/BallScenario.jsx'
import InteractionPlaceholder from './components/InteractionPlaceholder.jsx'
import W01View from './components/W01View.jsx'
import WhiteboardRuntimeContainer from './runtime/WhiteboardRuntimeContainer.jsx'
import LiveCloudView from './components/LiveCloudView.jsx'
import LivePracticeBoard from './components/LivePracticeBoard.jsx'

// 复刻态切换器（dev 导航）：每个锚点图对应一个静态视图，?view= 直达。
// 交互/动效/功能由 Codex 接手；此处仅做像素级静态复刻。
const VIEWS = [
  {
    id: 'LIVE',
    label: 'W·云空间(真后端)',
    stage: 'B · 条形',
    render: () => <LiveCloudView />,
  },
  {
    id: 'LIVEP',
    label: 'W·随堂练看板(真后端)',
    stage: 'B · 条形',
    render: () => <LivePracticeBoard />,
  },
  {
    id: 'B00',
    label: 'W00B00 边栏本体',
    stage: 'A · 骨架',
    render: () => (
      <StagePlayer>
        <SideStrip />
      </StagePlayer>
    ),
  },
  {
    id: 'C02',
    label: 'W00C02 球收起',
    stage: 'A · 骨架',
    runtimeSceneId: 'ball.dock',
    render: () => (
      <StagePlayer ballCollapsed>
        <SideStrip collapsed />
      </StagePlayer>
    ),
  },
  {
    id: 'B01',
    label: 'W00B01 主页',
    stage: 'A · 骨架',
    runtimeSceneId: 'home.precheck',
    render: () => <HomeView />,
  },
  {
    id: 'B02',
    label: 'W00B02 云空间',
    stage: 'B · 条形',
    runtimeSceneId: 'cloud.space',
    render: () => (
      <StagePlayer>
        <SideStrip docked activeId="cloud" />
        <CloudSpacePopover />
      </StagePlayer>
    ),
  },
  {
    id: 'B04',
    label: 'W00B04 课堂控制',
    stage: 'B · 条形',
    runtimeSceneId: 'class.control',
    render: () => (
      <StagePlayer>
        <SideStrip docked activeId="classroom" />
        <ClassControlPopover />
      </StagePlayer>
    ),
  },
  {
    id: 'B05',
    label: 'W00B05 登录头像',
    stage: 'B · 条形',
    runtimeSceneId: 'teacher.account',
    render: () => (
      <StagePlayer>
        <SideStrip docked activeId="teacher" />
        <TeacherAccountPopover />
      </StagePlayer>
    ),
  },
  {
    id: 'B07',
    label: 'W00B07 组件',
    stage: 'B · 条形',
    runtimeSceneId: 'component.library',
    render: () => (
      <StagePlayer>
        <SideStrip docked activeId="component" />
        <ComponentsPopover />
      </StagePlayer>
    ),
  },
  {
    id: 'B10',
    label: 'W00B10 下课',
    stage: 'B · 条形',
    runtimeSceneId: 'dismiss.flow',
    render: () => (
      <StagePlayer>
        <SideStrip docked activeId="dismiss" />
        <DismissDialog />
      </StagePlayer>
    ),
  },
  {
    id: 'B06',
    label: 'W00B06 白板',
    stage: 'B · 条形',
    runtimeSceneId: 'board.workspace',
    render: () => <WhiteboardView />,
  },
  {
    id: 'B03',
    label: 'W00B03 电子课本',
    stage: 'B · 条形',
    runtimeSceneId: 'textbook.reader',
    render: () => (
      <StagePlayer>
        <SideStrip docked activeId="textbook" />
        <TextbookPopover />
      </StagePlayer>
    ),
  },
  {
    id: 'B08',
    label: 'W00B08 分屏',
    stage: 'B · 条形',
    runtimeSceneId: 'split.layout',
    render: () => <SplitView />,
  },
  {
    id: 'A01',
    label: 'W00A01 笔',
    stage: 'C · 悬浮球',
    render: () => <BallScenario mode="pen" />,
  },
  {
    id: 'A02',
    label: 'W00A02 板擦',
    stage: 'C · 悬浮球',
    render: () => <BallScenario mode="eraser" />,
  },
  {
    id: 'A03',
    label: 'W00A03 截屏',
    stage: 'C · 悬浮球',
    runtimeSceneId: 'ball.capture',
    render: () => <BallScenario mode="capture" />,
  },
  {
    id: 'A04',
    label: 'W00A04 学科工具',
    stage: 'C · 悬浮球',
    render: () => <BallScenario mode="subject" />,
  },
  {
    id: 'A05',
    label: 'W00A05 选择',
    stage: 'C · 悬浮球',
    render: () => <BallScenario mode="select" />,
  },
  {
    id: 'A06',
    label: 'W00A06 更多',
    stage: 'C · 悬浮球',
    runtimeSceneId: 'ball.more',
    render: () => <BallScenario mode="more" />,
  },
  {
    id: 'A07',
    label: 'W00A07 撤销',
    stage: 'C · 悬浮球',
    render: () => <BallScenario mode="undo" />,
  },
  {
    id: 'W01P',
    label: 'W01P 随堂练',
    stage: 'D · 互动/语音',
    runtimeSceneId: 'practice.page',
    render: () => (<><W01View mode="practice" /><SideStrip docked activeId="classroom" /><FloatingBall /></>),
  },
  {
    id: 'W01A',
    label: 'W01A 回收',
    stage: 'D · 互动/语音',
    runtimeSceneId: 'practice.recycle',
    render: () => (<><W01View mode="waiting" /><SideStrip docked activeId="classroom" /><FloatingBall /></>),
  },
  {
    id: 'W01B',
    label: 'W01B 讲解',
    stage: 'D · 互动/语音',
    runtimeSceneId: 'practice.explain',
    render: () => (<><W01View mode="explain" /><SideStrip docked activeId="classroom" /><FloatingBall /></>),
  },
  {
    id: 'W01B2',
    label: 'W01B2 案例选取',
    stage: 'D · 互动/语音',
    runtimeSceneId: 'practice.caseSelect',
    render: () => (<><W01View mode="case" /><SideStrip docked activeId="classroom" /><FloatingBall /></>),
  },
  {
    id: 'W01C',
    label: 'W01C 语音',
    stage: 'D · 互动/语音',
    runtimeSceneId: 'practice.voice',
    render: () => (<><W01View mode="voice" /><SideStrip docked activeId="classroom" /><FloatingBall /></>),
  },
]

const STAGE_ORDER = ['A · 骨架', 'B · 条形', 'C · 悬浮球', 'D · 互动/语音']

function readInitialView() {
  if (typeof window === 'undefined') return VIEWS[0].id
  const id = new URLSearchParams(window.location.search).get('view')
  return VIEWS.some((v) => v.id === id) ? id : VIEWS[0].id
}

function readInitialReturnView() {
  if (typeof window === 'undefined') return 'B02'
  const fromState = window.history.state?.returnViewId
  if (VIEWS.some((v) => v.id === fromState)) return fromState
  const fromQuery = new URLSearchParams(window.location.search).get('returnView')
  if (VIEWS.some((v) => v.id === fromQuery)) return fromQuery
  return 'B02'
}

function readRuntimeEnabled() {
  if (typeof window === 'undefined') return false
  const params = new URLSearchParams(window.location.search)
  return params.get('runtime') === '1' || params.get('demo') === 'latest' || params.get('app') === '1'
}

function readDemoMode() {
  if (typeof window === 'undefined') return false
  const params = new URLSearchParams(window.location.search)
  return params.get('demo') === 'latest' || params.get('app') === '1'
}

export default function App() {
  const [viewId, setViewId] = useState(readInitialView)
  const [returnViewId, setReturnViewId] = useState(readInitialReturnView)

  useEffect(() => {
    const handlePopState = (event) => {
      const nextViewId = VIEWS.some((view) => view.id === event.state?.viewId) ? event.state.viewId : readInitialView()
      const nextReturnViewId = VIEWS.some((view) => view.id === event.state?.returnViewId)
        ? event.state.returnViewId
        : readInitialReturnView()
      setViewId(nextViewId)
      setReturnViewId(nextReturnViewId)
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const initialViewId = readInitialView()
    const initialReturnViewId = readInitialReturnView()
    params.set('view', initialViewId)
    window.history.replaceState({ viewId: initialViewId, returnViewId: initialReturnViewId }, '', `?${params.toString()}`)
  }, [])

  function navigateToView(nextViewId, options = {}) {
    if (!VIEWS.some((view) => view.id === nextViewId)) return
    const nextReturnViewId = options.returnViewId ?? returnViewId ?? 'B02'
    if (options.returnViewId) setReturnViewId(options.returnViewId)
    if (nextViewId === viewId) return
    setViewId(nextViewId)
    const params = new URLSearchParams(window.location.search)
    params.set('view', nextViewId)
    params.delete('returnView')
    const state = { viewId: nextViewId, returnViewId: nextReturnViewId }
    if (options.replace) window.history.replaceState(state, '', `?${params.toString()}`)
    else window.history.pushState(state, '', `?${params.toString()}`)
  }

  const current = VIEWS.find((v) => v.id === viewId) ?? VIEWS[0]
  const stages = STAGE_ORDER.filter((stage) => VIEWS.some((v) => v.stage === stage))
  const runtimeEnabled = readRuntimeEnabled()
  const demoMode = readDemoMode()

  return (
    <div className={`wb-app${demoMode ? ' wb-app--demo' : ''}`} data-demo-mode={String(demoMode)}>
      {!demoMode ? (
        <nav className="wb-devbar" aria-label="复刻态切换器">
          <span className="wb-devbar-brand">步步白板 · 复刻态</span>
          {stages.map((stage) => (
            <div key={stage} className="wb-devbar-group">
              <span className="wb-devbar-stage">{stage}</span>
              {VIEWS.filter((v) => v.stage === stage).map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    className={`wb-devbar-btn ${v.id === viewId ? 'is-active' : ''}`}
                    onClick={() => navigateToView(v.id)}
                  >
                  {v.label}
                </button>
              ))}
            </div>
          ))}
        </nav>
      ) : null}

      <main className="wb-viewport">
        <div className="wb-screen">
          {runtimeEnabled && current.runtimeSceneId ? (
            <WhiteboardRuntimeContainer
              sceneId={current.runtimeSceneId}
              navigateToView={navigateToView}
              fallback={() => current.render({ setViewId: navigateToView, returnViewId })}
            />
          ) : current.render({ setViewId: navigateToView, returnViewId })}
        </div>
      </main>
    </div>
  )
}
