const {
  app,
  BrowserWindow,
  Menu,
  Tray,
  ipcMain,
  nativeImage,
  screen,
  shell,
} = require('electron')
const path = require('node:path')

const appUserData = path.join(app.getPath('appData'), 'BubuWhiteboardFloatingOverlay')
app.setPath('userData', appUserData)
app.commandLine.appendSwitch('disable-gpu-shader-disk-cache')

let overlayWindow = null
let tray = null
let isQuitting = false

const singleInstanceLock = app.requestSingleInstanceLock()
if (!singleInstanceLock) {
  app.quit()
}

function createTrayIcon() {
  const svg = `
    <svg width="32" height="32" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="g" x1="6" y1="5" x2="27" y2="28">
          <stop stop-color="#208bff"/>
          <stop offset="0.55" stop-color="#784df2"/>
          <stop offset="1" stop-color="#ed58a6"/>
        </linearGradient>
      </defs>
      <circle cx="16" cy="16" r="14" fill="url(#g)"/>
      <circle cx="16" cy="16" r="11" fill="#fff" fill-opacity="0.92"/>
      <text x="16" y="21" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="700" fill="#4147d9">Ai</text>
    </svg>
  `

  return nativeImage.createFromDataURL(
    `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
  )
}

function showOverlay() {
  if (!overlayWindow) createOverlayWindow()
  if (overlayWindow.isMinimized()) overlayWindow.restore()
  overlayWindow.show()
  overlayWindow.focus()
}

function hideOverlay() {
  overlayWindow?.hide()
}

function toggleOverlay() {
  if (!overlayWindow || !overlayWindow.isVisible()) {
    showOverlay()
  } else {
    hideOverlay()
  }
}

function buildTrayMenu() {
  return Menu.buildFromTemplate([
    {
      label: overlayWindow?.isVisible() ? '隐藏白板端' : '显示白板端',
      click: toggleOverlay,
    },
    {
      label: '重新加载',
      click() {
        overlayWindow?.reload()
      },
    },
    { type: 'separator' },
    {
      label: '退出',
      click() {
        isQuitting = true
        app.quit()
      },
    },
  ])
}

function createTray() {
  tray = new Tray(createTrayIcon())
  tray.setToolTip('步步白板端')
  tray.setContextMenu(buildTrayMenu())
  tray.on('click', toggleOverlay)
}

function createOverlayWindow() {
  const { workArea } = screen.getPrimaryDisplay()

  // 单窗口容器：教室一体机上运行的不透明、无边、最大化主窗。
  // 不再是透明置顶的悬浮层，也不再拆成多个子窗。
  overlayWindow = new BrowserWindow({
    x: workArea.x,
    y: workArea.y,
    width: workArea.width,
    height: workArea.height,
    title: '步步白板端',
    frame: false,
    transparent: false,
    resizable: true,
    movable: true,
    minimizable: true,
    maximizable: true,
    fullscreenable: true,
    skipTaskbar: false,
    backgroundColor: '#0c1d36',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })

  overlayWindow.once('ready-to-show', () => {
    overlayWindow.maximize()
    showOverlay()
  })

  overlayWindow.on('show', () => {
    tray?.setContextMenu(buildTrayMenu())
  })

  overlayWindow.on('hide', () => {
    tray?.setContextMenu(buildTrayMenu())
  })

  overlayWindow.on('close', (event) => {
    if (isQuitting) return
    event.preventDefault()
    hideOverlay()
  })

  overlayWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  loadTarget(overlayWindow, 'desktop.html')
}

// ---------- 资源定位：单窗口加载 desktop.html ----------
function resolveTarget(htmlFile, hashRoute) {
  const devUrl = process.env.WHITEBOARD_FLOATING_DEV_URL
  if (devUrl) {
    const base = devUrl.replace(/\/$/, '')
    return { url: `${base}/${htmlFile}${hashRoute ? `#/${hashRoute}` : ''}` }
  }
  return {
    file: path.join(__dirname, '..', 'dist', htmlFile),
    hash: hashRoute ? `/${hashRoute}` : undefined,
  }
}

function loadTarget(win, htmlFile, hashRoute) {
  const target = resolveTarget(htmlFile, hashRoute)
  if (target.url) win.loadURL(target.url)
  else win.loadFile(target.file, target.hash ? { hash: target.hash } : undefined)
}

function broadcastToAll(channel, payload, exceptId) {
  const message = { channel, payload }
  BrowserWindow.getAllWindows().forEach((win) => {
    if (win.isDestroyed()) return
    if (exceptId && win.id === exceptId) return
    win.webContents.send('whiteboard:broadcast', message)
  })
}

// 主窗口 Windows 风格控制（最小化 / 最大化还原 / 关闭到托盘）
function windowFromEvent(event) {
  return BrowserWindow.fromWebContents(event.sender)
}
ipcMain.on('window:minimize', (event) => windowFromEvent(event)?.minimize())
ipcMain.on('window:toggle-maximize', (event) => {
  const win = windowFromEvent(event)
  if (!win) return
  if (win.isMaximized()) win.unmaximize()
  else win.maximize()
})
ipcMain.on('window:close', (event) => windowFromEvent(event)?.close())

// 跨窗口实时事件总线（课堂控制 / 投屏 / 同步页 / 截图下发等）
ipcMain.on('whiteboard:broadcast', (event, message) => {
  const sender = BrowserWindow.fromWebContents(event.sender)
  broadcastToAll(message?.channel, message?.payload, sender?.id)
})

app.whenReady().then(() => {
  createTray()
  createOverlayWindow()
})

app.on('second-instance', () => {
  showOverlay()
})

app.on('activate', () => {
  showOverlay()
})

app.on('before-quit', () => {
  isQuitting = true
})

app.on('window-all-closed', () => {})
