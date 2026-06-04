import {
  useRef,
} from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eraser,
  FilePlus2,
  Mic,
  MousePointer2,
  RefreshCcw,
  Send,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react'
import { mockPractice, pushTargets, runtimeStripPanels, runtimeTools, voiceActions } from '../data/whiteboardRuntime.js'
import { useWhiteboardRuntime } from '../hooks/useWhiteboardRuntime.js'

const toolIcon = {
  pen: Wand2,
  eraser: Eraser,
  capture: Send,
  subject: Sparkles,
  select: MousePointer2,
  more: Sparkles,
  undo: RefreshCcw,
}

function StudentDots({ students, revealCorrect = false }) {
  return (
    <div className="wb-live-dots" aria-label="学生回收状态">
      {students.map((student) => (
        <span
          key={student.id}
          className={`wb-live-dot is-${student.status} ${revealCorrect ? `is-${student.review} ${student.correct ? 'is-correct' : ''}` : 'is-review-hidden'}`}
          title={revealCorrect ? `${student.name} · ${student.status} · ${student.review}` : `${student.name} · ${student.status} · 批阅结果隐藏`}
        />
      ))}
    </div>
  )
}

function ConfirmDialog({ confirmation, actions }) {
  if (!confirmation) return null

  return (
    <div className={`wb-live-confirm is-${confirmation.level}`} role="dialog" aria-modal="true">
      <div className="wb-live-confirm-icon">
        <AlertTriangle aria-hidden="true" />
      </div>
      <div>
        <strong>{confirmation.title}</strong>
        <p>{confirmation.message}</p>
        <small>{confirmation.level === 'strong' ? '强确认：不可静默执行' : '轻确认：影响全班，需要老师确认'}</small>
      </div>
      <div className="wb-live-confirm-actions">
        <button type="button" onClick={actions.cancelConfirm}>
          取消
        </button>
        <button type="button" className="is-primary" onClick={actions.confirmAction}>
          {confirmation.confirmText}
        </button>
      </div>
    </div>
  )
}

function QuickReview({ state, actions }) {
  const targetIds = new Set(state.practiceSession?.targetStudentIds ?? state.students.map((student) => student.id))
  const candidates = state.students
    .filter((student) => targetIds.has(student.id) && student.status !== 'idle')
  const reviewItems = [
    ['correct', '正确'],
    ['wrong', '错误'],
    ['partial', '部分'],
    ['pending', '待定'],
  ]

  return (
    <div className="wb-live-review">
      <strong>快速批阅</strong>
      {candidates.map((student) => (
        <div key={student.id} className="wb-live-review-row">
          <span>{student.name}</span>
          {reviewItems.map(([review, label]) => (
            <button key={review} type="button" onClick={() => actions.reviewStudent(student.id, review)}>
              {label}
            </button>
          ))}
        </div>
      ))}
    </div>
  )
}

