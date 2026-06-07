import { useEffect, useRef } from 'react'
import BallScenario from '../components/BallScenario.jsx'
import BallRadial from '../components/BallRadial.jsx'
import ClassControlPopover from '../components/ClassControlPopover.jsx'
import CloudSpacePopover from '../components/CloudSpacePopover.jsx'
import ComponentsPopover from '../components/ComponentsPopover.jsx'
import DismissDialog from '../components/DismissDialog.jsx'
import FloatingBall from '../components/FloatingBall.jsx'
import HomeView from '../components/HomeView.jsx'
import MoreOptionsPopover from '../components/MoreOptionsPopover.jsx'
import SplitView from '../components/SplitView.jsx'
import StagePlayer from '../components/StagePlayer.jsx'
import TeacherAccountPopover from '../components/TeacherAccountPopover.jsx'
import TextbookPopover from '../components/TextbookPopover.jsx'
import W01View from '../components/W01View.jsx'
import SideStrip from '../components/SideStrip.jsx'
import WhiteboardView from '../components/WhiteboardView.jsx'
import SubjectToolWindow from '../components/SubjectToolWindow.jsx'
import RuntimeInkLayer from './RuntimeInkLayer.jsx'
import RuntimeSelectionLayer from './RuntimeSelectionLayer.jsx'
import RuntimeCaptureLayer from './RuntimeCaptureLayer.jsx'
import { subjectToolSets } from '../data/whiteboardModel.js'
import { setCoursewarePage } from '../lib/coursewareDemo.js'
import { useWhiteboardRuntime } from '../hooks/useWhiteboardRuntime.js'
import {
  selectBallScenarioProps,
  selectClassControlProps,
  selectCloudSpaceProps,
  selectFloatingBallProps,
  selectHomeViewProps,
  selectTeacherAccountProps,
  selectTextbookProps,
  selectWhiteboardViewProps,
  selectW01RecycleProps,
} from './whiteboardRuntimeSelectors.js'

const stripViewMap = {
  home: 'B01',
  cloud: 'B02',
  textbook: 'B03',
  classroom: 'B04',
  teacher: 'B05',
  component: 'B07',
  board: 'B06',
  split: 'B08',
  more: 'A06',
  dismiss: 'B10',
}

const stripPopoverPanelIds = new Set(['cloud', 'textbook', 'classroom', 'teacher', 'component', 'more', 'dismiss'])

const ballSceneToolMap = {
  'ball.capture': 'capture',
  'ball.more': 'more',
}

function boundsFromElement(element) {
  const rect = element?.getBoundingClientRect()
  return {
    left: rect?.left ?? 0,
    top: rect?.top ?? 0,
    width: rect?.width ?? 1180,
    height: rect?.height ?? 664,
  }
}

