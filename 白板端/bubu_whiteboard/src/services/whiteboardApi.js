/**
 * Real API adapter — used when VITE_USE_API=true; shares JWT with teacher app.
 */
import { apiFetch, getToken, loginTeacher as authLogin } from '../lib/api.js'
import { whiteboardMockApi as syncMockApi } from './whiteboardMockApi.js'

function wrap(data, endpoint) {
  return {
    ...data,
    data,
    error: null,
    meta: { endpoint, source: 'api', timestamp: new Date().toISOString() },
  }
}

async function teacherProfileFromMe() {
  const me = await apiFetch('/api/v1/me')
  const cls = me.classes?.[0]
  const teacher = {
    id: me.id,
    name: me.name,
    account: me.account,
    subject: cls?.subject || '数学',
  }
  const classInfo = cls
    ? { id: cls.id, name: cls.name, label: cls.name }
    : { id: 'class', name: '班级', label: '班级' }
  return { teacher, classInfo, me }
}

export const whiteboardRealApi = {
  ...syncMockApi,

  loginTeacher({ account, password }) {
    const run = async () => {
      if (!getToken()) {
        if (!account || !password) throw new Error('请输入账号和密码')
        await authLogin(account, password)
      }
      const { teacher, classInfo } = await teacherProfileFromMe()
      return wrap(
        {
          teacher,
          classInfo,
          authToken: getToken(),
          lesson: { title: '进行中课程' },
          scheduleToday: [],
          cloudSummary: { usedGb: 0, totalGb: 10 },
          preClassNotice: { from: '教师端', text: '已连接后端' },
          device: {},
        },
        'POST /api/whiteboard/teachers/login',
      )
    }
    return run()
  },

  listCloudResources({ teacherId, tab = 'courseware', query = '' }) {
    return apiFetch(
      `/api/whiteboard/cloud/resources?teacherId=${teacherId}&tab=${tab}&q=${encodeURIComponent(query || '')}`,
    ).then((data) => wrap({ items: data.items || [], tab, query }, 'GET /api/whiteboard/cloud/resources'))
  },

  getStudentConnections(classId, scenario = 'current') {
    return apiFetch('/api/whiteboard/sessions/current/students').then((data) =>
      wrap({ students: data.students || [], scenario }, 'GET /api/whiteboard/sessions/current/students'),
    )
  },

  setCoursewarePage(coursewareId, pageIdOrNo) {
    const pageNo = typeof pageIdOrNo === 'number'
      ? pageIdOrNo
      : parseInt(String(pageIdOrNo).replace(/\D/g, ''), 10) || 1
    return apiFetch(`/api/whiteboard/courseware/${coursewareId}/page`, {
      method: 'POST',
      body: JSON.stringify({ pageNo }),
    }).then((data) => wrap(data, `POST /api/whiteboard/courseware/${coursewareId}/page`))
  },

  pushPractice(payload = {}) {
    return apiFetch('/api/whiteboard/practices/live/push', {
      method: 'POST',
      body: JSON.stringify({
        targetMode: payload.targetMode ?? payload.targetType ?? 'all',
        targetStudentIds: payload.targetStudentIds,
        questions: payload.questions,
      }),
    }).then((data) => wrap(data, 'POST /api/whiteboard/practices/live/push'))
  },

  getPracticeProgress(sessionId) {
    return apiFetch(`/api/whiteboard/practices/${sessionId}/progress`).then((data) =>
      wrap(data, `GET /api/whiteboard/practices/${sessionId}/progress`),
    )
  },

  openCloudResource({ resourceId }) {
    return apiFetch(`/api/whiteboard/courseware/${resourceId}`).then((data) =>
      wrap(
        {
          resource: { ...data, type: 'courseware', id: data.id ?? resourceId },
          courseware: data,
          allowed: true,
        },
        `POST /api/whiteboard/cloud/resources/${resourceId}/open`,
      ),
    )
  },

  getClassroomSession() {
    return apiFetch('/api/whiteboard/sessions/current')
  },
}

export function getWhiteboardApi() {
  return import.meta.env.VITE_USE_API === 'true' ? whiteboardRealApi : syncMockApi
}

export default getWhiteboardApi()
