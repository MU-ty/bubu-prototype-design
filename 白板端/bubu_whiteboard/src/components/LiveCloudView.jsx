import { useState, useEffect, useCallback } from 'react'
import { Loader2, AlertCircle, Cloud, LogOut } from 'lucide-react'
import StagePlayer from './StagePlayer.jsx'
import SideStrip from './SideStrip.jsx'
import CloudSpacePopover from './CloudSpacePopover.jsx'
import { whiteboardApi, getToken, getUser } from '../services/whiteboardApi.js'

const TONES = ['indigo', 'emerald', 'amber', 'sky', 'rose', 'violet']

function fmtDate(iso) {
  if (!iso) return ''
  try {
    const d = new Date(iso)
    const p = (n) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
  } catch {
    return iso
  }
}

function mapCourse(item, i) {
  return {
    id: item.id,
    title: item.title,
    meta: `${item.subject || '数学'} · 共 ${item.pageCount ?? 0} 页${item.hasInteraction ? ' · 含随堂练' : ''}`,
    updated: fmtDate(item.updatedAt),
    tone: TONES[i % TONES.length],
    type: 'courseware',
    readonly: false,
    allowedActions: ['present', 'open'],
    isHomework: false,
    isRecord: false,
    thumbnailUrl: item.thumbnailUrl,
  }
}

