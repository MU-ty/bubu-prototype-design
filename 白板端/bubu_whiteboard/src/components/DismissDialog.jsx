import { X, AlertCircle, Save, MonitorX, Lock, RefreshCw, AlertTriangle, Home, CheckCircle2, ChevronRight } from 'lucide-react'
import { dismissSteps } from '../data/whiteboardModel.js'

const iconMap = { Save, MonitorX, Lock, RefreshCw, AlertTriangle, Home }

// W00B10 下课收口确认对话框
export default function DismissDialog({ callbacks = {} }) {
  return (
    <>
      <div className="wb-dialog wb-dismiss">
        <header className="wb-dismiss-head">
          <span className="wb-dismiss-mark"><AlertCircle aria-hidden="true" /></span>
          <div><strong>确认下课</strong><small>将自动完成课堂收口流程</small></div>
          <button type="button" className="wb-pop-close" data-action="closeDismiss" onClick={() => callbacks.onClose?.()}><X aria-hidden="true" /></button>
        </header>

        <div className="wb-dismiss-steps">
          {dismissSteps.map((s) => {
            const Icon = iconMap[s.icon]
            return (
              <div key={s.label} className="wb-dismiss-step">
                <span className="wb-dismiss-dot" />
                <Icon aria-hidden="true" />
                <span className="wb-dismiss-label">{s.label}</span>
                <span className={`wb-dismiss-status ${s.warn ? 'is-warn' : ''} ${s.muted ? 'is-muted' : ''}`}>{s.status}</span>
              </div>
            )
          })}
        </div>

        <div className="wb-dismiss-actions">
          <button type="button" className="wb-dismiss-cancel">取消</button>
          <button type="button" className="wb-dismiss-confirm">确认下课</button>
        </div>
      </div>

      <div className="wb-dismiss-sync">
        <CheckCircle2 aria-hidden="true" /> 已同步 38 / 42 · <AlertTriangle aria-hidden="true" className="warn" /> 失败 4 可重试 <ChevronRight aria-hidden="true" />
      </div>
    </>
  )
}
