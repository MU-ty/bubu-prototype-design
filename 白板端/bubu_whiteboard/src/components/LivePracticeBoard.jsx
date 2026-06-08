import { useState, useEffect, useRef, useCallback } from 'react'
import { Send, RefreshCcw, CheckCircle2, XCircle, Megaphone, Loader2, AlertCircle, Cloud } from 'lucide-react'
import { whiteboardApi, getToken, getUser } from '../services/whiteboardApi.js'

const DEMO_QUESTION = {
  stem: '计算 3.6 ÷ 0.4，请写出竖式过程与最终答案。',
  type: '解答题',
  score: 10,
  subject: '数学',
  knowledgePoint: '小数除法',
}

export default function LivePracticeBoard() {
  const [authed, setAuthed] = useState(() => !!getToken())
  const [user, setUser] = useState(() => getUser())
  const [account, setAccount] = useState('wangsy')
  const [password, setPassword] = useState('bubu123')
  const [authBusy, setAuthBusy] = useState(false)

  const [sessionId, setSessionId] = useState(null)
  const [practiceId, setPracticeId] = useState(null)
  const [progress, setProgress] = useState(null)
  const [stem, setStem] = useState(DEMO_QUESTION.stem)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [wsState, setWsState] = useState('disconnected')

  const wsRef = useRef(null)
  const pollRef = useRef(null)
  const practiceIdRef = useRef(null)
  practiceIdRef.current = practiceId

  const refreshProgress = useCallback(async (pid) => {
    const id = pid || practiceIdRef.current
    if (!id) return
    try {
      const data = await whiteboardApi.getPracticeProgress(id)
      setProgress(data)
    } catch (e) {
      setError(e.message || '加载批阅进度失败')
    }
  }, [])

  const connectWs = useCallback((sid) => {
    if (!sid) return
    try {
      wsRef.current?.close()
    } catch {}
    const ws = new WebSocket(whiteboardApi.wsUrl(sid))
    wsRef.current = ws
    ws.onopen = () => setWsState('connected')
    ws.onclose = () => setWsState('disconnected')
    ws.onerror = () => setWsState('error')
    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data)
        if (msg.type === 'practice_submission_graded' && msg.practiceSessionId === practiceIdRef.current) {
          refreshProgress(msg.practiceSessionId)
        }
      } catch {}
    }
  }, [refreshProgress])

  const enter = useCallback(async () => {
    setError('')
    try {
      const sess = await whiteboardApi.getCurrentSession()
      setSessionId(sess.sessionId)
      connectWs(sess.sessionId)
    } catch (e) {
      setError(e.message || '获取课堂会话失败')
      if (e.status === 401) { whiteboardApi.logout(); setAuthed(false) }
    }
  }, [connectWs])

  useEffect(() => {
    if (authed) enter()
    return () => {
      try { wsRef.current?.close() } catch {}
      if (pollRef.current) clearInterval(pollRef.current)
    }
  }, [authed, enter])

  // 推送后轮询批阅进度（WS 之外的兜底）
  useEffect(() => {
    if (!practiceId) return
    refreshProgress(practiceId)
    pollRef.current = setInterval(() => refreshProgress(practiceId), 3500)
    return () => { if (pollRef.current) clearInterval(pollRef.current) }
  }, [practiceId, refreshProgress])

  const doLogin = async (e) => {
    e.preventDefault()
    if (authBusy) return
    setAuthBusy(true); setError('')
    try {
      const u = await whiteboardApi.login(account, password)
      setUser(u); setAuthed(true)
    } catch (err) {
      setError(err.message || '登录失败')
    } finally {
      setAuthBusy(false)
    }
  }

  const pushPractice = async () => {
    setBusy(true); setError('')
    try {
      const res = await whiteboardApi.pushPracticeLive({
        targetMode: 'all',
        questions: [{ ...DEMO_QUESTION, stem }],
      })
      setPracticeId(res.sessionId)
      setProgress(null)
    } catch (e) {
      setError(e.message || '推送失败')
    } finally {
      setBusy(false)
    }
  }

  const review = async (studentId, isCorrect) => {
    try {
      await whiteboardApi.reviewPractice(practiceId, { studentId, isCorrect })
      refreshProgress(practiceId)
    } catch (e) {
      setError(e.message || '批阅失败')
    }
  }

  const lecture = async (studentId) => {
    try {
      await whiteboardApi.lecturePractice(practiceId, { studentId, phase: 'explaining' })
    } catch (e) {
      setError(e.message || '讲解触发失败')
    }
  }

  if (!authed) {
    return (
      <div style={S.loginWrap}>
        <form onSubmit={doLogin} style={S.loginCard}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <span style={S.logo}><Cloud size={20} /></span>
            <strong style={{ fontSize: 18, color: '#1f2937' }}>白板端 · 随堂练看板登录</strong>
          </div>
          <input value={account} onChange={(e) => setAccount(e.target.value)} placeholder="教师账号" style={S.input} />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="密码" style={S.input} />
          {error ? <div style={S.errLine}><AlertCircle size={14} /> {error}</div> : null}
          <button type="submit" disabled={authBusy} style={{ ...S.primaryBtn, opacity: authBusy ? 0.6 : 1 }}>
            {authBusy ? '登录中…' : '登录并进入课堂'}
          </button>
          <div style={{ marginTop: 10, fontSize: 11, color: '#9ca3af', textAlign: 'center' }}>
            演示账号 wangsy / bubu123 · 后端 {whiteboardApi.getBase()}
          </div>
        </form>
      </div>
    )
  }

  const subs = progress?.submissions || []

  return (
    <div style={S.page}>
      <header style={S.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <strong style={{ fontSize: 18, color: '#0f172a' }}>随堂练实时批阅看板</strong>
          <span style={S.badge(wsState === 'connected' ? '#16a34a' : '#94a3b8')}>
            {wsState === 'connected' ? '实时通道已连接' : '通道未连接'}
          </span>
          <span style={{ fontSize: 12, color: '#64748b' }}>{user?.name || ''} · 会话 {sessionId ? sessionId.slice(0, 8) : '—'}</span>
        </div>
        <button type="button" onClick={() => refreshProgress(practiceId)} style={S.ghostBtn} disabled={!practiceId}>
          <RefreshCcw size={15} /> 刷新
        </button>
      </header>

      <section style={S.pushCard}>
        <div style={{ fontSize: 13, fontWeight: 700, color: '#334155', marginBottom: 8 }}>推送题目（全班）</div>
        <textarea value={stem} onChange={(e) => setStem(e.target.value)} rows={2} style={S.textarea} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10 }}>
          <button type="button" onClick={pushPractice} disabled={busy} style={S.primaryBtn}>
            {busy ? <Loader2 size={16} className="wb-spin" /> : <Send size={16} />} 推送随堂练
          </button>
          {practiceId ? (
            <button type="button" onClick={() => lecture(null)} style={S.lectureBtn}>
              <Megaphone size={16} /> 开始讲解
            </button>
          ) : null}
          {error ? <span style={S.errLine}><AlertCircle size={14} /> {error}</span> : null}
        </div>
      </section>

      {practiceId ? (
        <>
          <section style={S.statsRow}>
            <Stat label="已交" value={progress?.submitted ?? 0} color="#2563eb" />
            <Stat label="已批" value={progress?.graded ?? 0} color="#7c3aed" />
            <Stat label="正确" value={progress?.correct ?? 0} color="#16a34a" />
            <Stat label="正确率" value={`${progress?.correctRate ?? 0}%`} color="#f59e0b" />
          </section>

          <section style={S.grid}>
            {subs.length === 0 ? (
              <div style={S.empty}>等待学生作答提交…（学生端 ?page=live 提交后将实时出现在这里）</div>
            ) : (
              subs.map((s) => (
                <article key={s.studentId} style={S.studentCard}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <strong style={{ fontSize: 14, color: '#0f172a' }}>{s.studentName || s.studentId.slice(0, 6)}</strong>
                    <span style={S.scorePill(s.isCorrect)}>
                      {s.isCorrect === true ? <CheckCircle2 size={13} /> : s.isCorrect === false ? <XCircle size={13} /> : null}
                      {s.score != null ? `${s.score} 分` : '待批'}
                    </span>
                  </div>
                  {s.mediaUrls && s.mediaUrls[0] ? (
                    <img src={whiteboardApi.mediaUrl(s.mediaUrls[0])} alt="作答" style={S.answerImg} />
                  ) : (
                    <div style={S.noImg}>无手写图</div>
                  )}
                  {s.feedback ? <div style={S.feedback}>AI：{s.feedback}</div> : null}
                  {s.errorTags && s.errorTags.length ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                      {s.errorTags.map((t) => <span key={t} style={S.tag}>{t}</span>)}
                    </div>
                  ) : null}
                  <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                    <button type="button" onClick={() => review(s.studentId, true)} style={S.okBtn}>判对</button>
                    <button type="button" onClick={() => review(s.studentId, false)} style={S.noBtn}>判错</button>
                    <button type="button" onClick={() => lecture(s.studentId)} style={S.caseBtn}>讲解此例</button>
                  </div>
                </article>
              ))
            )}
          </section>
        </>
      ) : (
        <div style={S.empty}>点击「推送随堂练」开始一次课堂作答回收与 AI 批阅。</div>
      )}
    </div>
  )
}

