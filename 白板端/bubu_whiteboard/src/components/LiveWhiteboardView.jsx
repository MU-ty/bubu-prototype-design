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
import { mockPractice, pushTargets, runtimeTools, voiceActions } from '../data/whiteboardRuntime.js'
import { useWhiteboardRuntime } from '../hooks/useWhiteboardRuntime.js'

const toolIcon = {
  pen: Wand2,
  eraser: Eraser,
  capture: Send,
  select: MousePointer2,
  more: Sparkles,
  undo: RefreshCcw,
}

function StudentDots({ students }) {
  return (
    <div className="wb-live-dots" aria-label="学生回收状态">
      {students.map((student) => (
        <span
          key={student.id}
          className={`wb-live-dot is-${student.status} is-${student.review} ${student.correct ? 'is-correct' : ''}`}
          title={`${student.name} · ${student.status} · ${student.review}`}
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
            <span>已交 {state.practiceProgress.submitted}/{targetCount}</span>
            <span>已批 {state.practiceProgress.graded}</span>
            <span>正确率讲解阶段展示</span>
          </div>
          <StudentDots students={state.students} />
          <div className="wb-live-receipts">
            目标 {targetCount} · 回执 {state.practiceSession?.receipt.successCount ?? 0}/{targetCount} · 失败 {state.practiceSession?.receipt.failedCount ?? 0} · 后台继续批阅 · 不提前展示答案
          </div>
          <div className="wb-live-target-note">
            本次名单：{lockedTargetSummary}
          </div>
          <div className="wb-live-top-students is-hidden-until-explain">
            <strong>最快且正确榜暂不公布</strong>
            <span>回收阶段只显示提交/批阅进度，正确性结果进入讲解页后展示</span>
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
            <span>{state.practiceProgress.topStudents?.join('、') || '等待预批阅结果'}</span>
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

function FloatingRuntimeBall({ state, dispatch }) {
  return (
    <div className={`wb-live-ball ${state.ballOpen ? 'is-open' : ''}`}>
      <button type="button" className="wb-live-ball-core" onClick={() => dispatch({ type: 'TOGGLE_BALL' })}>
        AI
      </button>
      <div className="wb-live-ball-ring">
        {runtimeTools.map((tool, index) => {
          const Icon = toolIcon[tool.id]
          return (
            <button
              key={tool.id}
              type="button"
              className={`is-${tool.tone} ${state.activeTool === tool.id ? 'is-active' : ''}`}
              style={{ '--i': index }}
              onClick={() => dispatch({ type: 'SELECT_TOOL', tool: tool.id, label: tool.label })}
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
  const canShowAnswer = currentPage.type === 'explain' || state.practiceStage === 'explain' || state.practiceStage === 'finished'
  const currentNote = currentPage.answerNote && !canShowAnswer
    ? currentPage.promptNote
    : (currentPage.answerNote ?? currentPage.note ?? currentPage.promptNote)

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
        {['主页', '云空间', '课本', '课堂', '白板', '分屏'].map((label) => (
          <button key={label} type="button" className={label === '白板' ? 'is-active' : ''}>
            {label}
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
            {currentPage.annotations.map((item, index) => (
              <span key={`${currentPage.id}-annotation-${index}`}>{item}</span>
            ))}
          </div>
        </section>

        <section className={`wb-live-capture ${captureReady ? 'is-ready' : ''}`}>
          <div className="wb-live-card-head">
            <span>截图任务</span>
            <em>{state.captureStatus === 'sent' ? '已发送' : captureReady ? '待投放' : '未激活'}</em>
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
        <div className="wb-live-toast">
          <CheckCircle2 aria-hidden="true" />
          <span>{state.toast}</span>
        </div>
      </aside>

      <FloatingRuntimeBall state={state} dispatch={dispatch} />
      <ConfirmDialog confirmation={state.confirmation} actions={actions} />

      <button type="button" className="wb-live-close" aria-label="关闭运行态提示" onClick={onClose}>
        <X aria-hidden="true" />
      </button>
    </div>
  )
}
