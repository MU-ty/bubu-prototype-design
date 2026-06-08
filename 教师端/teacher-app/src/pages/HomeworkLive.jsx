import { useEffect, useState, useCallback } from 'react'
import {
  Plus, Search, Trash2, X, FileText, ClipboardCheck, Sparkles,
  ChevronLeft, Loader2, CheckCircle2, RefreshCw, Send, AlertCircle,
} from 'lucide-react'
import api from '../lib/api.js'

const STATUS_META = {
  draft: { label: '草稿', cls: 'bg-slate-100 text-slate-600' },
  published_reviewing: { label: '待批阅', cls: 'bg-amber-100 text-amber-700' },
  review_pending: { label: '待讲评', cls: 'bg-violet-100 text-violet-700' },
  closed: { label: '已结束', cls: 'bg-slate-100 text-slate-500' },
}
const QUESTION_TYPES = ['', '选择题', '判断题', '填空题', '计算题', '解答题', '应用题']

export default function HomeworkLive() {
  const [view, setView] = useState('list') // list | compose | detail
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')

  const [homeworks, setHomeworks] = useState([])
  const [classes, setClasses] = useState([])
  const [detailId, setDetailId] = useState(null)

  const showToast = (m) => { setToast(m); setTimeout(() => setToast(''), 2200) }

  const loadList = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const [hw, cls] = await Promise.all([api.listHomeworks(), api.listClasses()])
      setHomeworks(hw.items || [])
      setClasses(cls || [])
    } catch (e) {
      setError(e.message || '加载失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadList() }, [loadList])

  if (view === 'compose') {
    return <Compose classes={classes} onBack={() => setView('list')} onDone={(msg) => { showToast(msg); setView('list'); loadList() }} />
  }
  if (view === 'detail') {
    return <Detail homeworkId={detailId} onBack={() => { setView('list'); loadList() }} onToast={showToast} />
  }

  return (
    <div className="p-6">
      <div className="flex items-center gap-3 mb-4">
        <button onClick={() => setView('compose')} className="btn-primary h-9"><Plus className="w-4 h-4" /> 新建作业</button>
        <span className="text-xs text-slate-400">真后端 · {api.base}</span>
        <button onClick={loadList} className="ml-auto w-9 h-9 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-500 hover:bg-slate-50" title="刷新">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {error && <div className="mb-3 flex items-center gap-2 text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-lg px-3 py-2"><AlertCircle className="w-4 h-4" /> {error}</div>}

      <div className="card overflow-hidden">
        {loading ? (
          <div className="py-20 flex items-center justify-center text-slate-400"><Loader2 className="w-5 h-5 animate-spin mr-2" /> 加载中…</div>
        ) : homeworks.length === 0 ? (
          <div className="py-16 text-center text-slate-400 text-sm">暂无作业，点击「新建作业」从题库选题并发布。</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-slate-500 border-b border-slate-100">
                <th className="text-left py-3 px-5 font-normal">作业名称</th>
                <th className="text-left py-3 font-normal">班级</th>
                <th className="text-left py-3 font-normal">题量</th>
                <th className="text-left py-3 font-normal">提交 / 批阅</th>
                <th className="text-left py-3 font-normal">状态</th>
                <th className="text-right py-3 pr-5 font-normal">操作</th>
              </tr>
            </thead>
            <tbody>
              {homeworks.map((h) => {
                const meta = STATUS_META[h.status] || { label: h.status, cls: 'bg-slate-100 text-slate-600' }
                return (
                  <tr key={h.id} className="border-b border-slate-50 hover:bg-slate-50/40">
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-2"><FileText className="w-4 h-4 text-brand-500" /><span className="text-slate-800">{h.name}</span></div>
                    </td>
                    <td className="text-slate-600">{h.className}</td>
                    <td className="text-slate-600">{h.questionCount} 题</td>
                    <td className="text-slate-600 text-xs">{h.submitCount}/{h.studentCount} · 已批 {h.reviewedCount}</td>
                    <td><span className={`pill ${meta.cls}`}>{meta.label}</span></td>
                    <td className="text-right pr-5">
                      <div className="flex items-center justify-end gap-3 text-xs">
                        {h.status === 'draft' ? (
                          <button onClick={() => openDetail(h.id)} className="text-brand-600 hover:underline">选题/发布</button>
                        ) : (
                          <button onClick={() => openDetail(h.id)} className="text-brand-600 font-medium hover:underline flex items-center gap-1"><ClipboardCheck className="w-3.5 h-3.5" /> 批阅/详情</button>
                        )}
                        {h.status === 'draft' && (
                          <button onClick={() => removeHw(h.id)} className="text-slate-400 hover:text-rose-500"><Trash2 className="w-3.5 h-3.5" /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {toast && <div className="fixed left-1/2 top-16 z-[60] -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-sm text-white shadow-lg">✓ {toast}</div>}
    </div>
  )

  function openDetail(id) { setDetailId(id); setView('detail') }
  async function removeHw(id) {
    try { await api.deleteHomework(id); showToast('草稿已删除'); loadList() }
    catch (e) { showToast(e.message || '删除失败') }
  }
}

// --- compose view: create + pick questions + publish ---
function Compose({ classes, onBack, onDone }) {
  const [name, setName] = useState('小数除法巩固练习')
  const [classId, setClassId] = useState('')
  const [keyword, setKeyword] = useState('')
  const [type, setType] = useState('')
  const [page, setPage] = useState(1)
  const [bank, setBank] = useState({ items: [], total: 0 })
  const [selected, setSelected] = useState({}) // id -> q
  const [busy, setBusy] = useState(false)
  const [loadingBank, setLoadingBank] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { if (classes.length && !classId) setClassId(classes[0].id) }, [classes, classId])

  const search = useCallback(async (p = 1) => {
    setLoadingBank(true); setError('')
    try {
      const res = await api.listQuestions({ page: p, pageSize: 10, keyword: keyword || undefined, type: type || undefined })
      setBank({ items: res.items || [], total: res.total || 0 })
      setPage(p)
    } catch (e) { setError(e.message || '题库加载失败') }
    finally { setLoadingBank(false) }
  }, [keyword, type])

  useEffect(() => { search(1) }, []) // eslint-disable-line

  const toggle = (q) => setSelected((prev) => {
    const next = { ...prev }
    if (next[q.id]) delete next[q.id]; else next[q.id] = q
    return next
  })

  const selectedList = Object.values(selected)
  const totalScore = selectedList.reduce((s, q) => s + (Number(q.score) || 0), 0)

  async function persist(publish) {
    if (!name.trim()) { setError('请填写作业名称'); return }
    if (!classId) { setError('请选择班级'); return }
    if (selectedList.length === 0) { setError('请至少选择一道题'); return }
    setBusy(true); setError('')
    try {
      const created = await api.createHomework({ name: name.trim(), classId })
      await api.setHomeworkQuestions(created.id, selectedList.map((q) => q.id))
      if (publish) {
        await api.publishHomework(created.id)
        onDone('已发布作业，已为班级学生创建作答')
      } else {
        onDone('草稿已保存')
      }
    } catch (e) { setError(e.message || '保存失败'); setBusy(false) }
  }

  const pageCount = Math.max(1, Math.ceil(bank.total / 10))

  return (
    <div className="p-6">
      <div className="flex items-center gap-3 mb-4">
        <button onClick={onBack} className="w-9 h-9 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-500 hover:bg-slate-50"><ChevronLeft className="w-4 h-4" /></button>
        <div className="text-base font-semibold text-slate-800">新建作业（真后端）</div>
        <div className="ml-auto flex items-center gap-2 text-sm">
          <span className="text-slate-500">已选 <b className="text-brand-600">{selectedList.length}</b> 题 · {totalScore} 分</span>
          <button onClick={() => persist(false)} disabled={busy} className="btn-ghost h-9 px-4 disabled:opacity-40">保存草稿</button>
          <button onClick={() => persist(true)} disabled={busy} className="btn-primary h-9 px-4 disabled:opacity-40">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} 发布作业
          </button>
        </div>
      </div>

      {error && <div className="mb-3 flex items-center gap-2 text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-lg px-3 py-2"><AlertCircle className="w-4 h-4" /> {error}</div>}

      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2 card p-4">
          <div className="flex items-center gap-2 mb-3">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={keyword} onChange={(e) => setKeyword(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && search(1)} className="input pl-8 w-full" placeholder="搜索题干关键词，回车搜索" />
            </div>
            <select value={type} onChange={(e) => { setType(e.target.value) }} className="input w-32">
              {QUESTION_TYPES.map((t) => <option key={t} value={t}>{t || '全部题型'}</option>)}
            </select>
            <button onClick={() => search(1)} className="btn-primary h-9 px-4">搜索</button>
          </div>
          {loadingBank ? (
            <div className="py-16 flex items-center justify-center text-slate-400"><Loader2 className="w-5 h-5 animate-spin mr-2" /> 题库加载中…</div>
          ) : bank.items.length === 0 ? (
            <div className="py-16 text-center text-slate-400 text-sm">没有匹配的题目</div>
          ) : (
            <div className="space-y-2">
              {bank.items.map((q) => {
                const on = !!selected[q.id]
                return (
                  <button key={q.id} onClick={() => toggle(q)} className={`w-full text-left border rounded-lg p-3 transition ${on ? 'border-brand-400 bg-brand-50' : 'border-slate-100 hover:border-brand-200'}`}>
                    <div className="flex items-start gap-2">
                      <span className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center text-white text-[10px] ${on ? 'bg-brand-500' : 'bg-slate-200'}`}>{on ? '✓' : ''}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm text-slate-800">{q.content}</div>
                        <div className="flex flex-wrap gap-2 mt-1.5">
                          <span className="pill bg-slate-100 text-slate-500">{q.type}</span>
                          {q.knowledgePoint && <span className="pill bg-slate-100 text-slate-500">{q.knowledgePoint}</span>}
                          <span className="pill bg-slate-100 text-slate-500">{q.score || 0} 分</span>
                        </div>
                      </div>
                    </div>
                  </button>
                )
              })}
              <div className="flex items-center justify-between pt-2 text-sm">
                <span className="text-slate-400">共 {bank.total} 题</span>
                <div className="flex items-center gap-1">
                  <button onClick={() => search(Math.max(1, page - 1))} disabled={page <= 1} className="w-8 h-8 rounded-md text-slate-500 hover:bg-slate-100 disabled:opacity-30">‹</button>
                  <span className="text-slate-500 text-xs px-2">{page}/{pageCount}</span>
                  <button onClick={() => search(Math.min(pageCount, page + 1))} disabled={page >= pageCount} className="w-8 h-8 rounded-md text-slate-500 hover:bg-slate-100 disabled:opacity-30">›</button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="card p-4">
          <div className="text-sm text-slate-600 mb-1.5"><span className="text-rose-500">*</span> 作业名称</div>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={50} className="input w-full mb-4" placeholder="请输入作业名称" />
          <div className="text-sm text-slate-600 mb-1.5"><span className="text-rose-500">*</span> 发布班级</div>
          <select value={classId} onChange={(e) => setClassId(e.target.value)} className="input w-full mb-4">
            {classes.length === 0 && <option value="">（无任教班级）</option>}
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.studentCount}人</option>)}
          </select>
          <div className="text-sm text-slate-600 mb-2">已选题目（{selectedList.length}）</div>
          <div className="space-y-2 max-h-[40vh] overflow-y-auto">
            {selectedList.length === 0 ? (
              <div className="text-xs text-slate-400 py-6 text-center border border-dashed border-slate-200 rounded-lg">从左侧题库点击选题</div>
            ) : selectedList.map((q, i) => (
              <div key={q.id} className="flex items-start gap-2 border border-slate-100 rounded-lg p-2">
                <span className="text-xs text-slate-400 mt-0.5">{i + 1}.</span>
                <div className="flex-1 min-w-0 text-xs text-slate-700 truncate">{q.content}</div>
                <button onClick={() => toggle(q)} className="text-slate-300 hover:text-rose-500"><X className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// --- detail view: submissions + AI batch grade + error analysis ---
function Detail({ homeworkId, onBack, onToast }) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [hw, setHw] = useState(null)
  const [subs, setSubs] = useState([])
  const [grading, setGrading] = useState(false)
  const [analysis, setAnalysis] = useState(null)

  const load = useCallback(async () => {
    setLoading(true); setError('')
    try {
      const [detail, submissions] = await Promise.all([
        api.getHomework(homeworkId),
        api.listHomeworkSubmissions(homeworkId),
      ])
      setHw(detail)
      setSubs(submissions || [])
    } catch (e) { setError(e.message || '加载失败') }
    finally { setLoading(false) }
  }, [homeworkId])

  useEffect(() => { load() }, [load])

  async function runBatch() {
    setGrading(true)
    try {
      const res = await api.batchAutoGrade(homeworkId)
      onToast(`AI 已批阅 ${res.graded} 份`)
      await load()
    } catch (e) { onToast(e.message || 'AI 批阅失败') }
    finally { setGrading(false) }
  }

  async function loadAnalysis() {
    try { setAnalysis(await api.getHomeworkErrorAnalysis(homeworkId)) }
    catch (e) { onToast(e.message || '错因分析失败') }
  }

  const submitted = subs.filter((s) => s.submittedAt).length
  const reviewed = subs.filter((s) => s.status === 'reviewed').length

  return (
    <div className="p-6">
      <div className="flex items-center gap-3 mb-4">
        <button onClick={onBack} className="w-9 h-9 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-500 hover:bg-slate-50"><ChevronLeft className="w-4 h-4" /></button>
        <div>
          <div className="text-base font-semibold text-slate-800">{hw?.name || '作业详情'}</div>
          <div className="text-xs text-slate-400">{hw?.className} · {hw?.questions?.length || 0} 题 · 提交 {submitted} · 已批 {reviewed}</div>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={loadAnalysis} className="btn-ghost h-9 px-4"><Sparkles className="w-4 h-4" /> 错因分析</button>
          <button onClick={runBatch} disabled={grading} className="btn-primary h-9 px-4 disabled:opacity-40">
            {grading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} AI 批阅全部
          </button>
        </div>
      </div>

      {error && <div className="mb-3 flex items-center gap-2 text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-lg px-3 py-2"><AlertCircle className="w-4 h-4" /> {error}</div>}

      {analysis && (
        <div className="card p-4 mb-4">
          <div className="text-sm font-semibold text-slate-700 mb-3">错因分析 · 平均正确率 {analysis.correctRate}%</div>
          <div className="space-y-2">
            {(analysis.byQuestion || []).map((q) => (
              <div key={q.no} className="flex items-center gap-3 text-xs">
                <span className="text-slate-400 w-8">#{q.no}</span>
                <span className="flex-1 truncate text-slate-600">{q.stem}</span>
                <div className="w-40 h-1.5 bg-slate-100 rounded-full overflow-hidden"><div className={`h-full ${q.accuracy >= 80 ? 'bg-emerald-500' : q.accuracy >= 60 ? 'bg-amber-500' : 'bg-rose-500'}`} style={{ width: `${q.accuracy}%` }} /></div>
                <span className="text-slate-500 w-10 text-right">{q.accuracy}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card overflow-hidden">
        {loading ? (
          <div className="py-20 flex items-center justify-center text-slate-400"><Loader2 className="w-5 h-5 animate-spin mr-2" /> 加载中…</div>
        ) : subs.length === 0 ? (
          <div className="py-16 text-center text-slate-400 text-sm">尚无学生记录（发布后会为班级学生创建作答）。</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-slate-500 border-b border-slate-100">
                <th className="text-left py-3 px-5 font-normal">学生</th>
                <th className="text-left py-3 font-normal">状态</th>
                <th className="text-left py-3 font-normal">得分</th>
                <th className="text-left py-3 font-normal">提交时间</th>
              </tr>
            </thead>
            <tbody>
              {subs.map((s) => (
                <tr key={s.submissionId} className="border-b border-slate-50 hover:bg-slate-50/40">
                  <td className="py-3 px-5 text-slate-800">{s.studentName}</td>
                  <td><span className={`pill ${s.status === 'reviewed' ? 'bg-emerald-100 text-emerald-700' : s.status === 'submitted' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-500'}`}>{statusLabel(s.status)}</span></td>
                  <td className="text-slate-700">{s.totalScore != null ? s.totalScore : '—'}</td>
                  <td className="text-slate-400 text-xs">{s.submittedAt ? new Date(s.submittedAt).toLocaleString('zh-CN') : '未提交'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

function statusLabel(s) {
  return { draft: '未作答', submitted: '待批阅', reviewed: '已批阅', needs_review: '需复核' }[s] || s
}