function HomeRuntimePanel({ state, actions }) {
  const home = state.homeState
  const currentAccount = home.accounts.find((account) => account.id === home.activeTeacherId) ?? home.accounts[0]
  const switchAccount = home.accounts.find((account) => account.id !== home.activeTeacherId) ?? currentAccount
  const summary = state.studentConnectionState.summary
  const reminder = home.lastReminderReceipt
  const loginForm = home.loginForm ?? { account: currentAccount.account ?? '', password: '' }
  const receiptList = home.receiptList ?? { status: 'idle', receipts: [], total: 0, unreadFailureCount: 0 }
  const attentionStudents = state.students
    .filter((student) => ['offline', 'abnormal'].includes(student.connectionStatus))
    .slice(0, 5)

  return (
    <section className={`wb-live-card wb-live-home is-${state.stripState.activePanel}`}>
      <div className="wb-live-card-head">
        <span>{state.stripState.activePanel === 'login' ? '登录 / 切换教师账号' : state.stripState.activePanel === 'classControl' ? '课堂连接检查' : '白板端主页'}</span>
        <em>{home.loginState}</em>
      </div>
      <div className="wb-live-teacher-row">
        <div className="wb-live-avatar">{home.teacher.avatar}</div>
        <div>
          <strong>{home.teacher.name} · {home.teacher.subject}</strong>
          <p>{home.classInfo.name} · 当前课节 {home.lesson.title}</p>
        </div>
      </div>
      <div className="wb-live-home-readonly">
        主页只做课前检查和状态确认；不编辑课件源文件，不暴露随堂练答案或教师私有统计。
      </div>
      {state.stripState.activePanel === 'login' && (
        <div className="wb-live-login-form" aria-label="首次登录账号密码">
          <strong>首次登录账号密码</strong>
          <label>
            <span>账号</span>
            <input
              aria-label="教师端账号"
              value={loginForm.account}
              onChange={(event) => actions.updateLoginField('account', event.target.value)}
              placeholder="请输入教师端账号"
            />
          </label>
          <label>
            <span>密码</span>
            <input
              aria-label="教师端密码"
              type="password"
              value={loginForm.password}
              onChange={(event) => actions.updateLoginField('password', event.target.value)}
              placeholder="请输入密码"
            />
          </label>
          <small>首次使用白板时必须输入教师端账号密码；已有账号再走添加/切换。</small>
        </div>
      )}
      <div className="wb-live-home-grid">
        <span>时间 <strong>{home.currentTimeLabel}</strong></span>
        <span>出勤率 <strong>{home.attendanceRate}%</strong></span>
        <span>在线 <strong>{summary.online}</strong></span>
        <span>离线 <strong>{summary.offline}</strong></span>
        <span>异常 <strong>{summary.abnormal}</strong></span>
      </div>
      <div className="wb-live-home-student-grid" aria-label="班级学生连接检查">
        {state.students.map((student) => (
          <span
            key={student.id}
            className={`is-${student.connectionStatus}`}
            title={`${student.name} · ${student.connectionStatus} · ${student.receiptState}`}
          >
            {student.name.slice(0, 1)}
          </span>
        ))}
      </div>
      <div className="wb-live-home-exceptions">
        <strong>异常学生详情</strong>
        {attentionStudents.length ? attentionStudents.map((student) => (
          <span key={student.id}>
            {student.name} · {student.connectionStatus} · {student.deviceType} · {student.lastHeartbeatAt} · {student.messageReceipt.retryable ? '可重试' : '已送达'}
          </span>
        )) : <span>暂无异常，班级连接正常</span>}
      </div>
      <div className="wb-live-schedule">
        <strong>今日课表</strong>
        {home.scheduleToday.map((lesson) => (
          <span key={`${lesson.time}-${lesson.title}`} className={`is-${lesson.status}`}>
            {lesson.time} · {lesson.title} · {lesson.className}
          </span>
        ))}
      </div>
      <div className="wb-live-device-check">
        <button type="button" onClick={() => actions.toggleDevice('network')}>网络 {home.device.network}</button>
        <button type="button" onClick={() => actions.toggleDevice('microphone')}>麦克风 {home.device.microphone}</button>
        <button type="button" onClick={() => actions.toggleDevice('cast')}>投屏 {home.device.cast}</button>
      </div>
      <div className="wb-live-preclass">
        <strong>教师端课前发布</strong>
        <p>{home.preClassNotice.text}</p>
        <small>{home.preClassNotice.from} · {home.preClassNotice.publishedAt}</small>
      </div>
      <div className="wb-live-cloud-summary">
        云空间同步：课件 {home.cloudSummary.courseware} · 作业 {home.cloudSummary.homework} · 课堂记录 {home.cloudSummary.records} · 最新 {home.cloudSummary.latestCourseware}
      </div>
      <div className="wb-live-home-actions">
        <button type="button" onClick={() => actions.loginTeacher(currentAccount.id)}>输入账号密码登录</button>
        <button type="button" onClick={() => actions.addTeacher(switchAccount.id)}>添加账号：{switchAccount.name}</button>
        <button type="button" onClick={() => actions.switchTeacher(switchAccount.id)}>切换到{switchAccount.name}</button>
        <button type="button" onClick={actions.refreshHome}>刷新课表和云空间</button>
        <button type="button" onClick={() => actions.simulateConnections('mixed')}>模拟离线异常</button>
        <button type="button" onClick={() => actions.simulateConnections('current')}>恢复连接正常</button>
        <button type="button" onClick={actions.remindUnconnected}>提醒未连接</button>
        <button type="button" onClick={actions.loadReceipts}>查看消息回执</button>
      </div>
      {reminder && (
        <div className="wb-live-reminder">
          最近提醒：目标 {reminder.targetStudentIds.length} · 成功 {reminder.successCount} · 失败 {reminder.failedCount} · 可重试 {reminder.retryableStudentIds.length}
        </div>
      )}
      {receiptList.receipts.length > 0 && (
        <div className="wb-live-receipts">
          <strong>消息回执列表 · {receiptList.status}</strong>
          <small>共 {receiptList.total} 条 · 失败 {receiptList.unreadFailureCount} 人次</small>
          {receiptList.receipts.slice(0, 3).map((receipt) => (
            <span key={receipt.messageId}>
              {receipt.title} · 目标 {receipt.targetStudentIds.length} · 成功 {receipt.successCount} · 失败 {receipt.failedCount}
            </span>
          ))}
        </div>
      )}
      <div className="wb-live-next-lesson">
        自动切换预留：下一节 {home.nextLesson.title} · {home.nextLesson.startsAt} · {home.nextLesson.className}
      </div>
    </section>
  )
}