function boundsFromEvent(event) {
  return boundsFromElement(event.currentTarget?.closest?.('.wb-stage, .wb-board, .wb-split, .wb-home') ?? event.currentTarget?.parentElement)
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function panelAnchorTransform(strip = {}) {
  const deltaX = clamp((strip.x ?? 18) - 18, -36, 96)
  const deltaY = clamp((strip.y ?? 86) - 86, -28, 46)
  const collapsedNudge = strip.collapsed ? (strip.edge === 'right' ? -18 : 18) : 0
  return {
    x: deltaX + collapsedNudge,
    y: deltaY,
  }
}

function RuntimePanelAnchor({ runtime, panelId, children }) {
  const strip = runtime.state.stripState ?? {}
  const transform = panelAnchorTransform(strip)
  return (
    <div
      className="wb-runtime-panel-anchor"
      data-runtime-source="useWhiteboardRuntime"
      data-panel-id={panelId}
      data-strip-edge={strip.edge ?? 'left'}
      data-strip-x={Math.round(strip.x ?? 18)}
      data-strip-y={Math.round(strip.y ?? 86)}
      data-panel-follow-x={Math.round(transform.x)}
      data-panel-follow-y={Math.round(transform.y)}
      data-panel-lifecycle={strip.lifecycle ?? 'ready'}
      style={{
        '--runtime-panel-x': `${transform.x}px`,
        '--runtime-panel-y': `${transform.y}px`,
      }}
    >
      {children}
    </div>
  )
}

function RuntimeSideStrip({ runtime, sceneContext = {}, activeId }) {
  const pointerRef = useRef(null)
  const offsetRef = useRef({ x: 0, y: 0 })
  const startRef = useRef({ x: 0, y: 0 })
  const movedRef = useRef(false)
  const dragStartedRef = useRef(false)
  const clickGuardRef = useRef(false)
  const strip = runtime.state.stripState ?? {}
  // 课件播放页(图三)无弹层时 activeId=null → 侧栏不高亮任何项（不再误高亮「黑板」）
  const resolvedActiveId = activeId ?? strip.activePanel ?? null
  const left = strip.collapsed && strip.edge !== 'right' ? 0 : (strip.x ?? 16)
  const top = strip.y ?? 86
  const stripClass = [
    'is-runtime',
    strip.lifecycle === 'dragging' || strip.lifecycle === 'targetHover' ? 'is-dragging' : '',
    strip.edge && strip.edge !== 'none' ? `is-edge-${strip.edge}` : '',
  ].filter(Boolean).join(' ')
  const stripProps = {
    collapsed: Boolean(strip.collapsed),
    docked: true,
    activeId,
    className: stripClass,
    style: { left: `${left}px`, top: `${top}px` },
    dataAttrs: {
      'data-runtime-source': 'useWhiteboardRuntime',
      'data-strip-edge': strip.edge ?? 'left',
      'data-strip-collapsed': String(Boolean(strip.collapsed)),
      'data-active-panel': resolvedActiveId ?? 'none',
      'data-strip-lifecycle': strip.lifecycle ?? 'ready',
    },
    callbacks: {
      onExpand: () => runtime.actions.toggleStripCollapse(false),
      onCollapse: () => runtime.actions.toggleStripCollapse(true),
      onItemClick: (item) => {
        if (clickGuardRef.current) {
          clickGuardRef.current = false
          return
        }
        const viewId = stripViewMap[item.id]
        const keepPanelOnCurrentScene = Boolean(sceneContext.keepStripPanelsOnCurrentScene && stripPopoverPanelIds.has(item.id))
        if (sceneContext.keepStripPanelsOnCurrentScene && item.id === 'home') {
          runtime.actions.closeStripPanel(strip.activePanel ?? 'home')
          return
        }
        if (item.id === resolvedActiveId && item.id !== 'home') {
          // 再点已激活项 = 关闭弹层露出背后的「课件播放界面」(C02)，不跳桌面/白板
          runtime.actions.closeStripPanel(item.id)
          if (!keepPanelOnCurrentScene) sceneContext.navigateToView?.('C02', { returnViewId: viewId })
          return
        }
        runtime.actions.openStripPanel(item.id)
        if (item.id === 'board') runtime.actions.dispatch({ type: 'OPEN_WHITEBOARD' })
        if (viewId && !keepPanelOnCurrentScene) sceneContext.navigateToView?.(viewId, { returnViewId: 'B01' })
      },
      onPointerDown: (event) => {
        if (event.button !== 0) return
        const bounds = boundsFromEvent(event)
        pointerRef.current = event.pointerId
        movedRef.current = false
        dragStartedRef.current = false
        clickGuardRef.current = false
        startRef.current = { x: event.clientX, y: event.clientY }
        offsetRef.current = {
          x: event.clientX - bounds.left - (strip.x ?? 16),
          y: event.clientY - bounds.top - (strip.y ?? 86),
        }
      },
      onPointerMove: (event) => {
        if (pointerRef.current !== event.pointerId) return
        const distance = Math.hypot(event.clientX - startRef.current.x, event.clientY - startRef.current.y)
        if (distance < 6 && !movedRef.current) return
        movedRef.current = true
        const bounds = boundsFromEvent(event)
        if (!dragStartedRef.current) {
          dragStartedRef.current = true
          try {
            event.currentTarget.setPointerCapture?.(event.pointerId)
          } catch {}
          runtime.actions.startStripDrag({ bounds: { width: bounds.width, height: bounds.height } })
        }
        runtime.actions.moveStrip({
          x: event.clientX - bounds.left - offsetRef.current.x,
          y: event.clientY - bounds.top - offsetRef.current.y,
          bounds: { width: bounds.width, height: bounds.height },
        })
      },
      onPointerUp: (event) => {
        if (pointerRef.current !== event.pointerId) return
        const bounds = boundsFromEvent(event)
        pointerRef.current = null
        dragStartedRef.current = false
        if (movedRef.current) {
          clickGuardRef.current = true
          runtime.actions.endStripDrag({
            x: event.clientX - bounds.left - offsetRef.current.x,
            y: event.clientY - bounds.top - offsetRef.current.y,
            bounds: { width: bounds.width, height: bounds.height },
          })
        }
        try {
          event.currentTarget.releasePointerCapture?.(event.pointerId)
        } catch {}
      },
      onPointerCancel: (event) => {
        pointerRef.current = null
        dragStartedRef.current = false
        try {
          event.currentTarget.releasePointerCapture?.(event.pointerId)
        } catch {}
      },
    },
  }

  useEffect(() => {
    if (!resolvedActiveId || strip.activePanel === resolvedActiveId) return
    if (strip.lifecycle === 'dragging' || strip.lifecycle === 'targetHover') return
    runtime.actions.dispatch({ type: 'SYNC_STRIP_ACTIVE_PANEL', panelId: resolvedActiveId })
  }, [resolvedActiveId, runtime.actions, strip.activePanel, strip.lifecycle])

  useEffect(() => {
    if (!['ready', 'open'].includes(strip.lifecycle ?? 'ready')) return undefined
    if (strip.collapsed) return undefined
    if (!strip.edge || strip.edge === 'none') return undefined
    // popover/选中态打开时，边栏不自动收叠（避免选中功能时边栏自己缩走）
    if (['cloud', 'textbook', 'classroom', 'teacher', 'component', 'more', 'dismiss'].includes(strip.activePanel)) return undefined
    const timer = window.setTimeout(() => {
      runtime.actions.toggleStripCollapse(true)
    }, 1800)
    return () => window.clearTimeout(timer)
  }, [runtime.actions, strip.activePanel, strip.collapsed, strip.edge, strip.lifecycle])

  return <SideStrip {...stripProps} />
}

function RuntimeFloatingBallOverlay({ runtime, sceneContext = {} }) {
  const props = selectFloatingBallProps(runtime)
  const activeTool = runtime.state.activeTool ?? null
  const ringOpen = Boolean(runtime.state.ballOpen || runtime.state.toolPanelOpen)
  // 就地墨迹：显式选中笔/板擦且环已收起 → 在当前界面真实书写/擦除（默认无选中=不绘制，页面可交互）
  const inkTool = !ringOpen && (activeTool === 'pen' || activeTool === 'eraser') ? activeTool : 'none'
  // 就地选区：选中「选择」且环已收起 + 已选模式 → 在当前画面框选
  const selectLayerMode = !ringOpen && activeTool === 'select' ? (runtime.state.selectMode ?? 'rect') : 'none'
  // 就地截屏：选中「截屏」且环已收起 + 已选模式(选择区域/截取全屏)
  const captureLayerMode = !ringOpen && activeTool === 'capture' && runtime.state.captureMode ? runtime.state.captureMode : 'none'
  const stageRef = useRef(null)
  const pointerRef = useRef(null)
  const bootstrappedRef = useRef(false)
  const offsetRef = useRef({ x: 0, y: 0 })
  const movedRef = useRef(false)
  const centerPointerRef = useRef(null)
  const centerStartRef = useRef({ x: 0, y: 0 })
  const centerMovedRef = useRef(false)
  const { data, uiState, transientState, callbacks, motionPreset } = props
  const left = data.position.x
  const top = data.position.y
  const dragPhase = uiState.dragPhase ?? 'idle'
  const ballClass = [
    'wb-runtime-floating-ball',
    dragPhase !== 'idle' ? `is-${dragPhase}` : '',
    uiState.collapsed ? 'is-collapsed' : '',
    uiState.dockEdge && uiState.dockEdge !== 'none' ? `is-edge-${uiState.dockEdge}` : '',
  ].filter(Boolean).join(' ')
  const ballDataAttrs = {
    'data-runtime-source': uiState.source,
    'data-dock-edge': uiState.dockEdge,
    'data-collapsed': String(uiState.collapsed),
    'data-drag-phase': dragPhase,
    'data-hover-target': transientState.hoverTarget,
    'data-drop-result': transientState.dropResult,
    'data-motion-preset': motionPreset.id,
  }

  const pointerPayload = (event) => {
    const bounds = boundsFromElement(stageRef.current)
    return {
      x: event.clientX - bounds.left - offsetRef.current.x,
      y: event.clientY - bounds.top - offsetRef.current.y,
      bounds: { width: bounds.width, height: bounds.height },
    }
  }

  const handlePointerDown = (event) => {
    if (event.button !== 0) return
    const bounds = boundsFromElement(stageRef.current)
    pointerRef.current = event.pointerId
    movedRef.current = false
    offsetRef.current = {
      x: event.clientX - bounds.left - left,
      y: event.clientY - bounds.top - top,
    }
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId)
    } catch {}
    callbacks.onDragStart?.({ bounds: { width: bounds.width, height: bounds.height } })
  }

  const handlePointerMove = (event) => {
    if (pointerRef.current !== event.pointerId) return
    movedRef.current = true
    callbacks.onDragMove?.(pointerPayload(event))
  }

  const handlePointerUp = (event) => {
    if (pointerRef.current !== event.pointerId) return
    const payload = pointerPayload(event)
    pointerRef.current = null
    callbacks.onDragEnd?.(payload)
    try {
      event.currentTarget.releasePointerCapture?.(event.pointerId)
    } catch {}
  }

  const handleClick = () => {
    if (movedRef.current) {
      movedRef.current = false
      return
    }
    const bounds = boundsFromElement(stageRef.current)
    callbacks.onToggleBall?.({ width: bounds.width, height: bounds.height })
  }
  const handleCenterClick = () => {
    // 拖动结束的那次 click 不触发收环（位移阈值区分拖/点）
    if (centerMovedRef.current) {
      centerMovedRef.current = false
      return
    }
    if (runtime.state.toolPanelOpen) {
      callbacks.onCenterClick?.()
      return
    }
    const bounds = boundsFromElement(stageRef.current)
    callbacks.onToggleBall?.({ width: bounds.width, height: bounds.height })
  }

  // 展开态：按住中心 AI 拖动整个辐射环。位移超阈值才算拖动，否则视为点击收环。
  const RING_DRAG_THRESHOLD = 6
  const handleCenterPointerDown = (event) => {
    if (event.button !== 0) return
    const bounds = boundsFromElement(stageRef.current)
    centerPointerRef.current = event.pointerId
    centerMovedRef.current = false
    centerStartRef.current = { x: event.clientX, y: event.clientY }
    offsetRef.current = {
      x: event.clientX - bounds.left - left,
      y: event.clientY - bounds.top - top,
    }
    try { event.currentTarget.setPointerCapture?.(event.pointerId) } catch {}
  }
  const handleCenterPointerMove = (event) => {
    if (centerPointerRef.current !== event.pointerId) return
    const dx = event.clientX - centerStartRef.current.x
    const dy = event.clientY - centerStartRef.current.y
    if (!centerMovedRef.current && Math.hypot(dx, dy) < RING_DRAG_THRESHOLD) return
    centerMovedRef.current = true
    callbacks.onRingDragMove?.(pointerPayload(event))
  }
  const handleCenterPointerUp = (event) => {
    if (centerPointerRef.current !== event.pointerId) return
    centerPointerRef.current = null
    try { event.currentTarget.releasePointerCapture?.(event.pointerId) } catch {}
    if (centerMovedRef.current) {
      callbacks.onRingDragEnd?.(pointerPayload(event))
      // centerMovedRef 在随后的 click 守卫里复位
    }
  }
  // 二环子项选择：语音助手 → 跳转 W01C 语音助手（边缘柔光态）；其余维持原 BALL_SUBTOOL_SELECT
  const handleSecondarySelect = (parentId, itemId, label) => {
    if (parentId === 'more' && itemId === 'voice') {
      sceneContext.navigateToView?.('W01C', { returnViewId: sceneContext.viewId ?? 'C02' })
      return
    }
    runtime.actions.dispatch({ type: 'BALL_SUBTOOL_SELECT', parentId, itemId, label })
  }

  useEffect(() => {
    if (bootstrappedRef.current) return
    if (uiState.ballOpen || uiState.dockEdge !== 'none' || uiState.collapsed) return
    const bounds = boundsFromElement(stageRef.current)
    bootstrappedRef.current = true
    callbacks.onDragEnd?.({
      x: Math.max(0, bounds.width - data.size - 4),
      y: top,
      bounds: { width: bounds.width, height: bounds.height },
    })
  }, [callbacks, data.size, top, uiState.ballOpen, uiState.collapsed, uiState.dockEdge])

  return (
    <div
      ref={stageRef}
      className="wb-runtime-floating-stage"
      data-runtime-scene="ball.dock"
      data-runtime-source="useWhiteboardRuntime"
      data-tool-panel-open={String(Boolean(runtime.state.toolPanelOpen))}
      data-active-tool={runtime.state.activeTool ?? 'pen'}
    >
      <RuntimeInkLayer
        tool={inkTool}
        color={runtime.state.inkStyle?.color}
        width={runtime.state.inkStyle?.width}
        penType={runtime.state.inkStyle?.penType}
        eraserMode={runtime.state.inkStyle?.eraserMode}
        clearSignal={runtime.state.inkClearSignal}
      />
      <RuntimeSelectionLayer
        mode={selectLayerMode}
        onAction={(label) => runtime.actions.dispatch({ type: 'SELECTION_MENU_ACTION', label })}
        onClear={() => runtime.actions.dispatch({ type: 'CLEAR_SELECTION' })}
      />
      <RuntimeCaptureLayer
        mode={captureLayerMode}
        onAction={(label) => runtime.actions.dispatch({ type: 'SELECTION_MENU_ACTION', label })}
        onClear={() => runtime.actions.dispatch({ type: 'CLEAR_CAPTURE' })}
      />
      {runtime.state.subjectToolWindow?.open && (
        <SubjectToolWindow
          subject={{ id: runtime.state.subjectToolWindow.subjectId, ...(subjectToolSets[runtime.state.subjectToolWindow.subjectId] ?? {}) }}
          initialPos={(() => {
            const cx = left + 38
            const cy = top + 38
            const winW = 300
            let x = cx - 215 - winW
            if (x < 12) x = cx + 215
            const y = Math.max(12, Math.min(cy - 20, 408))
            return { x, y }
          })()}
          onClose={() => runtime.actions.dispatch({ type: 'CLOSE_SUBJECT_TOOL' })}
        />
      )}
      {ringOpen ? (
        <div
          className="wb-runtime-radial-anchor"
          data-runtime-source={uiState.source}
          data-dock-edge={uiState.dockEdge}
          style={{ left: `${left + 38}px`, top: `${top + 38}px` }}
        >
          <BallRadial
            expanded
            activeId={activeTool}
            activeSubtool={runtime.state.activeSubtool ?? null}
            inkColor={runtime.state.inkStyle?.color}
            inkWidth={runtime.state.inkStyle?.width}
            callbacks={{
              onToolSelect: callbacks.onToolSelect,
              onSecondarySelect: handleSecondarySelect,
              onTertiarySelect: (kind, value) =>
                runtime.actions.dispatch({ type: 'SET_INK_STYLE', ...(kind === 'color' ? { color: value } : { width: value }) }),
              onCenterClick: handleCenterClick,
              onCenterPointerDown: handleCenterPointerDown,
              onCenterPointerMove: handleCenterPointerMove,
              onCenterPointerUp: handleCenterPointerUp,
              onCenterPointerCancel: handleCenterPointerUp,
            }}
          />
        </div>
      ) : (
        <FloatingBall
          collapsed={uiState.collapsed}
          className={ballClass}
          style={{ left: `${left}px`, top: `${top}px`, right: 'auto', transform: 'none' }}
          dataAttrs={ballDataAttrs}
          callbacks={{
            onPointerDown: handlePointerDown,
            onPointerMove: handlePointerMove,
            onPointerUp: handlePointerUp,
            onPointerCancel: handlePointerUp,
            onClick: handleClick,
          }}
        />
      )}
      <div className="wb-runtime-floating-hitlog" aria-hidden="true">
        edge={uiState.dockEdge};collapsed={String(uiState.collapsed)};phase={dragPhase}
      </div>
    </div>
  )
}

