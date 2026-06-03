import { useEffect, useMemo, useReducer } from 'react'
import { confirmCopy, mockPractice, pushTargets, runtimePages, runtimeStudents, voiceActions } from '../data/whiteboardRuntime.js'
import { whiteboardMockApi } from '../services/whiteboardMockApi.js'

const initialCourseware = whiteboardMockApi.getCourseware('cw-math-inequality')

const initialState = {
  pages: initialCourseware.pages,
  pageIndex: 0,
  apiStatus: 'courseware loaded',
  apiLog: [`GET /api/whiteboard/courseware/${initialCourseware.coursewareId} → ${initialCourseware.pages.length} pages`],
  activeTool: 'pen',
  ballOpen: false,
  captureStatus: 'idle',
  captureTask: null,
  savedCaptures: [],
  selectionActive: false,
  clearedPage: null,
  confirmation: null,
  selectedTarget: pushTargets[0],
  selectedStudentIds: runtimeStudents.slice(0, 4).map((student) => student.id),
  practiceSession: null,
  students: runtimeStudents,
  practiceStage: 'idle',
  practiceProgress: {
    submitted: 0,
    graded: 0,
    correctRate: 0,
    topStudents: [],
  },
  voiceOpen: false,
  voiceListening: false,
  voiceMode: 'idle',
  voiceTranscript: '长按控制笔说话，松手执行',
  randomPick: null,
  toast: '运行态已就绪：静态复刻路由保持独立',
}

function makeConfirmation(action, source = 'manual', payload = {}) {
  return confirmCopy[action] ? { action, source, payload, ...confirmCopy[action] } : null
}

function isPracticePage(state) {
  return state.pages[state.pageIndex]?.type === 'practice'
}