function StripRuntimePanel({ state, actions }) {
  if (['login', 'home', 'classControl'].includes(state.stripState.activePanel)) {
    return <HomeRuntimePanel state={state} actions={actions} />
  }

  return (
    <section className="wb-live-card wb-live-strip-panel">
      <div className="wb-live-card-head">
        <span>条形组件：{state.stripState.activePanel}</span>
        <em>{state.stripState.lifecycle}</em>
      </div>
      <p>当前模块已进入运行态状态机；详细功能按后续 Stage 接入，不再回退成静态弹窗。</p>
    </section>
  )
}

function PracticePanel({ state, dispatch, actions, currentPage }) {
  const waiting = state.practiceStage === 'waiting'
  const explain = state.practiceStage === 'explain'
  const canPushFromPage = currentPage.type === 'practice'
  const targetLabel = state.practiceSession?.targetLabel ?? state.selectedTarget.label
  const selectedCount = state.selectedStudentIds.length
  const targetCount = state.practiceSession?.targetCount
    ?? (state.selectedTarget.id === 'selected' ? selectedCount : state.selectedTarget.count)
  const selectedNames = state.students
    .filter((student) => state.selectedStudentIds.includes(student.id))
    .map((student) => student.name)
  const targetStudentNames = state.students
    .filter((student) => state.practiceSession?.targetStudentIds?.includes(student.id))
    .map((student) => student.name)
  const leaderboard = state.practiceProgress.leaderboard?.length
    ? state.practiceProgress.leaderboard
    : (state.practiceProgress.topStudents ?? []).map((name, index) => ({ rank: index + 1, name, status: 'listed' }))
  const lockedTargetSummary = state.practiceSession?.targetType === 'selected'
    ? `指定学生名单已锁定 · ${targetStudentNames.length} 人`
    : state.practiceSession?.targetType === 'random'
      ? `随机名单已锁定 · ${targetStudentNames.length} 人`
      : '全班在线学生'

  return (
    <section className={`wb-live-card wb-live-practice is-${state.practiceStage}`}>
      <div className="wb-live-card-head">
        <span>随堂练链路</span>
        <em>{state.practiceStage === 'idle' ? '未推送' : waiting ? '回收中' : '讲解中'}</em>
      </div>
      {state.practiceStage === 'idle' && !canPushFromPage && (
        <div className="wb-live-practice-unavailable">
          <strong>当前页是课件讲解页</strong>
          <p>白板端只在随堂练互动页显示真实推送入口；请翻到互动页或点击课件页下方的入口。</p>
        </div>
      )}
      {state.practiceStage === 'idle' && canPushFromPage && (
        <>
          <p>题目推送前不展示答案；点击后进入 W01A 回收看板。</p>
          <div className="wb-live-target-note">
            当前目标：{state.selectedTarget.label} · {state.selectedTarget.description}
          </div>
          <div className="wb-live-targets">
            {pushTargets.map((target) => (
              <button
                key={target.id}
                type="button"
                className={state.selectedTarget.id === target.id ? 'is-active' : ''}
                onClick={() => dispatch({ type: 'SET_TARGET', targetId: target.id })}
              >
                {target.label}
                <small>{target.id === 'selected' ? selectedCount : target.count}人</small>
              </button>
            ))}
          </div>
          {state.selectedTarget.id === 'selected' && (
            <div className="wb-live-student-pick" aria-label="指定学生选择">
              {state.students.slice(0, 8).map((student) => (
                <button
                  key={student.id}
                  type="button"
                  className={state.selectedStudentIds.includes(student.id) ? 'is-picked' : ''}
                  onClick={() => dispatch({ type: 'TOGGLE_TARGET_STUDENT', studentId: student.id })}
                >
                  {student.name}
                </button>
              ))}
            </div>
          )}
          <div className="wb-live-target-note">
            名单预览：{state.selectedTarget.id === 'selected'
              ? selectedNames.join('、')
              : state.selectedTarget.id === 'random'
                ? '确认后由系统随机抽取并锁定名单'
                : '全班在线学生'}
          </div>
          <button type="button" onClick={() => actions.requestAction('PUSH_PRACTICE')}>
            推送题目给{state.selectedTarget.label}
          </button>
        </>
      )}
      {waiting && (
        <>
          <div className="wb-live-progress">
            <span>目标 {targetLabel} · {targetCount}人</span>
            <span>倒计时 04:32</span>
            <span>已交 {state.practiceProgress.submitted}/{targetCount}</span>
            <span>待批 {Math.max(targetCount - state.practiceProgress.graded, 0)}</span>
            <span>已自动批阅 {state.practiceProgress.autoGraded ?? state.practiceProgress.graded}</span>
            <span>异常 {state.practiceProgress.exception ?? 0}</span>
            <span>正确率讲解阶段展示</span>
          </div>
          <StudentDots students={state.students} revealCorrect={false} />
          <div className="wb-live-receipts">
            目标 {targetCount} · 回执 {state.practiceSession?.receipt.successCount ?? 0}/{targetCount} · 失败 {state.practiceSession?.receipt.failedCount ?? 0} · 后台继续批阅 · 不提前展示答案
          </div>
          <div className="wb-live-target-note">
            本次名单：{lockedTargetSummary}
          </div>
          <div className="wb-live-top-students is-waiting-leaderboard">
            <strong>前十提交且做对</strong>
            <span>{leaderboard.length ? leaderboard.map((item) => `${item.rank}.${item.name}`).join('、') : '等待 AI 预批阅结果'}</span>
            <small>只显示榜单，不展示正确答案；后续判错会自动移除</small>
          </div>
          <button type="button" onClick={actions.startExplain}>
            开始讲解
          </button>
        </>
      )}
      {explain && (
        <>
          <div className="wb-live-progress">
            <span>后台继续批阅中</span>
            <span>已批 {state.practiceProgress.graded}</span>
            <span>正确率 {state.practiceProgress.correctRate}%</span>
            <span>我听懂了 {mockPractice.feedback.understood}</span>
            <span>再讲一次 {mockPractice.feedback.needAgain}</span>
            <span>案例请求 {mockPractice.feedback.caseRequests}</span>
          </div>
          <QuickReview state={state} actions={actions} />
          <div className="wb-live-top-students">
            <strong>最快且正确榜</strong>
            <span>{leaderboard.length ? leaderboard.map((item) => `${item.rank}.${item.name}`).join('、') : '等待预批阅结果'}</span>
          </div>
          <p>错因：端点实心/空心混淆；典型答案可匿名对比。</p>
          <button type="button" onClick={actions.returnNextPage}>
            回到下一个课件页
          </button>
        </>
      )}
    </section>
  )
}