function FloatingBallRuntimeStage({ runtime, sceneContext = {} }) {
  return (
    <StagePlayer
      ballCollapsed
      showBall={false}
      onCoursewareNext={() => sceneContext.navigateToView?.('W01P', { returnViewId: 'C02' })}
    >
      <RuntimeSideStrip runtime={runtime} sceneContext={sceneContext} activeId={runtime.state.stripState?.activePanel ?? null} />
      <RuntimeFloatingBallOverlay runtime={runtime} sceneContext={sceneContext} />
    </StagePlayer>
  )
}

function RuntimeW01Stage({ runtime, sceneContext = {}, mode = 'waiting' }) {
  const props = selectW01RecycleProps(runtime)
  const callbacks = {
    ...props.callbacks,
    onStartExplain: () => {
      props.callbacks?.onStartExplain?.()
      sceneContext.navigateToView?.('W01B', { returnViewId: 'W01A' })
    },
    onOpenCaseSelect: () => sceneContext.navigateToView?.('W01B2', { returnViewId: 'W01B' }),
    onOpenVoice: () => sceneContext.navigateToView?.('W01C', { returnViewId: 'W01B' }),
    onBackToExplain: () => sceneContext.navigateToView?.('W01B', { returnViewId: 'W01B2' }),
    onReturnNextPage: () => {
      // P1-B：讲评结束 → 回到课件第 14 页（C02 课件播放器），不再去 B06
      runtime.actions.returnNextPage?.()
      setCoursewarePage(14)
      sceneContext.navigateToView?.('C02', { returnViewId: 'W01B2' })
    },
    onConfirmVoice: () => {
      runtime.actions.voiceCommand?.('push_exercise')
      sceneContext.navigateToView?.('W01A', { returnViewId: 'W01C' })
    },
    onPrevCase: () => runtime.actions.dispatch({ type: 'API_BUSY', message: '已切换到上一份学生案例 mock API' }),
    onNextCase: () => runtime.actions.dispatch({ type: 'API_BUSY', message: '已切换到下一份学生案例 mock API' }),
    onRandomCase: () => runtime.actions.dispatch({ type: 'RUN_DIRECT_ACTION', action: 'RANDOM_STUDENT' }),
    onCompareCase: () => runtime.actions.dispatch({ type: 'API_BUSY', message: '已加入对比案例 mock API' }),
    onCastCase: () => runtime.actions.dispatch({ type: 'RUN_DIRECT_ACTION', action: 'CAST_WHITEBOARD' }),
  }
  return (
    <>
      <W01View {...props} mode={mode} callbacks={callbacks} />
      <RuntimeSideStrip runtime={runtime} sceneContext={sceneContext} activeId="classroom" />
      <RuntimeFloatingBallOverlay runtime={runtime} sceneContext={sceneContext} />
    </>
  )
}