export default function LiveCloudView() {
  const [authed, setAuthed] = useState(() => !!getToken())
  const [user, setUser] = useState(() => getUser())
  const [account, setAccount] = useState('wangsy')
  const [password, setPassword] = useState('bubu123')
  const [authBusy, setAuthBusy] = useState(false)
  const [authErr, setAuthErr] = useState('')

  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [showCloud, setShowCloud] = useState(true)
  const [deck, setDeck] = useState(null)
  const [opening, setOpening] = useState(false)

  const fetchList = useCallback(async (q = '') => {
    setLoading(true)
    setError('')
    try {
      const items = await whiteboardApi.listCoursewares(q)
      setCourses(items.map(mapCourse))
    } catch (e) {
      setError(e.message || '加载云空间失败')
      if (e.status === 401) {
        whiteboardApi.logout()
        setAuthed(false)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (authed) fetchList('')
  }, [authed, fetchList])

  const doLogin = async (e) => {
    e.preventDefault()
    if (authBusy) return
    setAuthBusy(true)
    setAuthErr('')
    try {
      const u = await whiteboardApi.login(account, password)
      setUser(u)
      setAuthed(true)
    } catch (err) {
      setAuthErr(err.message || '登录失败')
    } finally {
      setAuthBusy(false)
    }
  }

  const doLogout = () => {
    whiteboardApi.logout()
    setAuthed(false)
    setUser(null)
    setCourses([])
    setDeck(null)
    setShowCloud(true)
  }

  const openCourseware = async ({ resource }) => {
    if (!resource?.id) return
    setOpening(true)
    setError('')
    try {
      const cw = await whiteboardApi.getCourseware(resource.id)
      const pages = (cw.pages || []).map((p) => ({
        dataUrl: whiteboardApi.mediaUrl(p.imageUrl),
        w: p.width,
        h: p.height,
        interaction: p.interaction,
      }))
      setDeck({ name: cw.title, pageCount: pages.length, pages })
      setShowCloud(false)
    } catch (e) {
      setError(e.message || '打开课件失败')
    } finally {
      setOpening(false)
    }
  }

  if (!authed) {
    return (
      <div style={loginWrap}>
        <form onSubmit={doLogin} style={loginCard}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
            <span style={loginLogo}><Cloud size={20} /></span>
            <strong style={{ fontSize: 18, color: '#1f2937' }}>步步白板 · 云空间登录</strong>
          </div>
          <label style={loginField}>
            <span style={loginLabel}>手机号 / 账号</span>
            <input value={account} onChange={(e) => setAccount(e.target.value)} style={loginInput} placeholder="教师账号" autoFocus />
          </label>
          <label style={loginField}>
            <span style={loginLabel}>密码</span>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} style={loginInput} placeholder="密码" />
          </label>
          {authErr ? (
            <div style={{ display: 'flex', gap: 6, color: '#ef4444', fontSize: 12, marginBottom: 10 }}>
              <AlertCircle size={14} /> {authErr}
            </div>
          ) : null}
          <button type="submit" disabled={authBusy} style={{ ...loginBtn, opacity: authBusy ? 0.6 : 1 }}>
            {authBusy ? '登录中…' : '登录并进入云空间'}
          </button>
          <div style={{ marginTop: 12, fontSize: 11, color: '#9ca3af', textAlign: 'center' }}>
            演示账号 wangsy / bubu123 · 后端 {whiteboardApi.getBase()}
          </div>
        </form>
      </div>
    )
  }

  const cloudData = {
    tabs: [
      { id: 'courseware', label: '课件', count: courses.length },
      { id: 'homework', label: '作业', count: 0 },
      { id: 'record', label: '课堂记录', count: 0 },
    ],
    courses,
    filters: [
      { label: '学科', value: '数学' },
      { label: '年级', value: '五年级' },
    ],
    storage: { used: '—', total: '20 GB', percent: 0, courseFiles: `${courses.length} 个`, resFiles: '0 个' },
    footerNote: '真后端 · 教师云空间课件（白板端只读放映）',
    backendSearch: { endpointContract: 'GET /whiteboard/cloud/resources', query, count: courses.length },
  }
  const cloudUi = { source: 'runtime', activeTab: 'courseware', query }
  const cloudCallbacks = {
    onClose: () => setShowCloud(false),
    onTabChange: () => {},
    onQueryChange: (v) => setQuery(v),
    onSearch: () => fetchList(query),
    onReset: () => { setQuery(''); fetchList('') },
    onOpenResource: () => {},
    onPresentResource: () => {},
    onSaveAnnotationCopy: () => {},
    onRejectEdit: () => {},
  }

  return (
    <StagePlayer externalDeck={deck}>
      <SideStrip
        docked
        activeId={showCloud ? 'cloud' : null}
        callbacks={{ onItemClick: (item) => { if (item.id === 'cloud') setShowCloud((v) => !v) } }}
      />

      <button type="button" onClick={doLogout} title="退出登录" style={logoutFab}>
        <LogOut size={16} /> {user?.name || '退出'}
      </button>

      {showCloud ? (
        <CloudSpacePopover
          data={cloudData}
          uiState={cloudUi}
          callbacks={cloudCallbacks}
          onOpenCourseware={openCourseware}
        />
      ) : null}

      {(loading || opening) ? (
        <div style={busyOverlay}>
          <Loader2 size={22} className="wb-spin" style={{ animation: 'spin 1s linear infinite' }} />
          <span style={{ marginLeft: 8 }}>{opening ? '正在打开课件…' : '正在从云空间加载…'}</span>
        </div>
      ) : null}

      {error ? (
        <div style={errorToast}>
          <AlertCircle size={15} /> {error}
        </div>
      ) : null}
    </StagePlayer>
  )
}

const loginWrap = {
  position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
  background: 'linear-gradient(135deg,#eef2ff,#f8fafc)',
}
const loginCard = {
  width: 360, background: '#fff', borderRadius: 16, padding: 28,
  boxShadow: '0 18px 48px rgba(15,23,42,0.18)', border: '1px solid #eef2f7',
}
const loginLogo = {
  width: 36, height: 36, borderRadius: 10, background: '#4f46e5', color: '#fff',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
}
const loginField = { display: 'block', marginBottom: 14 }
const loginLabel = { display: 'block', fontSize: 12, color: '#64748b', marginBottom: 6 }
const loginInput = {
  width: '100%', height: 40, padding: '0 12px', borderRadius: 10, border: '1px solid #e2e8f0',
  fontSize: 14, outline: 'none', boxSizing: 'border-box',
}
const loginBtn = {
  width: '100%', height: 44, borderRadius: 10, border: 'none', cursor: 'pointer',
  background: '#4f46e5', color: '#fff', fontSize: 15, fontWeight: 600,
}
const logoutFab = {
  position: 'absolute', top: 14, right: 18, zIndex: 40, display: 'flex', alignItems: 'center', gap: 6,
  height: 34, padding: '0 12px', borderRadius: 999, border: '1px solid #e2e8f0', cursor: 'pointer',
  background: 'rgba(255,255,255,0.92)', color: '#475569', fontSize: 13,
}
const busyOverlay = {
  position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', zIndex: 50,
  display: 'flex', alignItems: 'center', padding: '12px 20px', borderRadius: 12,
  background: 'rgba(15,23,42,0.82)', color: '#fff', fontSize: 14,
}
const errorToast = {
  position: 'absolute', bottom: 90, left: '50%', transform: 'translateX(-50%)', zIndex: 50,
  display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderRadius: 10,
  background: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca', fontSize: 13, maxWidth: '70%',
}