function VoicePanel({ state, dispatch, actions }) {
  const unsupported = voiceActions.find((command) => command.risk === 'unsupported')

  return (
    <section className={`wb-live-card wb-live-voice ${state.voiceOpen ? 'is-open' : ''}`}>
      <div className="wb-live-card-head">
        <span>语音助手</span>
        <em>{state.voiceOpen ? '长按态' : '待命'}</em>
      </div>
      <button type="button" className="wb-live-voice-orb" onClick={() => dispatch({ type: 'TOGGLE_VOICE' })}>
        <Mic aria-hidden="true" />
        <span>{state.voiceOpen ? '松手停止' : '长按说话'}</span>
      </button>
      <p>{state.voiceTranscript}</p>
      <div className="wb-live-voice-list">
        {voiceActions.map((command) => (
          <button key={command.id} type="button" onClick={() => actions.voiceCommand(command.id)}>
            {command.label}
            <small>{command.risk === 'normal' ? '直执行' : command.risk === 'light' ? '轻确认' : command.risk === 'strong' ? '强确认' : '不执行'}</small>
          </button>
        ))}
      </div>
      {unsupported && (
        <button type="button" className="wb-live-unknown-voice" onClick={() => actions.voiceCommand(unsupported.id)}>
          模拟未命中短语：{unsupported.phrase}
        </button>
      )}
    </section>
  )
}

