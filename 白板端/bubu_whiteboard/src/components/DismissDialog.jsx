import { useState, useEffect, useRef } from 'react'
import { X, AlertCircle, Save, MonitorX, Lock, RefreshCw, AlertTriangle, Home, CheckCircle2, ChevronRight, Loader2 } from 'lucide-react'
import { dismissSteps } from '../data/whiteboardModel.js'

const iconMap = { Save, MonitorX, Lock, RefreshCw, AlertTriangle, Home }
const STEP_INTERVAL = 420 // 逐项打勾间隔

// W00B10 下课收口确认对话框（贴左边栏）。
// 取消 = 明确关闭弹窗；确认下课 → 逐项打勾收尾动画 → 自动跳主页 B01。
export default function DismissDialog({ callbacks = {} }) {
  const [confirming, setConfirming] = useState(false)
  const [doneCount, setDoneCount] = useState(0)
  const timersRef = useRef([])

  useEffect(() => () => { timersRef.current.forEach((t) => clearTimeout(t)) }, [])

  const startConfirm = () => {
    if (confirming) return
    setConfirming(true)
    dismissSteps.forEach((_, i) => {
      const t = setTimeout(() => {
        setDoneCount(i + 1)
        if (i === dismissSteps.length - 1) {
          // 末项「返回主页」打勾后稍候自动跳主页 B01
          const t2 = setTimeout(() => callbacks.onConfirm?.(), 700)
          timersRef.current.push(t2)
        }
      }, STEP_INTERVAL * (i + 1))
      timersRef.current.push(t)
    })
  }

  return (
    <>
      <div className={`wb-dialog wb-dismiss ${confirming ? 'is-confirming' : ''}`}>
        <header className="wb-dismiss-head">
          <span className="wb-dismiss-mark"><AlertCircle aria-hidden="true" /></span>
          <div>
            <strong>{confirming ? '正在收尾…' : '确认下课'}</strong>
            <small>{confirming ? '完成后自动返回主页' : '将自动完成课堂收口流程'}</small>
          </div>
          <button
            type="button"
            className="wb-pop-close"
            data-action="closeDismiss"
            disabled={confirming}
            onClick={() => callbacks.onClose?.()}
          >
            <X aria-hidden="true" />
          </button>
        </header>

        <div className="wb-dismiss-steps">
          {dismissSteps.map((s, i) => {
            const Icon = iconMap[s.icon]
            const done = i < doneCount
            const active = confirming && i === doneCount
            return (
              <div key={s.label} className={`wb-dismiss-step ${done ? 'is-done' : ''} ${active ? 'is-active' : ''}`}>
                <span className="wb-dismiss-dot" />
                <Icon aria-hidden="true" />
                <span className="wb-dismiss-label">{s.label}</span>
                {done ? (
                  <span className="wb-dismiss-status is-done"><CheckCircle2 aria-hidden="true" /> 完成</span>
                ) : active ? (
                  <span className="wb-dismiss-status is-active"><Loader2 aria-hidden="true" className="spin" /> 处理中</span>
                ) : (
                  <span className={`wb-dismiss-status ${s.warn ? 'is-warn' : ''} ${s.muted ? 'is-muted' : ''}`}>{s.status}</span>
                )}
              </div>
            )
          })}
        </div>

        <div className="wb-dismiss-actions">
          <button type="button" className="wb-dismiss-cancel" disabled={confirming} onClick={() => callbacks.onClose?.()}>取消</button>
          <button type="button" className="wb-dismiss-confirm" disabled={confirming} onClick={startConfirm}>
            {confirming ? '收尾中…' : '确认下课'}
          </button>
        </div>
      </div>

      <div className="wb-dismiss-sync">
        <CheckCircle2 aria-hidden="true" /> 已同步 38 / 42 · <AlertTriangle aria-hidden="true" className="warn" /> 失败 4 可重试 <ChevronRight aria-hidden="true" />
      </div>
    </>
  )
}