function RuntimeHomeStripPanel({ runtime, sceneContext = {} }) {
  const activePanel = runtime.state.stripState?.activePanel
  if (!stripPopoverPanelIds.has(activePanel)) return null

  const closePanel = () => runtime.actions.closeStripPanel(activePanel)

  if (activePanel === 'cloud') {
    const props = selectCloudSpaceProps(runtime)
    return (
      <RuntimePanelAnchor runtime={runtime} panelId="cloud">
        <CloudSpacePopover
          {...props}
          callbacks={{ ...props.callbacks, onClose: closePanel }}
          onOpenCourseware={({ mode } = {}) => {
            sceneContext.navigateToView?.('C02', { returnViewId: 'B01', present: mode === 'present' })
          }}
        />
      </RuntimePanelAnchor>
    )
  }

  if (activePanel === 'textbook') {
    const props = selectTextbookProps(runtime)
    return (
      <RuntimePanelAnchor runtime={runtime} panelId="textbook">
        <TextbookPopover {...props} callbacks={{ ...props.callbacks, onClose: closePanel }} />
      </RuntimePanelAnchor>
    )
  }

  if (activePanel === 'classroom') {
    const props = selectClassControlProps(runtime)
    return (
      <RuntimePanelAnchor runtime={runtime} panelId="classroom">
        <ClassControlPopover {...props} callbacks={{ ...props.callbacks, onClose: closePanel }} />
      </RuntimePanelAnchor>
    )
  }

  if (activePanel === 'teacher') {
    const props = selectTeacherAccountProps(runtime)
    return (
      <RuntimePanelAnchor runtime={runtime} panelId="teacher">
        <TeacherAccountPopover {...props} callbacks={{ ...props.callbacks, onClose: closePanel }} />
      </RuntimePanelAnchor>
    )
  }

  if (activePanel === 'component') {
    return (
      <RuntimePanelAnchor runtime={runtime} panelId="component">
        <ComponentsPopover callbacks={{ onClose: closePanel }} />
      </RuntimePanelAnchor>
    )
  }

  if (activePanel === 'more') {
    return (
      <RuntimePanelAnchor runtime={runtime} panelId="more">
        <MoreOptionsPopover
          uiState={{
            source: 'runtime',
            randomPick: runtime.state.randomPick,
          }}
          callbacks={{
            onClose: closePanel,
            onVoiceAssistant: () => runtime.actions.dispatch({ type: 'API_BUSY', message: '语音助手已在更多小窗内待命' }),
            onOpenSettings: () => runtime.actions.dispatch({ type: 'API_BUSY', message: '课堂设置已在更多小窗内打开' }),
            onRandomPick: () => runtime.actions.dispatch({ type: 'RANDOM_STUDENT' }),
            onOptionSelect: (itemId) => runtime.actions.dispatch({ type: 'API_BUSY', message: `已选择更多功能：${itemId}` }),
          }}
        />
      </RuntimePanelAnchor>
    )
  }

  if (activePanel === 'dismiss') {
    return (
      <RuntimePanelAnchor runtime={runtime} panelId="dismiss">
        <DismissDialog callbacks={{ onClose: closePanel, onConfirm: closePanel }} />
      </RuntimePanelAnchor>
    )
  }

  return null
}