function applyAction(state, action, payload = {}) {
  switch (action) {
    case 'NEXT_PAGE':
      return {
        ...state,
        pageIndex: Math.min(state.pageIndex + 1, state.pages.length - 1),
        apiStatus: 'page synced',
        apiLog: [`POST /api/whiteboard/courseware/cw-math-inequality/page → ${state.pages[Math.min(state.pageIndex + 1, state.pages.length - 1)].id}`, ...state.apiLog].slice(0, 4),
        toast: '已切到下一页，并同步学生端页码',
      }
    case 'PREV_PAGE':
      return {
        ...state,
        pageIndex: Math.max(state.pageIndex - 1, 0),
        apiStatus: 'page synced',
        apiLog: [`POST /api/whiteboard/courseware/cw-math-inequality/page → ${state.pages[Math.max(state.pageIndex - 1, 0)].id}`, ...state.apiLog].slice(0, 4),
        toast: '已切到上一页，并同步学生端页码',
      }
    case 'SEND_CAPTURE':
      return {
        ...state,
        captureStatus: 'sent',
        toast: '截图已发送：39 人收到，3 人失败，可重试',
      }
    case 'SEND_CAPTURE_RESULT': {
      const receipt = payload.receipt ?? { successCount: 38, failedCount: 4 }
      return {
        ...state,
        confirmation: null,
        captureStatus: 'sent',
        captureTask: payload.task ? { ...payload.task, result: 'sent' } : state.captureTask,
        apiStatus: 'capture sent',
        apiLog: [`POST /api/whiteboard/courseware/cw-math-inequality/interaction → send_capture 成功${receipt.successCount}/失败${receipt.failedCount}`, ...state.apiLog].slice(0, 4),
        toast: `截图已发送：${receipt.successCount} 人收到，${receipt.failedCount} 人失败，可重试`,
      }
    }
    case 'PUSH_PRACTICE':
      const targetCount = state.selectedTarget?.count ?? mockPractice.total
      const failedCount = Math.min(state.selectedTarget?.id === 'all' ? 3 : 1, targetCount)
      return {
        ...state,
        practiceSession: {
          sessionId: 'practice-live-001',
          targetType: state.selectedTarget.id,
          targetLabel: state.selectedTarget.label,
          targetCount,
          receipt: {
            successCount: targetCount - failedCount,
            failedCount,
          },
        },
        practiceStage: 'waiting',
        pageIndex: Math.min(1, state.pages.length - 1),
        practiceProgress: {
          submitted: Math.min(mockPractice.submitted, targetCount),
          graded: Math.min(mockPractice.graded, targetCount),
          correctRate: mockPractice.correctRate,
        },
        apiStatus: 'practice collecting',
        apiLog: [`POST /api/whiteboard/practice/push → ${state.selectedTarget.label} ${targetCount}人`, ...state.apiLog].slice(0, 4),
        toast: `随堂练已推送给${state.selectedTarget.label}，开始回收与预批改`,
      }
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
      return {
        ...state,
        confirmation: null,
        practiceSession: session,
        practiceStage: 'waiting',
        pageIndex: Math.min(1, state.pages.length - 1),
        students: progress.students ?? state.students,
        practiceProgress: {
          submitted: Math.min(progress.submitted, session.targetCount),
          graded: Math.min(progress.graded, session.targetCount),
          correctRate: progress.correctRate,
          topStudents: progress.topStudents ?? [],
        },
        apiStatus: 'practice collecting',
        apiLog: [`POST /api/whiteboard/practice/push → ${session.targetLabel} ${session.targetCount}人，成功${session.receipt.successCount}/失败${session.receipt.failedCount}`, ...state.apiLog].slice(0, 4),
        toast: `随堂练已推送给${session.targetLabel}，回执 ${session.receipt.successCount}/${session.targetCount}`,
      }
    }
    case 'CLEAR_PAGE':
      return {
        ...state,
        clearedPage: {
          pageId: state.pages[state.pageIndex].id,
          pageIndex: state.pageIndex,
          snapshot: state.pages[state.pageIndex],
        },
        pages: state.pages.map((page, index) => (
          index === state.pageIndex ? { ...page, annotations: ['当前页已清空，可恢复'] } : page
        )),
        toast: '当前页上层批注已清空，底层课件保持只读',
      }
    case 'END_CLASS':
      return {
        ...state,
        toast: '已进入结束授课事务：保存板书、停止投屏、同步记录',
      }
    case 'END_CAST':
      return {
        ...state,
        apiStatus: 'cast ending',
        apiLog: ['POST /api/whiteboard/cast/end → 等待断开学生投屏回执', ...state.apiLog].slice(0, 4),
        toast: '正在结束投屏并等待学生端回执',
      }
    case 'RANDOM_STUDENT': {
      const onlineStudents = state.students.filter((student) => student.status !== 'offline')
      const pick = onlineStudents[(state.apiLog.length + state.pageIndex) % onlineStudents.length] ?? state.students[0]
      return {
        ...state,
        randomPick: pick,
        apiStatus: 'random student picked',
        apiLog: [`POST /api/whiteboard/classroom/random-student → ${pick.name}`, ...state.apiLog].slice(0, 4),
        toast: `随机点名：${pick.name}`,
      }
    }
    default:
      return state
  }
}

