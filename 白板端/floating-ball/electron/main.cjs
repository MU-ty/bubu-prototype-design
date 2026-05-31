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
const fs = require('node:fs')
const os = require('node:os')
const { execFile } = require('node:child_process')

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
  overlayWindow.showInactive()
  overlayWindow.setAlwaysOnTop(true, 'screen-saver')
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
      label: overlayWindow?.isVisible() ? '隐藏悬浮组件' : '显示悬浮组件',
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
  tray.setToolTip('白板端桌面悬浮组件')
  tray.setContextMenu(buildTrayMenu())
  tray.on('click', toggleOverlay)
}

function createOverlayWindow() {
  const { bounds } = screen.getPrimaryDisplay()

  overlayWindow = new BrowserWindow({
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    title: '白板端桌面悬浮组件',
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    fullscreenable: false,
    hasShadow: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    backgroundColor: '#00000000',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })

  overlayWindow.setAlwaysOnTop(true, 'screen-saver')
  overlayWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })

  overlayWindow.once('ready-to-show', () => {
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

// ---------- 多窗口：Mac 风格子页面（每个都可独立打开成原生窗口）----------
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

// 每个子页面的窗口预设。frame:false + 自绘 Mac 标题栏（交通灯）
const WINDOW_DEFS = {
  home: { title: '步步白板 · 主页', width: 1360, height: 860, minWidth: 1024, minHeight: 680, maximize: true },
  login: { title: '登录', width: 460, height: 620, resizable: false },
  account: { title: '账号', width: 480, height: 640, resizable: false },
  cloud: { title: '云空间', width: 1200, height: 780, minWidth: 960, minHeight: 640 },
  textbook: { title: '电子课本', width: 1200, height: 800, minWidth: 960, minHeight: 640 },
  classroom: { title: '课堂控制', width: 1120, height: 760, minWidth: 920, minHeight: 620 },
  whiteboard: { title: '白板', width: 1320, height: 840, minWidth: 1024, minHeight: 680 },
  split: { title: '分屏', width: 1240, height: 800, minWidth: 960, minHeight: 640 },
  endclass: { title: '下课', width: 560, height: 700, resizable: false },
}

const appWindows = new Map()

function broadcastToAll(channel, payload, exceptId) {
  const message = { channel, payload }
  BrowserWindow.getAllWindows().forEach((win) => {
    if (win.isDestroyed()) return
    if (exceptId && win.id === exceptId) return
    win.webContents.send('whiteboard:broadcast', message)
  })
}

function openAppWindow(name) {
  const def = WINDOW_DEFS[name]
  if (!def) return null

  const existing = appWindows.get(name)
  if (existing && !existing.isDestroyed()) {
    if (existing.isMinimized()) existing.restore()
    existing.show()
    existing.focus()
    return existing
  }

  const win = new BrowserWindow({
    width: def.width,
    height: def.height,
    minWidth: def.minWidth,
    minHeight: def.minHeight,
    title: def.title,
    frame: false,
    resizable: def.resizable !== false,
    backgroundColor: '#00000000',
    transparent: true,
    hasShadow: true,
    show: false,
    roundedCorners: true,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })

  win.once('ready-to-show', () => {
    win.show()
    if (def.maximize) win.maximize()
  })

  win.on('closed', () => {
    appWindows.delete(name)
  })

  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  loadTarget(win, 'app.html', name)
  appWindows.set(name, win)
  return win
}

ipcMain.on('overlay:set-ignore-mouse-events', (event, ignored) => {
  if (!overlayWindow || event.sender !== overlayWindow.webContents) return
  overlayWindow.setIgnoreMouseEvents(Boolean(ignored), { forward: true })
})

// 打开/聚焦命名子窗口
ipcMain.handle('window:open', (_event, name) => {
  const win = openAppWindow(name)
  return Boolean(win)
})

// 子窗口自身的标题栏控制（交通灯）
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

// 尽力而为地设置 Windows 桌面壁纸（接收 dataURL）
ipcMain.handle('wallpaper:set', async (_event, dataUrl) => {
  if (process.platform !== 'win32') return { ok: false, reason: 'not-windows' }
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image')) {
    return { ok: false, reason: 'invalid-data' }
  }
  try {
    const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1)
    const buffer = Buffer.from(base64, 'base64')
    const file = path.join(os.tmpdir(), `bubu-whiteboard-wallpaper-${Date.now()}.png`)
    fs.writeFileSync(file, buffer)
    const psCommand = [
      'Add-Type -TypeDefinition \'using System.Runtime.InteropServices; public class Wp { [DllImport("user32.dll", CharSet=CharSet.Auto)] public static extern int SystemParametersInfo(int uAction, int uParam, string lpvParam, int fuWinIni); }\';',
      `[Wp]::SystemParametersInfo(20, 0, "${file.replace(/\\/g, '\\\\')}", 3) | Out-Null`,
    ].join(' ')
    await new Promise((resolve, reject) => {
      execFile(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-Command', psCommand],
        { windowsHide: true },
        (error) => (error ? reject(error) : resolve()),
      )
    })
    return { ok: true, file }
  } catch (error) {
    return { ok: false, reason: String(error?.message || error) }
  }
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
