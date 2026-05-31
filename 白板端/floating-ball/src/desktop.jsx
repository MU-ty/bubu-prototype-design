import React, { useEffect, useMemo, useState } from 'react'
import ReactDOM from 'react-dom/client'
import {
  defaultFloatingActions,
  FloatingStrip,
} from './components/FloatingStrip.jsx'
import { getCurrentAccount } from './app/data/session.js'
import { on } from './app/lib/bus.js'
import OverlayApp from './overlay/OverlayApp.jsx'
import './index.css'
import './overlay/overlay.css'

const desktopStripStorageKey = 'bubu-whiteboard-floating-strip-desktop'

// 条形功能点 -> 要打开的子窗口（更多 暂作为本地溢出菜单占位，不开窗）
const ACTION_WINDOW = {
  account: 'account',
  home: 'home',
  cloud: 'cloud',
  textbook: 'textbook',
  classroom: 'classroom',
  whiteboard: 'whiteboard',
  split: 'split',
  endclass: 'endclass',
}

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

function DesktopStrip() {
  const [actions, setActions] = useState(() => cloneDefaults())
  const [account, setAccount] = useState(() => getCurrentAccount())
  const initialLayout = useMemo(() => getInitialLayout(), [])

  useEffect(() => on('session:changed', () => setAccount(getCurrentAccount())), [])

  const items = useMemo(() => withAccount(actions, account), [actions, account])

  function handleAction(item) {
    const target = ACTION_WINDOW[item.id]
    if (target && window.whiteboard?.openWindow) window.whiteboard.openWindow(target)
  }

  return (
    <FloatingStrip
      items={items}
      onItemsChange={setActions}
      onAction={handleAction}
      initialLayout={initialLayout}
      storageKey={desktopStripStorageKey}
    />
  )
}

ReactDOM.createRoot(document.getElementById('desktop-strip-root')).render(
  <React.StrictMode>
    <DesktopStrip />
    <OverlayApp />
  </React.StrictMode>,
)
