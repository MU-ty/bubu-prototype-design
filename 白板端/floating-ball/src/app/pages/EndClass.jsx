import { useState } from 'react'
import {
  Save, MonitorX, ShieldX, CloudUpload, AlertTriangle, Check, Loader, PartyPopper, X,
} from 'lucide-react'
import MacWindow from '../components/MacWindow.jsx'
import { getActiveClass, getCurrentPeriod } from '../data/session.js'
import { emit } from '../lib/bus.js'

const bridge = typeof window !== 'undefined' ? window.whiteboard : undefined

const INITIAL = [
  { id: 'board', icon: Save, title: '保存板书', desc: '本节共 3 页板书，2 页未保存', cta: '保存全部', event: 'endclass:save-board' },
  { id: 'cast', icon: MonitorX, title: '停止投屏', desc: '白板投学生 / 同步页 正在进行', cta: '全部停止', event: 'endclass:stop-cast' },
  { id: 'revoke', icon: ShieldX, title: '断开学生投白板权限', desc: '收回投屏申请与上台权限', cta: '断开', event: 'endclass:revoke-cast' },
  { id: 'sync', icon: CloudUpload, title: '同步课堂记录', desc: '板书 / 投票 / 点名 / 讲评 上传云端', cta: '同步', event: 'endclass:sync-records', async: true },
]

export default function EndClass() {
  const cls = getActiveClass()
  const period = getCurrentPeriod()
  const [steps, setSteps] = useState(() => INITIAL.map((s) => ({ ...s, status: 'pending' })))
  const [finished, setFinished] = useState(false)

  const allDone = steps.every((s) => s.status === 'done')
  const pending = steps.filter((s) => s.status !== 'done')

  function run(id) {
    const step = steps.find((s) => s.status !== 'done' && s.id === id)
    if (!step) return
    if (step.async) {
      setSteps((ss) => ss.map((s) => (s.id === id ? { ...s, status: 'doing' } : s)))
      emit(step.event, { classId: cls.id })
      setTimeout(() => setSteps((ss) => ss.map((s) => (s.id === id ? { ...s, status: 'done' } : s))), 1100)
    } else {
      emit(step.event, { classId: cls.id })
      setSteps((ss) => ss.map((s) => (s.id === id ? { ...s, status: 'done' } : s)))
    }
  }

  function finalize() {
    emit('class:end', { classId: cls.id, forced: !allDone })
    setFinished(true)
    setTimeout(() => bridge?.closeWindow(), 1400)
  }

  return (
    <MacWindow title="下课" kicker={`${cls.name}`}>
      <div className="ec-wrap">
        {finished ? (
          <div className="ec-finish">
            <span className="ec-finish__icon"><PartyPopper /></span>
            <div className="mac-h1">本节课已收口完成</div>
            <div className="muted">板书已保存、投屏已停止、课堂记录已同步</div>
          </div>
        ) : (
          <>
            <div className="ec-head">
              <div className="mac-h1">下课收口</div>
              <div className="muted">下课是收口流程，确认以下事项后再结束本节课</div>
              <div className="ec-meta">
                <span className="tag">{period ? `第 ${period.no} 节 · ${period.time}` : '当前课节'}</span>
                <span className="tag tag--blue">{cls.name}</span>
                <span className="tag">时长 38 分钟</span>
              </div>
            </div>

            <div className="ec-steps">
              {steps.map((s) => (
                <div className={`ec-step ec-step--${s.status}`} key={s.id}>
                  <span className="ec-step__icon">
                    {s.status === 'done' ? <Check /> : s.status === 'doing' ? <Loader className="spin" /> : <s.icon />}
                  </span>
                  <div className="col" style={{ gap: 2 }}>
                    <span className="ec-step__title">{s.title}</span>
                    <span className="ec-step__desc">{s.status === 'done' ? '已完成' : s.desc}</span>
                  </div>
                  <span className="spacer" />
                  {s.status === 'done' ? (
                    <span className="tag tag--green">完成</span>
                  ) : (
                    <button className="btn" disabled={s.status === 'doing'} onClick={() => run(s.id)}>
                      {s.status === 'doing' ? '处理中…' : s.cta}
                    </button>
                  )}
                </div>
              ))}
            </div>

            {!allDone && (
              <div className="ec-warn">
                <AlertTriangle size={16} />
                <span>还有 {pending.length} 项未完成：{pending.map((s) => s.title).join('、')}。</span>
              </div>
            )}

            <div className="ec-actions">
              <button className="btn btn--lg" onClick={() => bridge?.closeWindow()}>取消</button>
              <button
                className={`btn btn--lg ${allDone ? 'btn--accent' : 'btn--danger'}`}
                onClick={finalize}
              >
                {allDone ? '完成下课' : '仍要结束（忽略未完成）'}
              </button>
            </div>
          </>
        )}
      </div>
    </MacWindow>
  )
}
