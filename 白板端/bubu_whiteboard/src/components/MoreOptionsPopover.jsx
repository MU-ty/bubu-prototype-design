import { useState } from 'react'
import {
  X,
  Mic,
  Settings,
  Shuffle,
  ShieldAlert,
  MonitorSmartphone,
  CheckCircle2,
} from 'lucide-react'

const panels = [
  {
    id: 'common',
    label: '常用',
    items: [
      { id: 'voice', label: '语音助手', sub: '课堂口令与翻页控制', icon: Mic, tone: 'blue' },
      { id: 'settings', label: '课堂设置', sub: '显示、声音与同步偏好', icon: Settings, tone: 'violet' },
      { id: 'random', label: '随机点名', sub: '从在线学生中抽取', icon: Shuffle, tone: 'green' },
    ],
  },
  {
    id: 'safety',
    label: '安全',
    items: [
      { id: 'confirm', label: '强确认策略', sub: '下课、清屏、结束投屏需确认', icon: ShieldAlert, tone: 'orange' },
      { id: 'syncGuard', label: '同步保护', sub: '课本、课件、学生页状态留痕', icon: MonitorSmartphone, tone: 'cyan' },
    ],
  },
  {
    id: 'display',
    label: '显示',
    items: [
      { id: 'compact', label: '紧凑侧边栏', sub: '保持主页背景不切走', icon: CheckCircle2, tone: 'slate' },
      { id: 'focus', label: '小窗层级', sub: '功能弹窗覆盖在当前课堂上', icon: Settings, tone: 'violet' },
    ],
  },
]

function runMoreAction(itemId, callbacks) {
  if (itemId === 'voice') callbacks.onVoiceAssistant?.()
  else if (itemId === 'settings') callbacks.onOpenSettings?.()
  else if (itemId === 'random') callbacks.onRandomPick?.()
  else callbacks.onOptionSelect?.(itemId)
}

export default function MoreOptionsPopover({ uiState = {}, callbacks = {} }) {
  const [activePanel, setActivePanel] = useState('common')
  const [lastAction, setLastAction] = useState('')
  const panel = panels.find((item) => item.id === activePanel) ?? panels[0]
  const randomPick = uiState.randomPick

  return (
    <div className="wb-popover wb-popover--dark wb-more-popover" data-runtime-source={uiState.source}>
      <header className="wb-dark-head">
        <div>
          <strong>更多</strong>
          <small>常用工具与课堂安全项</small>
        </div>
        <button type="button" className="wb-pop-close" data-action="closeMoreOptions" onClick={() => callbacks.onClose?.()}><X aria-hidden="true" /></button>
      </header>

      <div className="wb-more-tabs" role="tablist" aria-label="更多功能分类">
        {panels.map((item) => (
          <button
            key={item.id}
            type="button"
            className={item.id === activePanel ? 'is-active' : undefined}
            onClick={() => setActivePanel(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <section className="wb-more-panel" aria-label={`${panel.label}功能`}>
        {panel.items.map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              type="button"
              className={`wb-more-option tone-${item.tone}`}
              onClick={() => {
                setLastAction(item.label)
                runMoreAction(item.id, callbacks)
              }}
            >
              <span><Icon aria-hidden="true" /></span>
              <div>
                <strong>{item.label}</strong>
                <small>{item.sub}</small>
              </div>
            </button>
          )
        })}
      </section>

      <footer className="wb-more-status">
        <span><CheckCircle2 aria-hidden="true" /> 当前页面保持为背景</span>
        {randomPick ? <b>刚刚点名：{randomPick.name}</b> : <b>{lastAction ? `已选择：${lastAction}` : '小窗内切换'}</b>}
      </footer>
    </div>
  )
}