function Stat({ label, value, color }) {
  return (
    <div style={S.stat}>
      <div style={{ fontSize: 22, fontWeight: 800, color }}>{value}</div>
      <div style={{ fontSize: 12, color: '#64748b' }}>{label}</div>
    </div>
  )
}

const S = {
  page: { position: 'absolute', inset: 0, overflow: 'auto', background: '#f1f5f9', padding: 20, boxSizing: 'border-box' },
  header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  badge: (c) => ({ fontSize: 11, color: '#fff', background: c, padding: '2px 8px', borderRadius: 999 }),
  pushCard: { background: '#fff', borderRadius: 14, padding: 16, border: '1px solid #e2e8f0', marginBottom: 14 },
  textarea: { width: '100%', boxSizing: 'border-box', borderRadius: 10, border: '1px solid #e2e8f0', padding: 10, fontSize: 14, resize: 'vertical' },
  statsRow: { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 14 },
  stat: { background: '#fff', borderRadius: 12, padding: '14px 10px', textAlign: 'center', border: '1px solid #e2e8f0' },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))', gap: 12 },
  studentCard: { background: '#fff', borderRadius: 12, padding: 12, border: '1px solid #e2e8f0' },
  scorePill: (ok) => ({ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 700, padding: '2px 8px', borderRadius: 999, color: ok === true ? '#16a34a' : ok === false ? '#dc2626' : '#64748b', background: ok === true ? '#dcfce7' : ok === false ? '#fee2e2' : '#f1f5f9' }),
  answerImg: { width: '100%', height: 120, objectFit: 'contain', background: '#f8fafc', borderRadius: 8, marginTop: 8, border: '1px solid #eef2f7' },
  noImg: { height: 120, marginTop: 8, borderRadius: 8, background: '#f8fafc', border: '1px dashed #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: 12 },
  feedback: { marginTop: 8, fontSize: 12.5, color: '#475569', lineHeight: 1.4 },
  tag: { fontSize: 11, color: '#b91c1c', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 6, padding: '1px 6px' },
  okBtn: { flex: 1, padding: '6px 0', borderRadius: 8, border: '1px solid #bbf7d0', background: '#f0fdf4', color: '#16a34a', cursor: 'pointer', fontSize: 12 },
  noBtn: { flex: 1, padding: '6px 0', borderRadius: 8, border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', cursor: 'pointer', fontSize: 12 },
  caseBtn: { flex: 1, padding: '6px 0', borderRadius: 8, border: '1px solid #c7d2fe', background: '#eef2ff', color: '#4f46e5', cursor: 'pointer', fontSize: 12 },
  empty: { background: '#fff', borderRadius: 12, padding: 28, textAlign: 'center', color: '#94a3b8', border: '1px dashed #e2e8f0' },
  primaryBtn: { display: 'inline-flex', alignItems: 'center', gap: 6, height: 38, padding: '0 16px', borderRadius: 10, border: 'none', background: '#4f46e5', color: '#fff', fontSize: 14, fontWeight: 600, cursor: 'pointer' },
  lectureBtn: { display: 'inline-flex', alignItems: 'center', gap: 6, height: 38, padding: '0 14px', borderRadius: 10, border: '1px solid #fde68a', background: '#fffbeb', color: '#b45309', fontSize: 14, cursor: 'pointer' },
  ghostBtn: { display: 'inline-flex', alignItems: 'center', gap: 6, height: 34, padding: '0 12px', borderRadius: 8, border: '1px solid #e2e8f0', background: '#fff', color: '#475569', fontSize: 13, cursor: 'pointer' },
  errLine: { display: 'inline-flex', alignItems: 'center', gap: 6, color: '#dc2626', fontSize: 12 },
  loginWrap: { position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg,#eef2ff,#f8fafc)' },
  loginCard: { width: 360, background: '#fff', borderRadius: 16, padding: 28, boxShadow: '0 18px 48px rgba(15,23,42,0.18)', border: '1px solid #eef2f7' },
  logo: { width: 36, height: 36, borderRadius: 10, background: '#4f46e5', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  input: { width: '100%', boxSizing: 'border-box', height: 40, padding: '0 12px', borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 14, outline: 'none', marginBottom: 12 },
}
