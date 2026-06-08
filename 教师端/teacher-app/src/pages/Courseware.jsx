import { useState, useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Plus, Upload, FileText, Search, RotateCcw, Grid3x3, List,
  Edit3, Eye, Send, Copy, Trash2, CheckCircle2, X,
  ChevronRight, ChevronLeft, Loader2, Play
} from 'lucide-react'
import { api } from '../lib/api.js'
import CoursewarePlayer from '../components/CoursewarePlayer.jsx'

const items = []

export default function Courseware() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [playId, setPlayId] = useState(null)
  const refresh = () => {
    setLoading(true)
    setLoadError('')
    api.listCoursewares()
      .then((res) => setRows(res.items || []))
      .catch((e) => setLoadError(e.message || '加载课件失败'))
      .finally(() => setLoading(false))
  }
  useEffect(() => { refresh() }, [])
  const [keyword, setKeyword] = useState('')
  const [view, setView] = useState('grid')
  const [sortOrder, setSortOrder] = useState('timeDesc')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [selected, setSelected] = useState(new Set())

  const filtered = useMemo(() => {
    let result = [...rows]
    if (keyword.trim()) {
      const kw = keyword.trim()
      result = result.filter(it => it.title.includes(kw) || it.tags?.some(tag => tag.includes(kw)))
    }
    result.sort((a, b) => {
      const tA = new Date(a.updatedAt).getTime()
      const tB = new Date(b.updatedAt).getTime()
      if (sortOrder === 'timeAsc') return tA - tB
      if (sortOrder === 'pagesDesc') return b.pageCount - a.pageCount
      if (sortOrder === 'pagesAsc') return a.pageCount - b.pageCount
      return tB - tA
    })
    return result
  }, [keyword, sortOrder, rows])

  const toggleSel = (i) => {
    const ns = new Set(selected)
    ns.has(i) ? ns.delete(i) : ns.add(i)
    setSelected(ns)
  }

  const clearSel = () => setSelected(new Set())
  const reset = () => {
    setKeyword('')
    setSortOrder('timeDesc')
  }

  return (
    <div className={`p-6 gap-5 h-full ${sidebarOpen ? 'grid grid-cols-[1fr_280px]' : 'relative'}`}>
      {playId && <CoursewarePlayer coursewareId={playId} onClose={() => setPlayId(null)} />}
      <div className="flex flex-col min-w-0 min-h-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          <div className="flex gap-3">
            <Link to="/editor" className="btn-primary"><Plus className="w-4 h-4" /> 新建课件</Link>
            <Link to="/courseware/import" className="btn-ghost"><Upload className="w-4 h-4" /> 导入课件</Link>
            <button onClick={refresh} className="btn-ghost"><RotateCcw className="w-4 h-4" /> 刷新</button>
            <button className="btn-ghost opacity-70 cursor-not-allowed" title="暂不开放">
              <FileText className="w-4 h-4" /> 从模板创建 <span className="text-[10px] text-slate-400">暂不开放</span>
            </button>
          </div>

          <div className="card p-4">
            <div className="flex items-center gap-3">
              <div className="relative flex-1 max-w-[420px]">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  className="input w-full pl-9"
                  placeholder="搜索课件名称、标签"
                  value={keyword}
                  onChange={e => setKeyword(e.target.value)}
                />
                {keyword && (
                  <button onClick={() => setKeyword('')} className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 hover:bg-slate-100 rounded-full flex items-center justify-center">
                    <X className="w-3 h-3 text-slate-400" />
                  </button>
                )}
              </div>
              <button onClick={reset} className="btn-ghost h-9"><RotateCcw className="w-3.5 h-3.5" /> 重置</button>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 whitespace-nowrap">排序:</span>
                <select
                  className="input h-8 text-xs"
                  value={sortOrder}
                  onChange={e => setSortOrder(e.target.value)}
                >
                  <option value="timeDesc">最新在前</option>
                  <option value="timeAsc">最早在前</option>
                  <option value="pagesDesc">页数从高到低</option>
                  <option value="pagesAsc">页数从低到高</option>
                </select>
              </div>
              <div className="ml-auto flex items-center gap-2">
                <span className="text-xs text-slate-500">视图:</span>
                <div className="flex border border-slate-200 rounded-lg overflow-hidden">
                  <button
                    onClick={() => setView('grid')}
                    className={`w-9 h-9 flex items-center justify-center ${view === 'grid' ? 'bg-brand-50 text-brand-600' : 'text-slate-400 hover:bg-slate-50'}`}
                  >
                    <Grid3x3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setView('list')}
                    className={`w-9 h-9 flex items-center justify-center ${view === 'list' ? 'bg-brand-50 text-brand-600' : 'text-slate-400 hover:bg-slate-50'}`}
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {selected.size > 0 && (
            <div className="card p-3 flex items-center gap-3 bg-brand-50 border-brand-200">
              <span className="text-sm text-brand-700">已选择 <strong>{selected.size}</strong> 个课件</span>
              <button className="btn-ghost h-8 text-xs"><Send className="w-3 h-3" /> 批量发送</button>
              <button className="btn-ghost h-8 text-xs"><Copy className="w-3 h-3" /> 批量复制</button>
              <button className="btn-ghost h-8 text-xs text-red-500 hover:bg-red-50"><Trash2 className="w-3 h-3" /> 批量删除</button>
              <button onClick={clearSel} className="ml-auto text-xs text-slate-500 hover:text-slate-700">取消选择</button>
            </div>
          )}

          {loading ? (
            <div className="card p-12 text-center text-slate-400 flex items-center justify-center gap-2"><Loader2 className="w-5 h-5 animate-spin" /> 正在从云端加载课件…</div>
          ) : loadError ? (
            <div className="card p-12 text-center">
              <div className="text-base font-semibold text-rose-600">加载失败</div>
              <div className="mt-1 text-sm text-slate-400">{loadError}</div>
              <button onClick={refresh} className="btn-ghost mt-4 mx-auto">重试</button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="card p-12 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                <FileText className="h-7 w-7" />
              </div>
              <div className="text-base font-semibold text-slate-700">暂无课件</div>
              <div className="mt-1 text-sm text-slate-400">点击“新建课件”创建一份空白课件。</div>
            </div>
          ) : view === 'grid' ? (
            <div className="grid grid-cols-3 gap-4">
              {filtered.map((it, i) => {
                const isSel = selected.has(i)
                return (
                  <div
                    key={i}
                    className={`card overflow-hidden hover:shadow-soft transition group cursor-pointer relative ${isSel ? 'ring-2 ring-brand-500 border-brand-500' : ''}`}
                    onClick={() => toggleSel(i)}
                  >
                    <div className="h-32 bg-gradient-to-br from-brand-100 to-slate-100 relative flex items-center justify-center">
                      {it.thumbnailUrl
                        ? <img src={api.mediaUrl(it.thumbnailUrl)} alt={it.title} className="absolute inset-0 w-full h-full object-cover" />
                        : <CoursewareThumb title={it.title} />}
                      <div className={`absolute top-2 left-2 w-5 h-5 rounded border-2 flex items-center justify-center transition ${isSel ? 'bg-brand-600 border-brand-600' : 'bg-white/90 border-slate-300 opacity-0 group-hover:opacity-100'}`}>
                        {isSel && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                      </div>
                    </div>
                    <div className="p-3 space-y-1">
                      <div className="text-sm font-medium text-slate-800 truncate">{it.title}</div>
                      <div className="text-xs text-slate-400">共 {it.pageCount} 页</div>
                      <div className="text-xs text-slate-400">更新时间：{fmtDate(it.updatedAt)}</div>
                      <div className="flex items-center gap-1 text-xs text-emerald-600">
                        <CheckCircle2 className="w-3 h-3" /> {it.syncStatus === 'synced' ? '已同步云端' : (it.syncStatus || '已保存')}
                      </div>
                    </div>
                    <div className="border-t border-slate-100 px-2 py-2 flex items-center justify-between text-xs text-slate-500" onClick={e => e.stopPropagation()}>
                      <CardAction to="/editor" icon={<Edit3 className="w-3 h-3" />} label="编辑" />
                      <CardAction icon={<Play className="w-3 h-3" />} label="播放" onClick={() => setPlayId(it.id)} />
                      <CardAction icon={<Send className="w-3 h-3" />} label="发送到白板" />
                      <CardAction icon={<Copy className="w-3 h-3" />} label="复制" />
                      <CardAction icon={<Trash2 className="w-3 h-3" />} label="删除" danger />
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="card overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs text-slate-500">
                    <th className="py-2 px-3 text-left w-10"></th>
                    <th className="py-2 px-3 text-left">课件名称</th>
                    <th className="py-2 px-3 text-center">页数</th>
                    <th className="py-2 px-3 text-left">更新时间</th>
                    <th className="py-2 px-3 text-center">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((it, i) => {
                    const isSel = selected.has(i)
                    return (
                      <tr key={i} className={`border-b border-slate-50 hover:bg-slate-50 cursor-pointer ${isSel ? 'bg-brand-50/40' : ''}`} onClick={() => toggleSel(i)}>
                        <td className="py-2 px-3">
                          <input type="checkbox" checked={isSel} readOnly className="accent-brand-600" />
                        </td>
                        <td className="py-2 px-3 text-slate-800 font-medium">{it.title}</td>
                        <td className="py-2 px-3 text-center text-slate-500">{it.pageCount}</td>
                        <td className="py-2 px-3 text-slate-500">{fmtDate(it.updatedAt)}</td>
                        <td className="py-2 px-3 text-center text-xs" onClick={e => e.stopPropagation()}>
                          <Link to="/editor" className="text-brand-600 hover:underline mr-2">编辑</Link>
                          <button onClick={() => setPlayId(it.id)} className="text-brand-600 hover:underline mr-2">播放</button>
                          <button className="text-red-500 hover:underline">删除</button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card p-3 flex items-center justify-between text-sm shrink-0">
          <span className="text-slate-500">共 {filtered.length} 个课件</span>
          <div className="flex items-center gap-1">
            {filtered.length > 0 ? <PageBtn>1</PageBtn> : <span className="text-slate-400">暂无分页</span>}
          </div>
          <select className="input">
            <option>12 条/页</option>
          </select>
        </div>
      </div>

      {sidebarOpen ? (
        <div className="space-y-4 relative">
          <button
            onClick={() => setSidebarOpen(false)}
            className="absolute -left-3 top-3 w-6 h-6 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center hover:bg-slate-50 z-10"
            title="收起侧栏"
          >
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          </button>
          <div className="card p-4">
            <div className="font-semibold text-slate-800 mb-3">存储空间</div>
            <div className="text-sm text-slate-700">已使用 <span className="font-semibold text-brand-600">0 GB</span> / 20 GB</div>
            <div className="h-2 bg-slate-100 rounded-full mt-2 overflow-hidden">
              <div className="h-full bg-brand-500" style={{ width: '0%' }} />
            </div>
            <div className="text-xs text-slate-500 mt-1">0%</div>

            <div className="text-xs text-slate-500 mt-4 space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-brand-500" /> 课件文件 <span className="ml-auto text-slate-700">0 GB</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-400" /> 资源文件 <span className="ml-auto text-slate-700">0 GB</span>
              </div>
            </div>

            <button className="w-full mt-4 btn-ghost h-9">前往资源管理</button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setSidebarOpen(true)}
          className="absolute right-4 top-4 w-7 h-7 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center hover:bg-slate-50 z-10"
          title="展开侧栏"
        >
          <ChevronLeft className="w-3.5 h-3.5 text-slate-400" />
        </button>
      )}
    </div>
  )
}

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

function CoursewareThumb({ title }) {
  return (
    <div className="w-28 h-24 rounded-lg bg-white/80 border border-white/70 shadow-sm p-2 flex flex-col gap-1.5">
      <div className="h-2 rounded bg-brand-100 w-3/4" />
      <div className="space-y-1">
        <div className="h-1 rounded bg-slate-200 w-full" />
        <div className="h-1 rounded bg-slate-200 w-5/6" />
        <div className="h-1 rounded bg-slate-200 w-2/3" />
      </div>
      <div className="mt-auto h-10 rounded border border-slate-100 bg-slate-50 flex items-center justify-center text-[10px] text-slate-400 text-center px-1">
        {title.slice(0, 8)}
      </div>
    </div>
  )
}

function CardAction({ icon, label, danger, to, onClick }) {
  const className = `flex items-center gap-1 px-1.5 py-1 rounded hover:bg-slate-50 ${danger ? 'text-red-500' : ''}`
  if (to) {
    return (
      <Link to={to} className={className}>
        {icon} {label}
      </Link>
    )
  }
  return (
    <button onClick={onClick} className={className}>
      {icon} {label}
    </button>
  )
}

function PageBtn({ children, off }) {
  return (
    <button className={`w-8 h-8 rounded-md text-sm ${off ? 'text-slate-500 hover:bg-slate-100' : 'bg-brand-500 text-white'}`}>
      {children}
    </button>
  )
}