const sceneRenderers = {
  'ball.dock': (runtime, sceneContext = {}) => <FloatingBallRuntimeStage runtime={runtime} sceneContext={sceneContext} />,
  'ball.more': (runtime, sceneContext = {}) => <FloatingBallRuntimeStage runtime={runtime} sceneContext={sceneContext} />,
  'home.precheck': (runtime, sceneContext = {}) => {
    const props = selectHomeViewProps(runtime)
    const activePanel = runtime.state.stripState?.activePanel
    const activeStripId = stripPopoverPanelIds.has(activePanel) ? activePanel : 'home'
    const homeSceneContext = { ...sceneContext, keepStripPanelsOnCurrentScene: true }
    return (
      <>
        <HomeView {...props} stripSlot={<RuntimeSideStrip runtime={runtime} sceneContext={homeSceneContext} activeId={activeStripId} />} />
        <RuntimeHomeStripPanel runtime={runtime} sceneContext={homeSceneContext} />
        <RuntimeFloatingBallOverlay runtime={runtime} sceneContext={homeSceneContext} />
      </>
    )
  },
  'teacher.account': (runtime, sceneContext = {}) => {
    const props = selectTeacherAccountProps(runtime)
    return (
      <StagePlayer ballSlot={<RuntimeFloatingBallOverlay runtime={runtime} sceneContext={sceneContext} />}>
        <RuntimeSideStrip runtime={runtime} sceneContext={sceneContext} activeId="teacher" />
        <RuntimePanelAnchor runtime={runtime} panelId="teacher">
          <TeacherAccountPopover
            {...props}
            callbacks={{
              ...props.callbacks,
              onClose: () => {
                runtime.actions.closeStripPanel('teacher')
                sceneContext.navigateToView?.('C02', { returnViewId: 'C02' })
              },
            }}
          />
        </RuntimePanelAnchor>
      </StagePlayer>
    )
  },
  'cloud.space': (runtime, sceneContext = {}) => {
    const props = selectCloudSpaceProps(runtime)
    return (
      <StagePlayer ballSlot={<RuntimeFloatingBallOverlay runtime={runtime} sceneContext={sceneContext} />}>
        <RuntimeSideStrip runtime={runtime} sceneContext={sceneContext} activeId="cloud" />
        <RuntimePanelAnchor runtime={runtime} panelId="cloud">
          <CloudSpacePopover
            {...props}
            callbacks={{
              ...props.callbacks,
              onClose: () => {
                runtime.actions.closeStripPanel('cloud')
                sceneContext.navigateToView?.('C02', { returnViewId: 'C02' })
              },
            }}
            onOpenCourseware={({ mode } = {}) => {
              // P1-A：云空间放映/打开课件 → 进入课件播放器(图三 C02)，不再去 B06 黑板
              sceneContext.navigateToView?.('C02', { returnViewId: 'B02', present: mode === 'present' })
            }}
          />
        </RuntimePanelAnchor>
      </StagePlayer>
    )
  },
  'textbook.reader': (runtime, sceneContext = {}) => {
    const props = selectTextbookProps(runtime)
    return (
      <StagePlayer ballSlot={<RuntimeFloatingBallOverlay runtime={runtime} sceneContext={sceneContext} />}>
        <RuntimeSideStrip runtime={runtime} sceneContext={sceneContext} activeId="textbook" />
        <RuntimePanelAnchor runtime={runtime} panelId="textbook">
          <TextbookPopover
            {...props}
            callbacks={{
              ...props.callbacks,
              onClose: () => {
                runtime.actions.closeStripPanel('textbook')
                sceneContext.navigateToView?.('C02', { returnViewId: 'C02' })
              },
            }}
          />
        </RuntimePanelAnchor>
      </StagePlayer>
    )
  },
  'class.control': (runtime, sceneContext = {}) => {
    const props = selectClassControlProps(runtime)
    return (
      <StagePlayer ballSlot={<RuntimeFloatingBallOverlay runtime={runtime} sceneContext={sceneContext} />}>
        <RuntimeSideStrip runtime={runtime} sceneContext={sceneContext} activeId="classroom" />
        <RuntimePanelAnchor runtime={runtime} panelId="classroom">
          <ClassControlPopover
            {...props}
            callbacks={{
              ...props.callbacks,
              onClose: () => {
                runtime.actions.closeStripPanel('classroom')
                sceneContext.navigateToView?.('C02', { returnViewId: 'C02' })
              },
            }}
          />
        </RuntimePanelAnchor>
      </StagePlayer>
    )
  },
  'component.library': (runtime, sceneContext = {}) => (
    <StagePlayer ballSlot={<RuntimeFloatingBallOverlay runtime={runtime} sceneContext={sceneContext} />}>
      <RuntimeSideStrip runtime={runtime} sceneContext={sceneContext} activeId="component" />
      <RuntimePanelAnchor runtime={runtime} panelId="component">
        <ComponentsPopover
          callbacks={{
            onClose: () => {
              runtime.actions.closeStripPanel('component')
              sceneContext.navigateToView?.('C02', { returnViewId: 'C02' })
            },
          }}
        />
      </RuntimePanelAnchor>
    </StagePlayer>
  ),
  'board.workspace': (runtime, sceneContext = {}) => {
    const props = selectWhiteboardViewProps(runtime)
    return (
      <>
        <WhiteboardView {...props} stripSlot={<RuntimeSideStrip runtime={runtime} sceneContext={sceneContext} activeId="board" />} />
        <RuntimeFloatingBallOverlay runtime={runtime} sceneContext={sceneContext} />
      </>
    )
  },
  'split.layout': (runtime, sceneContext = {}) => (
    <>
      <SplitView uiState={{ source: 'runtime', publicDisplay: true }} stripSlot={<RuntimeSideStrip runtime={runtime} sceneContext={sceneContext} activeId="split" />} />
      <RuntimeFloatingBallOverlay runtime={runtime} sceneContext={sceneContext} />
    </>
  ),
  'dismiss.flow': (runtime, sceneContext = {}) => (
    <StagePlayer ballSlot={<RuntimeFloatingBallOverlay runtime={runtime} sceneContext={sceneContext} />}>
      <RuntimeSideStrip runtime={runtime} sceneContext={sceneContext} activeId="dismiss" />
      <RuntimePanelAnchor runtime={runtime} panelId="dismiss">
        <DismissDialog
          callbacks={{
            onClose: () => {
              runtime.actions.closeStripPanel('dismiss')
              sceneContext.navigateToView?.('C02', { returnViewId: 'C02' })
            },
            // 确认下课收尾动画结束 → 自动跳主页 B01
            onConfirm: () => {
              runtime.actions.closeStripPanel('dismiss')
              sceneContext.navigateToView?.('B01', { returnViewId: 'C02' })
            },
          }}
        />
      </RuntimePanelAnchor>
    </StagePlayer>
  ),
  'ball.capture': (runtime) => {
    const props = selectBallScenarioProps(runtime, 'capture')
    return <BallScenario {...props} />
  },
  'practice.page': (runtime, sceneContext = {}) => (
    // 只用我们真实的边栏 + 真实悬浮球（BubuShell 已无静态侧栏，W01View 已无装饰球）
    <>
      <W01View
        mode="practice"
        callbacks={{
          // 推送 → 进入随堂练回收看板 W01A（该场景进场会自动 PUSH_PRACTICE）
          onPushPractice: () => sceneContext.navigateToView?.('W01A', { returnViewId: 'W01P' }),
        }}
      />
      <RuntimeSideStrip runtime={runtime} sceneContext={sceneContext} activeId="classroom" />
      <RuntimeFloatingBallOverlay runtime={runtime} sceneContext={sceneContext} />
    </>
  ),
  'practice.recycle': (runtime, sceneContext = {}) => <RuntimeW01Stage runtime={runtime} sceneContext={sceneContext} mode="waiting" />,
  'practice.explain': (runtime, sceneContext = {}) => <RuntimeW01Stage runtime={runtime} sceneContext={sceneContext} mode="explain" />,
  'practice.caseSelect': (runtime, sceneContext = {}) => <RuntimeW01Stage runtime={runtime} sceneContext={sceneContext} mode="case" />,
  'practice.voice': (runtime, sceneContext = {}) => <RuntimeW01Stage runtime={runtime} sceneContext={sceneContext} mode="voice" />,
}