function reducer(state, event) {
  switch (event.type) {
    case 'TOGGLE_BALL':
      return { ...state, ballOpen: !state.ballOpen }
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
      return {
        ...state,
        activeTool: event.tool,
        ballOpen: false,
        selectionActive: event.tool === 'select',
        captureStatus: event.tool === 'capture' ? 'ready' : 'idle',
        captureTask: nextCaptureTask,
        toast: event.tool === 'undo' ? '已撤销上一笔操作，可恢复' : `已切换到「${event.label}」`,
      }
    case 'REQUEST_ACTION':
      if (event.action === 'PUSH_PRACTICE' && !isPracticePage(state)) {
        return {
          ...state,
          confirmation: null,
          voiceListening: false,
          voiceMode: event.source?.startsWith?.('voice:') ? 'idle' : state.voiceMode,
          voiceTranscript: event.phrase ?? state.voiceTranscript,
          toast: '当前页不是随堂练互动页，已阻止推题操作',
        }
      }
      if (event.action === 'SEND_CAPTURE' && !state.captureTask) {
        return {
          ...state,
          confirmation: null,
          toast: '还没有截图任务：请先点悬浮球「截屏」生成截图卡',
        }
      }
      return {
        ...state,
        confirmation: makeConfirmation(event.action, event.source, event.payload),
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
        ...applyAction(state, state.confirmation.action),
        confirmation: null,
        voiceMode: 'executing',
      }
    case 'CANCEL_CONFIRM':
      return {
        ...state,
        confirmation: null,
        toast: '已取消操作，没有影响全班状态',
      }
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
      return {
        ...state,
        pages: [...state.pages, nextPage],
        pageIndex: state.pages.length,
        toast: '已新增白板页',
      }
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
      return {
        ...state,
        pages,
        pageIndex: state.pageIndex + 1,
        toast: '已复制当前页',
      }
    }
    case 'RESTORE_PAGE':
      if (!state.clearedPage) return { ...state, toast: '没有可恢复的清屏记录' }
      const restoreIndex = state.pages.findIndex((page) => page.id === state.clearedPage.pageId)
      if (restoreIndex < 0) return { ...state, clearedPage: null, toast: '原清屏页不存在，已取消恢复' }
      return {
        ...state,
        pages: state.pages.map((page, index) => (index === restoreIndex ? state.clearedPage.snapshot : page)),
        pageIndex: restoreIndex,
        clearedPage: null,
        toast: '已恢复原页面的清屏前批注层',
      }
    case 'START_EXPLAIN':
      return {
        ...state,
        practiceStage: 'explain',
        pageIndex: Math.min(2, state.pages.length - 1),
        apiStatus: 'practice explaining',
        apiLog: ['POST /api/whiteboard/practice/practice-live-001/phase → explaining；后台继续批阅', ...state.apiLog].slice(0, 4),
        toast: '进入批阅后讲解页，后台继续批阅未完成学生',
      }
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
      return {
        ...state,
        pageIndex: nextIndex >= 0 ? nextIndex : Math.min(state.pageIndex + 1, state.pages.length - 1),
        practiceStage: 'idle',
        practiceSession: null,
        apiStatus: 'practice finished',
        apiLog: [`POST /api/whiteboard/practice/${event.sessionId ?? 'practice-live-001'}/finish-explaining → ${nextPage?.id ?? 'nextCoursewarePage'}`, ...state.apiLog].slice(0, 4),
        toast: '讲解已结束，已按 mock finish 回到课件页',
      }
    }
    case 'TOGGLE_VOICE':
      return {
        ...state,
        voiceOpen: !state.voiceOpen,
        voiceListening: !state.voiceOpen,
        voiceMode: !state.voiceOpen ? 'listening' : 'idle',
        voiceTranscript: !state.voiceOpen ? '正在听：请说出固定动作命令' : '长按控制笔说话，松手执行',
      }
    case 'VOICE_COMMAND': {
      const command = event.parsedCommand ?? voiceActions.find((item) => item.id === event.commandId)
      if (!command) return state
      const commandPayload = command.command?.payload ?? command.payload ?? {}
      if (command.risk === 'unsupported') {
        return {
          ...state,
          voiceListening: false,
          voiceMode: 'idle',
          voiceTranscript: `识别：“${command.phrase}” · 不支持的固定动作`,
          apiStatus: 'voice unsupported',
          apiLog: [`POST /api/voice/parse-command → ${event.parsedLabel ?? 'unsupported'}，不执行任何动作`, ...state.apiLog].slice(0, 4),
          toast: '该语音命令不在固定动作表内，未执行任何操作',
        }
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
        return reducer(state, { type: 'REQUEST_ACTION', action: 'SEND_CAPTURE', source: 'capture-drop' })
      }
      if (event.result === 'save') {
        return {
          ...state,
          captureStatus: 'saved',
          savedCaptures: [...state.savedCaptures, { ...state.captureTask, result: 'saved' }],
          toast: `截图已保存：${state.captureTask.title}`,
        }
      }
      return {
        ...state,
        captureStatus: 'idle',
        captureTask: null,
        toast: '截图已删除，没有发送给学生',
      }
    }
    case 'RETRY_CAPTURE':
      return {
        ...state,
        captureStatus: 'sent',
        toast: '已重试失败回执：3 名学生重新发送中',
      }
    case 'JUMP_PAGE': {
      const nextIndex = Math.max(0, Math.min(event.pageIndex, state.pages.length - 1))
      return {
        ...state,
        pageIndex: nextIndex,
        apiStatus: 'thumbnail page synced',
        apiLog: [`POST /api/whiteboard/courseware/cw-math-inequality/page → thumbnail ${state.pages[nextIndex].id}`, ...state.apiLog].slice(0, 4),
        toast: `已通过缩略图跳到第 ${nextIndex + 1} 页`,
      }
    }
    case 'JUMP_PAGE_RESULT': {
      const nextIndex = Math.max(0, Math.min(event.pageIndex, state.pages.length - 1))
      const receipt = event.result?.receipt
      const receiptText = receipt ? `，同步成功${receipt.successCount}/失败${receipt.failedCount}` : ''
      return {
        ...state,
        pageIndex: nextIndex,
        apiStatus: 'thumbnail page synced',
        apiLog: [`POST /api/whiteboard/courseware/cw-math-inequality/page → ${state.pages[nextIndex].id}${receiptText}`, ...state.apiLog].slice(0, 4),
        toast: `已通过缩略图跳到第 ${nextIndex + 1} 页${receiptText}`,
      }
    }
    case 'SET_TARGET': {
      const target = pushTargets.find((item) => item.id === event.targetId) ?? pushTargets[0]
      return {
        ...state,
        selectedTarget: target,
        toast: `推送范围已切换为${target.label}：${target.description}`,
      }
    }
    case 'TOGGLE_TARGET_STUDENT': {
      const exists = state.selectedStudentIds.includes(event.studentId)
      const selectedStudentIds = exists
        ? state.selectedStudentIds.filter((studentId) => studentId !== event.studentId)
        : [...state.selectedStudentIds, event.studentId]
      return {
        ...state,
        selectedStudentIds: selectedStudentIds.length ? selectedStudentIds : [event.studentId],
        toast: `指定学生已更新：${selectedStudentIds.length || 1} 人`,
      }
    }
    case 'PRACTICE_PROGRESS_RESULT': {
      const progress = event.progress
      if (!progress) return state
      return {
        ...state,
        students: progress.students ?? state.students,
        practiceProgress: {
          submitted: Math.min(progress.submitted, state.practiceSession?.targetCount ?? progress.total),
          graded: Math.min(progress.graded, state.practiceSession?.targetCount ?? progress.total),
          correctRate: progress.correctRate,
          topStudents: progress.topStudents ?? state.practiceProgress.topStudents ?? [],
        },
        apiStatus: state.practiceStage === 'explain' ? 'background grading polling' : 'practice progress polling',
        apiLog: [`GET /api/whiteboard/practice/${progress.sessionId}/progress → 已交${progress.submitted}/已批${progress.graded}/正确率${progress.correctRate}%`, ...state.apiLog].slice(0, 4),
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
      return {
        ...state,
        students: nextStudents,
        practiceProgress: {
          ...state.practiceProgress,
          graded,
          correctRate: graded === 0 ? 0 : Math.round((correct / graded) * 100),
        },
        apiStatus: 'student reviewed',
        apiLog: [`POST /api/whiteboard/practice/practice-live-001/review → ${event.studentId}:${appliedReview}`, ...state.apiLog].slice(0, 4),
        toast: `已快速批阅 ${event.studentId}：${appliedReview}`,
      }
    }
    case 'API_BUSY':
      return {
        ...state,
        apiStatus: event.message,
        toast: event.message,
      }
    default:
      return state
  }
}

