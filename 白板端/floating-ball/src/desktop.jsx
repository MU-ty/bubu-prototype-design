import React, { useEffect, useMemo, useState } from 'react'
import ReactDOM from 'react-dom/client'
import {
  Presentation, BookOpen, MonitorSmartphone, PenSquare, Columns2, LogOut, X, Grid2x2,
} from 'lucide-react'
import {
  defaultFloatingActions,
  FloatingStrip,
} from './components/FloatingStrip.jsx'
import { getCurrentAccount } from './app/data/session.js'
import { on } from './app/lib/bus.js'
import OverlayApp from './overlay/OverlayApp.jsx'
import Home from './app/pages/Home.jsx'
import Account from './app/pages/Account.jsx'
import CloudSpace from './app/pages/CloudSpace.jsx'
import Textbook from './app/pages/Textbook.jsx'
import { ClassroomControlPanel } from './app/pages/Classroom.jsx'
import Whiteboard from './app/pages/Whiteboard.jsx'
import Split from './app/pages/Split.jsx'
import EndClass from './app/pages/EndClass.jsx'
import './index.css'
import './overlay/overlay.css'
import './app/theme.css'
import './app/pages.css'

const desktopStripStorageKey = 'bubu-whiteboard-floating-strip-desktop'

// 单窗口容器架构：所有子页面都是应用内视图（view），不再各自开独立的 BrowserWindow。
// view === null 表示停留在主页（壁纸桌面）。
const VIEW_COMPONENTS = {
  account: Account,
  cloud: CloudSpace,
  textbook: Textbook,
  whiteboard: Whiteboard,
  split: Split,
  endclass: EndClass,
}

// 条形功能点 -> 视图（home 回到主页，more 打开应用抽屉）
const ACTION_VIEW = {
  account: 'account',
  home: null,
  cloud: 'cloud',
  textbook: 'textbook',
  classroom: 'classroom',
  whiteboard: 'whiteboard',
  split: 'split',
  endclass: 'endclass',
}

// 应用抽屉里的可启动视图（触摸友好的大磁贴）
const LAUNCH_ITEMS = [
  { id: 'cloud', label: '云空间', icon: Presentation },
  { id: 'textbook', label: '电子课本', icon: BookOpen },
  { id: 'classroom', label: '课堂控制', icon: MonitorSmartphone },
  { id: 'whiteboard', label: '白板', icon: PenSquare },
  { id: 'split', label: '分屏', icon: Columns2 },
  { id: 'endclass', label: '下课', icon: LogOut },
]

function cloneDefaults() {
  return defaultFloatingActions.map((item) => ({ ...item }))
}

// 把当前教师头像/姓名注入「账号」功能点
function withAccount(actions, account) {
  return actions.map((item) =>
    item.id === 'account'
      ? {
          ...item,
          label: account ? account.name : '登录',
          avatar: account ? { initials: account.initials, color: account.color } : null,
        }
      : item,
  )
}

function getInitialLayout() {
  if (typeof window === 'undefined') {
    return { x: 1180, y: 460, scale: 1 }
  }

  return {
    x: Math.max(120, window.innerWidth - 128),
    y: Math.round(window.innerHeight * 0.5),
    scale: 1,
  }
}

// 应用内视图宿主：把当前视图铺满容器，盖住主页；墨迹层与悬浮球始终浮在其上。
function ViewHost({ view, onBack, onNavigate }) {
  const Page = VIEW_COMPONENTS[view]
  if (!Page) return null
  return (
    <div className="wb-view-host">
      <Page onBack={onBack} onNavigate={onNavigate} />
    </div>
  )
}

// 应用抽屉（条形「更多」），统一复用视图路由
function Launcher({ onPick, onClose }) {
  return (
    <div className="wb-launcher" onClick={onClose}>
      <div className="wb-launcher__panel" onClick={(e) => e.stopPropagation()}>
        <div className="wb-launcher__head">
          <Grid2x2 size={18} />
          <span className="mac-h2">全部功能</span>
          <span className="spacer" />
          <button className="btn btn--icon btn--ghost" type="button" onClick={onClose} aria-label="关闭"><X size={16} /></button>
        </div>
        <div className="wb-launcher__grid">
          {LAUNCH_ITEMS.map((it) => (
            <button key={it.id} className="wb-launch-tile" type="button" onClick={() => onPick(it.id)}>
              <span className="wb-launch-tile__icon"><it.icon size={28} /></span>
              <span>{it.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function WhiteboardApp() {
  const [actions, setActions] = useState(() => cloneDefaults())
  const [account, setAccount] = useState(() => getCurrentAccount())
  const [view, setView] = useState(null) // null=主页
  const [classroomOpen, setClassroomOpen] = useState(false)
  const [launcherOpen, setLauncherOpen] = useState(false)
  const initialLayout = useMemo(() => getInitialLayout(), [])

  useEffect(() => on('session:changed', () => setAccount(getCurrentAccount())), [])

  const items = useMemo(() => withAccount(actions, account), [actions, account])
  // 条形高亮跟随当前视图（主页对应 home）
  const activeId = classroomOpen ? 'classroom' : view === null ? 'home' : view

  function openView(next) {
    setLauncherOpen(false)
    if (next === 'classroom') {
      setClassroomOpen(true)
      return
    }
    setView(next)
  }

  function handleAction(item) {
    if (item.id === 'more') {
      setLauncherOpen((v) => !v)
      return
    }
    if (item.id === 'classroom') {
      setLauncherOpen(false)
      setClassroomOpen((value) => !value)
      return
    }
    if (item.id in ACTION_VIEW) openView(ACTION_VIEW[item.id])
  }

  return (
    <div className="wb-root">
      <Home active={view === null} onOpen={openView} />

      <ViewHost view={view} onBack={() => openView(null)} onNavigate={openView} />

      <OverlayApp />

      <FloatingStrip
        items={items}
        activeId={activeId}
        onItemsChange={setActions}
        onAction={handleAction}
        initialLayout={initialLayout}
        storageKey={desktopStripStorageKey}
      />

      {classroomOpen && <ClassroomControlPanel onClose={() => setClassroomOpen(false)} />}

      {launcherOpen && <Launcher onPick={openView} onClose={() => setLauncherOpen(false)} />}
    </div>
  )
}

ReactDOM.createRoot(document.getElementById('desktop-strip-root')).render(
  <React.StrictMode>
    <WhiteboardApp />
  </React.StrictMode>,
)