function RuntimeStatePanel({ state, currentPage }) {
  const objectLayer = state.boardState.objectLayers[currentPage.id] ?? { annotations: [], objects: [], saveState: 'clean' }
  const sourceLayer = state.boardState.sourceLayers[currentPage.id]
  const sampleStudent = state.studentConnectionState.students[0]
  const objectPages = Object.values(state.boardState.objectLayers).filter((layer) => (
    (layer.annotations?.length ?? 0) > 0 || (layer.objects?.length ?? 0) > 0
  )).length
  const envelope = state.mockBoundary.envelope
  return (
    <div className="wb-live-card wb-live-state-snapshot" data-testid="runtime-state-snapshot">
      <div className="wb-live-card-head">
        <span>运行态快照</span>
        <em>{state.mockBoundary.source}</em>
      </div>
      <code>session.mode={state.classroomSession.mode}</code>
      <code>session.teacher={state.classroomSession.teacher.name}; class={state.classroomSession.classInfo.name}</code>
      <code>material.pageId={state.classroomSession.currentMaterial.pageId}</code>
      <code>home.teacher={state.homeState.teacher.name}; active={state.homeState.activeTeacherId}; login={state.homeState.loginState}</code>
      <code>home.loginAccount={state.homeState.loginForm?.account ?? 'none'}; receiptList={state.homeState.receiptList?.status ?? 'idle'}/{state.homeState.receiptList?.total ?? 0}/{state.homeState.receiptList?.unreadFailureCount ?? 0}</code>
      <code>home.lesson={state.homeState.lesson.title}; next={state.homeState.nextLesson.title}</code>
      <code>home.time={state.homeState.currentTimeLabel}; cloud={state.homeState.cloudSummary.latestCourseware}</code>
      <code>home.attendance={state.homeState.attendanceRate}; device={state.homeState.device.network}/{state.homeState.device.microphone}/{state.homeState.device.cast}</code>
      <code>home.notice={state.homeState.preClassNotice.id}; reminder={state.homeState.lastReminderReceipt ? `${state.homeState.lastReminderReceipt.successCount}/${state.homeState.lastReminderReceipt.failedCount}` : 'none'}</code>
      <code>students.online={state.studentConnectionState.summary.online}; abnormal={state.studentConnectionState.summary.abnormal}</code>
      <code>student.sample={sampleStudent.deviceType}/{sampleStudent.lastHeartbeatAt}/{sampleStudent.receiptState}/{sampleStudent.messageReceipt.delivered ? 'delivered' : 'retry'}</code>
      <code>cast.whiteboard={state.castState.whiteboardToStudents}; queue={state.castState.requestQueue.length}; reconnect={state.castState.reconnectHint ?? 'none'}</code>
      <code>strip.panel={state.stripState.activePanel}; edge={state.stripState.edge}; collapsed={String(state.stripState.collapsed)}</code>
      <code>practice.phase={state.practiceStage}; target={state.practiceSession?.targetType ?? state.selectedTarget.id}</code>
      <code>source.readonly={String(sourceLayer?.readonly ?? true)}</code>
      <code>object.annotations={objectLayer.annotations.length}</code>
      <code>object.objects={objectLayer.objects.length}</code>
      <code>board.layers=source:{Object.keys(state.boardState.sourceLayers).length}/object:{Object.keys(state.boardState.objectLayers).length}; objectPages={objectPages}; save={state.boardState.saveState}</code>
      <code>answerVisibility={state.answerVisibility}</code>
      <code>ball.edge={state.floatingBall.edge}; collapsed={String(state.floatingBall.collapsed)}</code>
      <code>tool.primary={state.floatingToolState.primaryTool}; ring={state.floatingToolState.ringLevel}; mutual={String(state.floatingToolState.mutuallyExclusive)}</code>
      <code>transient.drag={state.transientLayer.dragState.phase}/{state.transientLayer.dragState.hoverTarget}</code>
      <code>transient.stack={state.transientLayer.overlayStack.length}; feedback={state.transientLayer.feedbackBanner.kind}; retryable={String(state.transientLayer.feedbackBanner.retryable)}</code>
      <code>mock.envelope={envelope.hasData ? 'data' : 'missing'}/{envelope.hasError ? 'error' : 'missing'}/{envelope.hasMeta ? 'meta' : 'missing'}</code>
      <code>runtime.restore={state.persistenceState.restored ? state.persistenceState.source : 'default'}</code>
      <code>machine={state.interactionStateMachine.currentState}</code>
    </div>
  )
}