export function useWhiteboardRuntime() {
  const [state, dispatch] = useReducer(reducer, initialState)

  useEffect(() => {
    if (!state.practiceSession || !['waiting', 'explain'].includes(state.practiceStage)) return undefined
    const refreshProgress = () => {
      const progress = whiteboardMockApi.getPracticeProgress(state.practiceSession.sessionId)
      dispatch({ type: 'PRACTICE_PROGRESS_RESULT', progress })
    }
    refreshProgress()
    const timer = window.setInterval(refreshProgress, 2600)
    return () => window.clearInterval(timer)
  }, [state.practiceSession?.sessionId, state.practiceStage])

  const actions = useMemo(() => ({
    dispatch,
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
          dispatch({ type: 'API_BUSY', message: '正在调用 practice/push mock API' })
          const targetType = state.confirmation?.payload?.targetType ?? state.selectedTarget.id
          const session = whiteboardMockApi.pushPractice({
            targetType,
            targetStudentIds: targetType === 'selected' ? state.selectedStudentIds : undefined,
          })
          const progress = whiteboardMockApi.getPracticeProgress(session.sessionId)
          dispatch({ type: 'PUSH_PRACTICE_RESULT', session, progress })
          return
        }
        if (action === 'SEND_CAPTURE') {
          if (!state.captureTask) {
            dispatch({ type: 'API_BUSY', message: '没有截图任务，已阻止发送' })
            return
          }
          dispatch({ type: 'API_BUSY', message: '正在调用 interaction/send_capture mock API' })
          const result = whiteboardMockApi.sendCapture({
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
      dispatch({ type: 'API_BUSY', message: '正在同步课件页码 mock API' })
      const result = whiteboardMockApi.setCoursewarePage('cw-math-inequality', state.pages[pageIndex]?.id ?? state.pages[0].id)
      dispatch({ type: 'JUMP_PAGE_RESULT', pageIndex, result })
    },
    goPage(pageIndex) {
      const nextIndex = Math.max(0, Math.min(pageIndex, state.pages.length - 1))
      dispatch({ type: 'API_BUSY', message: '正在同步课件页码 mock API' })
      const result = whiteboardMockApi.setCoursewarePage('cw-math-inequality', state.pages[nextIndex]?.id ?? state.pages[0].id)
      dispatch({ type: 'JUMP_PAGE_RESULT', pageIndex: nextIndex, result })
    },
    reviewStudent(studentId, review) {
      dispatch({ type: 'API_BUSY', message: '正在提交快速批阅 mock API' })
      const result = whiteboardMockApi.reviewStudent(state.practiceSession?.sessionId ?? 'practice-live-001', studentId, review)
      dispatch({ type: 'REVIEW_STUDENT', studentId, review, result })
    },
    startExplain() {
      dispatch({ type: 'API_BUSY', message: '正在切换讲解阶段 mock API' })
      const result = whiteboardMockApi.setPracticePhase(state.practiceSession?.sessionId ?? 'practice-live-001', 'explaining')
      dispatch({ type: 'START_EXPLAIN' })
      if (result.backgroundGradingContinues) {
        dispatch({ type: 'API_BUSY', message: '讲解已提前开始，后台继续批阅未完成学生' })
      }
    },
    returnNextPage() {
      dispatch({ type: 'API_BUSY', message: '正在结束讲解并返回课件 mock API' })
      const sessionId = state.practiceSession?.sessionId ?? 'practice-live-001'
      const result = whiteboardMockApi.finishExplaining(sessionId)
      dispatch({ type: 'RETURN_NEXT_PAGE_RESULT', result, sessionId })
    },
    voiceCommand(commandId) {
      const command = voiceActions.find((item) => item.id === commandId)
      if (!command) return
      dispatch({ type: 'API_BUSY', message: '正在解析语音命令 mock API' })
      const parsed = whiteboardMockApi.parseVoiceCommand(command.phrase)
      dispatch({ type: 'VOICE_COMMAND', commandId: parsed.id ?? commandId, parsedCommand: parsed, parsedLabel: parsed.label })
    },
  }), [state])

  return useMemo(() => ({
    state,
    dispatch,
    api: whiteboardMockApi,
    actions,
    currentPage: state.pages[state.pageIndex],
    pageLabel: `${state.pageIndex + 1} / ${state.pages.length}`,
  }), [actions, state])
}