export default function WhiteboardRuntimeContainer({ sceneId, fallback, navigateToView }) {
  const runtime = useWhiteboardRuntime()
  const renderScene = sceneRenderers[sceneId]
  const sceneInitRef = useRef(null)

  // 进入场景时一次性初始化（不再每帧强制锁工具）：
  // ball.more/ball.capture 仅在首次进入时把环打开到对应工具，之后用户可自由切换其他工具。
  useEffect(() => {
    if (sceneInitRef.current === sceneId) return
    sceneInitRef.current = sceneId
    const sceneTool = ballSceneToolMap[sceneId]
    if (sceneTool) {
      runtime.actions.dispatch({ type: 'SELECT_TOOL', tool: sceneTool, label: sceneTool })
    } else {
      // 其它场景：进入即复位一切就地工具态，根治选区/绘制跨页/跨视图残留
      runtime.actions.dispatch({ type: 'RESET_TOOL_STATE' })
    }
    if (sceneId === 'practice.recycle' && (!runtime.state.practiceSession || runtime.state.practiceStage === 'idle')) {
      runtime.actions.dispatch({ type: 'RUN_DIRECT_ACTION', action: 'PUSH_PRACTICE' })
    }
  }, [sceneId, runtime.actions, runtime.state.practiceSession, runtime.state.practiceStage])

  if (!renderScene) return fallback?.() ?? null

  return (
    <div className="wb-runtime-container" data-runtime-scene={sceneId} data-runtime-source="useWhiteboardRuntime">
      {renderScene(runtime, { navigateToView })}
    </div>
  )
}

export const runtimeSceneIds = Object.freeze(Object.keys(sceneRenderers))