function TransientLayerOverlay({ state, dispatch }) {
  const dragRef = useRef(null)
  const captureReady = Boolean(state.captureTask)
  const showCaptureLayer = captureReady && ['ready', 'dragging'].includes(state.captureStatus)
  const hoverTarget = state.transientLayer.dragState.targetType === 'screenshotCard'
    ? state.transientLayer.dragState.hoverTarget
    : 'none'

  function getCaptureTarget(clientX, clientY) {
    const target = document.elementsFromPoint(clientX, clientY)
      .find((node) => node instanceof HTMLElement && node.dataset.captureTarget)
    return target?.dataset.captureTarget ?? 'none'
  }

  function handleCapturePointerDown(event) {
    if (!captureReady || event.button !== 0) return
    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
    }
    event.currentTarget.setPointerCapture?.(event.pointerId)
    dispatch({ type: 'CAPTURE_DRAG_START' })
  }

  function handleCapturePointerMove(event) {
    if (!dragRef.current) return
    dispatch({ type: 'CAPTURE_DRAG_MOVE', targetId: getCaptureTarget(event.clientX, event.clientY) })
  }

  function handleCapturePointerUp(event) {
    if (!dragRef.current) return
    const targetId = getCaptureTarget(event.clientX, event.clientY)
    dragRef.current = null
    dispatch({ type: 'CAPTURE_DRAG_END', targetId })
  }

  return (
    <div className="wb-live-transient-layer" aria-live="polite">
      {showCaptureLayer && (
        <div className={`wb-live-capture-overlay is-${state.captureStatus}`} data-drag-phase={state.transientLayer.dragState.phase}>
          <button
            type="button"
            className={`wb-live-capture-target wb-live-capture-target--delete ${hoverTarget === 'delete' ? 'is-hover' : ''}`}
            data-capture-target="delete"
            onClick={() => dispatch({ type: 'DROP_CAPTURE', result: 'delete' })}
          >
            ←<span>拖至删除区</span><em>左拖删除</em>
          </button>
          <button
            type="button"
            className={`wb-live-capture-target wb-live-capture-target--save ${hoverTarget === 'save' ? 'is-hover' : ''}`}
            data-capture-target="save"
            onClick={() => dispatch({ type: 'DROP_CAPTURE', result: 'save' })}
          >
            →<span>拖至保存区</span><em>右拖保存</em>
          </button>
          <button
            type="button"
            className={`wb-live-capture-target wb-live-capture-target--send ${hoverTarget === 'send' ? 'is-hover' : ''}`}
            data-capture-target="send"
            onClick={() => dispatch({ type: 'DROP_CAPTURE', result: 'send' })}
          >
            ↓<span>拖至发送区</span><em>下拖发送</em>
          </button>
          <div
            className="wb-live-capture-floating-card"
            onPointerDown={handleCapturePointerDown}
            onPointerMove={handleCapturePointerMove}
            onPointerUp={handleCapturePointerUp}
            onPointerCancel={() => { dragRef.current = null }}
          >
            <strong>截图卡</strong>
            <span>{state.captureTask.title}</span>
            <small>{hoverTarget === 'none' ? '拖动到目标区，未命中会回弹' : `已靠近${hoverTarget === 'delete' ? '删除' : hoverTarget === 'save' ? '保存' : '发送'}区`}</small>
          </div>
        </div>
      )}
      {state.selectionActive && (
        <div className="wb-live-selection-menu">
          <strong>智能选区</strong>
          <button type="button">矩形选区</button>
          <button type="button">自由选择</button>
          <button type="button">智能补齐</button>
          <button type="button">回到手动范围</button>
        </div>
      )}
      <div className={`wb-live-feedback-banner is-${state.transientLayer.feedbackBanner.kind}`}>
        <span>{state.transientLayer.feedbackBanner.kind}</span>
        <strong>{state.transientLayer.feedbackBanner.message}</strong>
        {state.transientLayer.feedbackBanner.retryable && <em>可重试</em>}
      </div>
    </div>
  )
}

