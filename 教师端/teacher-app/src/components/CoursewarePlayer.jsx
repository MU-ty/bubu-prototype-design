import { useEffect, useState, useCallback } from 'react'
import { ChevronLeft, ChevronRight, X, Loader2, Maximize2, Minimize2, Sparkles } from 'lucide-react'
import { api } from '../lib/api.js'

// 可复用「类 Office 课件播放器」：主页面 + 底部缩略图条 + 翻页 + 全屏。
// 既可传 coursewareId（从后端拉取），也可直接传 deck={ title, pages }。
export default function CoursewarePlayer({ coursewareId, deck = null, onClose }) {
  const [data, setData] = useState(deck)
  const [loading, setLoading] = useState(!deck)
  const [error, setError] = useState('')
  const [idx, setIdx] = useState(0)
  const [fullscreen, setFullscreen] = useState(false)

  useEffect(() => {
    if (deck) { setData(deck); return }
    if (!coursewareId) return
    let alive = true
    setLoading(true)
    setError('')
    api.getCourseware(coursewareId)
      .then((res) => { if (alive) { setData(res); setIdx(0) } })
      .catch((e) => { if (alive) setError(e.message || '加载课件失败') })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [coursewareId, deck])

  const pages = data?.pages || []
  const total = pages.length
  const safeIdx = Math.min(idx, Math.max(0, total - 1))
  const cur = pages[safeIdx]
  const go = useCallback((d) => setIdx((p) => Math.min(total - 1, Math.max(0, p + d))), [total])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight' || e.key === 'PageDown') go(1)
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(-1)
      else if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, onClose])

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 flex flex-col">
      <div className="h-12 flex items-center px-4 gap-3 text-white shrink-0">
        <div className="font-semibold truncate max-w-[50%]">{data?.title || '课件播放'}</div>
        <div className="text-xs text-white/60">{total ? `第 ${safeIdx + 1} / ${total} 页` : ''}</div>
        <button
          onClick={() => setFullscreen((f) => !f)}
          className="ml-auto w-9 h-9 rounded-md hover:bg-white/10 flex items-center justify-center"
          title={fullscreen ? '退出适应宽度' : '适应宽度'}
        >
          {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
        <button onClick={onClose} className="w-9 h-9 rounded-md hover:bg-white/10 flex items-center justify-center" title="关闭 (Esc)">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 min-h-0 relative">
        {loading ? (
          <div className="text-white/80 flex flex-col items-center gap-2">
            <Loader2 className="w-7 h-7 animate-spin" /> 正在加载课件…
          </div>
        ) : error ? (
          <div className="text-rose-300 text-sm">{error}</div>
        ) : !total ? (
          <div className="text-white/70 text-sm">该课件暂无页面</div>
        ) : (
          <div className={`relative ${fullscreen ? 'w-full h-full' : 'max-w-[1100px] w-full'} flex items-center justify-center`}>
            {cur?.imageUrl ? (
              <img
                src={api.mediaUrl(cur.imageUrl)}
                alt={`第 ${safeIdx + 1} 页`}
                className="max-h-[calc(100vh-9rem)] max-w-full object-contain rounded-lg shadow-2xl bg-white"
                draggable={false}
              />
            ) : (
              <div className="aspect-video w-full max-w-[960px] bg-white rounded-lg shadow-2xl flex items-center justify-center text-slate-400">
                {cur?.title || `第 ${safeIdx + 1} 页`}（无页图）
              </div>
            )}
            {cur?.interaction ? (
              <div className="absolute top-3 left-3 flex items-center gap-1 rounded-full bg-emerald-500/90 px-2.5 py-1 text-xs font-semibold text-white">
                <Sparkles className="w-3.5 h-3.5" /> 含随堂练
              </div>
            ) : null}
          </div>
        )}

        {total > 1 && (
          <>
            <button
              onClick={() => go(-1)}
              disabled={safeIdx <= 0}
              className="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center disabled:opacity-30"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              onClick={() => go(1)}
              disabled={safeIdx >= total - 1}
              className="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center disabled:opacity-30"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </>
        )}
      </div>

      {total > 0 && (
        <div className="h-24 bg-slate-900/90 border-t border-white/10 flex items-center gap-2 px-4 overflow-x-auto shrink-0">
          {pages.map((p, i) => (
            <button
              key={i}
              onClick={() => setIdx(i)}
              className={`relative h-16 w-28 flex-none rounded-md border-2 overflow-hidden bg-white transition ${i === safeIdx ? 'border-brand-400 ring-2 ring-brand-400/40' : 'border-transparent hover:border-white/40'}`}
              title={p.title || `第 ${i + 1} 页`}
            >
              {p.imageUrl ? (
                <img src={api.mediaUrl(p.imageUrl)} alt={`第 ${i + 1} 页`} className="h-full w-full object-cover" draggable={false} />
              ) : (
                <div className="h-full w-full flex items-center justify-center text-[10px] text-slate-400">{i + 1}</div>
              )}
              <span className="absolute bottom-0 right-0 bg-black/60 text-white text-[10px] px-1 leading-4">{i + 1}</span>
              {p.interaction ? <span className="absolute top-0 left-0 bg-emerald-500 text-white text-[9px] px-1 leading-4">练</span> : null}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