function FloatingRuntimeBall({ state, dispatch }) {
  const dragRef = useRef(null)
  const ignoreClickRef = useRef(false)
  const ball = state.floatingBall

  function getStageBounds(node) {
    const stage = node.closest('.wb-live-stage')
    const rect = stage?.getBoundingClientRect()
    return rect
      ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
      : { left: 0, top: 0, width: 1180, height: 664 }
  }

  function handlePointerDown(event) {
    if (event.button !== 0) return
    const bounds = getStageBounds(event.currentTarget)
    dragRef.current = {
      bounds,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: event.clientX - bounds.left - ball.x,
      offsetY: event.clientY - bounds.top - ball.y,
      moved: false,
    }
    event.currentTarget.setPointerCapture?.(event.pointerId)
    dispatch({ type: 'BALL_DRAG_START' })
  }

  function handlePointerMove(event) {
    if (!dragRef.current) return
    const distance = Math.hypot(event.clientX - dragRef.current.startX, event.clientY - dragRef.current.startY)
    if (distance < 5 && !dragRef.current.moved) return
    dragRef.current.moved = true
    const x = event.clientX - dragRef.current.bounds.left - dragRef.current.offsetX
    const y = event.clientY - dragRef.current.bounds.top - dragRef.current.offsetY
    dispatch({ type: 'BALL_DRAG_MOVE', x, y, bounds: dragRef.current.bounds })
  }

  function handlePointerUp(event) {
    if (!dragRef.current) return
    const wasMoved = dragRef.current.moved
    const x = event.clientX - dragRef.current.bounds.left - dragRef.current.offsetX
    const y = event.clientY - dragRef.current.bounds.top - dragRef.current.offsetY
    if (wasMoved) {
      ignoreClickRef.current = true
      dispatch({ type: 'BALL_DRAG_END', x, y, bounds: dragRef.current.bounds })
      window.setTimeout(() => { ignoreClickRef.current = false }, 0)
    }
    dragRef.current = null
  }

  function handleClick(event) {
    const bounds = getStageBounds(event.currentTarget)
    if (ignoreClickRef.current) {
      event.preventDefault()
      event.stopPropagation()
      return
    }
    dispatch({ type: 'TOGGLE_BALL', bounds })
  }

  return (
    <div
      className={`wb-live-ball ${state.ballOpen ? 'is-open' : ''} ${ball.collapsed ? 'is-collapsed' : ''} is-edge-${ball.edge} is-${ball.dragPhase}`}
      data-testid="live-floating-ball"
      data-edge={ball.edge}
      data-collapsed={ball.collapsed ? 'true' : 'false'}
      data-drag-phase={ball.dragPhase}
      style={{ left: `${ball.x}px`, top: `${ball.y}px`, right: 'auto', '--ball-size': `${ball.size}px` }}
    >
      <button
        type="button"
        className="wb-live-ball-core"
        onClick={handleClick}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => { dragRef.current = null }}
      >
        AI
      </button>
      <div className="wb-live-ball-ring">
        {runtimeTools.map((tool, index) => {
          const Icon = toolIcon[tool.id] ?? Sparkles
          return (
            <button
              key={tool.id}
              type="button"
              className={`is-${tool.tone} ${state.activeTool === tool.id ? 'is-active' : ''}`}
              style={{ '--i': index }}
              onClick={(event) => dispatch({ type: 'SELECT_TOOL', tool: tool.id, label: tool.label, bounds: getStageBounds(event.currentTarget) })}
            >
              <Icon aria-hidden="true" />
              <span>{tool.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default function LiveWhiteboardView({ onClose }) {
  const { state, dispatch, actions, currentPage, pageLabel } = useWhiteboardRuntime()
  const captureReady = Boolean(state.captureTask)
  const captureStatusLabel = state.captureStatus === 'sent'
    ? '已发送'
    : state.captureStatus === 'saved'
      ? '已保存'
      : captureReady
        ? '待投放'
        : '未激活'
  const canShowAnswer = state.answerVisibility === 'lecturePublic' || state.practiceStage === 'explain' || state.practiceStage === 'finished'
  const currentNote = currentPage.answerNote && !canShowAnswer
    ? currentPage.promptNote
    : (currentPage.answerNote ?? currentPage.note ?? currentPage.promptNote)
  const currentObjectLayer = state.boardState.objectLayers[currentPage.id] ?? { annotations: currentPage.annotations ?? [], objects: [] }

  function handlePageAction(action) {
    if (action === 'PUSH_PRACTICE') actions.requestAction('PUSH_PRACTICE')
    else if (action === 'PUSH_RANDOM') actions.requestAction('PUSH_PRACTICE', 'page-action', { targetType: 'random' })
    else if (action === 'NEXT_PAGE') actions.goPage(state.pageIndex + 1)
    else if (action === 'SYNC_PAGE') actions.goPage(state.pageIndex)
  }

  return (
    <div className="wb-live-stage">
      <header className="wb-live-top">
        <div>
          <span className="wb-live-badge">LIVE · Stage G</span>
          <strong>步步白板运行态</strong>
          <small>静态复刻路由独立保留，本页只承载动态链路演示</small>
        </div>
        <div className="wb-live-status">
          <span>分支 integration/preview</span>
          <span>{state.apiStatus}</span>
          <span>{pageLabel}</span>
        </div>
      </header>

      <aside className="wb-live-strip">
        {runtimeStripPanels.map((panel) => (
          <button
            key={panel.id}
            type="button"
            className={state.stripState.activePanel === panel.id ? 'is-active' : ''}
            onClick={() => dispatch({ type: 'OPEN_STRIP_PANEL', panelId: panel.id })}
          >
            {panel.label}
          </button>
        ))}
      </aside>

      <main className="wb-live-canvas">
        <section className="wb-live-slide">
          <div className="wb-live-slide-head">
            <div>
              <span>{currentPage.subtitle}</span>
              <h2>{currentPage.title}</h2>
            </div>
            <button type="button" onClick={() => dispatch({ type: 'REQUEST_ACTION', action: 'END_CLASS' })}>
              结束授课
            </button>
          </div>
          <div className="wb-live-board-lines">
            {currentPage.body.map((line, index) => (
              <span key={`${currentPage.id}-body-${index}`}>{line}</span>
            ))}
          </div>
          {currentPage.interactionButtons?.length > 0 && (
            <div className="wb-live-page-actions">
              {currentPage.interactionButtons.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`is-${item.kind}`}
                  onClick={() => handlePageAction(item.action)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
          <div className="wb-live-thumbs" aria-label="课件缩略图跳页">
            {state.pages.map((page, index) => (
              <button
                key={page.id}
                type="button"
                className={index === state.pageIndex ? 'is-active' : ''}
                onClick={() => actions.jumpPage(index)}
              >
                <b>{index + 1}</b>
                <span>{page.title.replace('例1：', '').replace('随堂练：', '')}</span>
              </button>
            ))}
          </div>
          <div className={`wb-live-selection ${state.selectionActive ? 'is-active' : ''}`}>
            <span>智能选区：数轴与解集表达</span>
          </div>
          <div className="wb-live-axis">
            <span>-2</span><span>-1</span><span>0</span><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span>
          </div>
          <p className={`wb-live-note ${currentPage.answerNote && !canShowAnswer ? 'is-answer-hidden' : ''}`}>
            {currentNote}
          </p>
          <div className="wb-live-annotations">
            {currentObjectLayer.annotations.map((item, index) => (
              <span key={`${currentPage.id}-annotation-${index}`}>{item}</span>
            ))}
            {currentObjectLayer.objects.map((item) => (
              <span key={item.id}>{item.label ?? item.type}</span>
            ))}
          </div>
        </section>

        <section className={`wb-live-capture ${captureReady ? 'is-ready' : ''}`}>
          <div className="wb-live-card-head">
            <span>截图任务</span>
            <em>{captureStatusLabel}</em>
          </div>
          <div className={`wb-live-capture-card ${captureReady ? '' : 'is-empty'}`}>
            {captureReady
              ? `来源 · ${state.captureTask.title} · ${state.captureTask.capturedAt}`
              : '未生成截图卡 · 请先点悬浮球「截屏」'}
          </div>
          <div className="wb-live-drop-targets">
            <button type="button" disabled={!captureReady} onClick={() => dispatch({ type: 'DROP_CAPTURE', result: 'delete' })}>删除区</button>
            <button type="button" disabled={!captureReady} onClick={() => dispatch({ type: 'DROP_CAPTURE', result: 'save' })}>保存区</button>
            <button type="button" disabled={!captureReady} onClick={() => dispatch({ type: 'DROP_CAPTURE', result: 'send' })}>
              发送区
            </button>
          </div>
          {state.captureStatus === 'sent' && (
            <button type="button" className="wb-live-retry" onClick={() => dispatch({ type: 'RETRY_CAPTURE' })}>
              3 人失败 · 重试发送
            </button>
          )}
        </section>
      </main>

      <footer className="wb-live-bottom">
        <button type="button" onClick={() => actions.goPage(state.pageIndex - 1)}>
          <ChevronLeft aria-hidden="true" /> 上一页
        </button>
        <button type="button" onClick={() => actions.goPage(state.pageIndex + 1)}>
          下一页 <ChevronRight aria-hidden="true" />
        </button>
        <button type="button" onClick={() => dispatch({ type: 'ADD_PAGE' })}>
          <FilePlus2 aria-hidden="true" /> 新增页
        </button>
        <button type="button" onClick={() => dispatch({ type: 'COPY_PAGE' })}>
          <Copy aria-hidden="true" /> 复制页
        </button>
        <button type="button" onClick={() => dispatch({ type: 'REQUEST_ACTION', action: 'CLEAR_PAGE' })}>
          <Eraser aria-hidden="true" /> 清屏
        </button>
        <button type="button" onClick={() => dispatch({ type: 'RESTORE_PAGE' })}>
          <RefreshCcw aria-hidden="true" /> 恢复清屏
        </button>
      </footer>

      <aside className="wb-live-right">
        <StripRuntimePanel state={state} actions={actions} />
        <PracticePanel state={state} dispatch={dispatch} actions={actions} currentPage={currentPage} />
        <VoicePanel state={state} dispatch={dispatch} actions={actions} />
        <div className="wb-live-card wb-live-api">
          <div className="wb-live-card-head">
            <span>Mock API</span>
            <em>驱动中</em>
          </div>
          {state.apiLog.map((line, index) => (
            <code key={`${index}-${line}`}>{line}</code>
          ))}
        </div>
        <RuntimeStatePanel state={state} currentPage={currentPage} />
        <div className="wb-live-toast">
          <CheckCircle2 aria-hidden="true" />
          <span>{state.toast}</span>
        </div>
      </aside>

      <FloatingRuntimeBall state={state} dispatch={dispatch} />
      <TransientLayerOverlay state={state} dispatch={dispatch} />
      <ConfirmDialog confirmation={state.confirmation} actions={actions} />

      <button type="button" className="wb-live-close" aria-label="关闭运行态提示" onClick={onClose}>
        <X aria-hidden="true" />
      </button>
    </div>
  )
}
