import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron'
import Store from 'electron-store'
import path from 'node:path'
import fs from 'node:fs'
import os from 'node:os'
import { spawn } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const store = new Store({ name: 'bubu-teacher-workspace' })

const isDev = process.env.VITE_DEV_SERVER_URL
const isSmokeTest = process.argv.includes('--smoke-test')
const isPocSmoke = process.argv.includes('--poc-pptx-smoke')

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1180,
    minHeight: 760,
    title: '步步教师工作台',
    backgroundColor: '#f5f8ff',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false
    }
  })

  mainWindow.once('ready-to-show', () => {
    if (!isSmokeTest) mainWindow.show()
  })

  if (isSmokeTest) {
    mainWindow.webContents.once('did-finish-load', async () => {
      const smokeResult = await mainWindow.webContents.executeJavaScript(`
        JSON.stringify({
          title: document.title,
          rootExists: !!document.getElementById('root'),
          bridgeReady: !!window.bubuDesktop
        })
      `)
      console.log(`[electron-smoke] ${smokeResult}`)
      app.quit()
    })
  }

  if (isPocSmoke) {
    const watchdog = setTimeout(() => {
      console.error('[poc-smoke-error] timeout')
      process.exitCode = 1
      app.quit()
    }, 120000)
    mainWindow.webContents.once('did-finish-load', async () => {
      try {
        const filesJson = JSON.stringify(String(process.env.POC_SMOKE_FILES || '').split('|').filter(Boolean))
        const script = `
          new Promise(async (resolve, reject) => {
            const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
            const files = ${filesJson}
            for (let i = 0; i < 100 && !window.__loadPptx; i++) await sleep(100)
            if (!window.__loadPptx) return reject(new Error('__loadPptx not ready hash=' + location.hash + ' text=' + (document.body.innerText || '').slice(0, 200)))
            const out = []
            for (let i = 0; i < files.length; i++) {
              const file = files[i]
              await window.__loadPptx(file)
              await sleep(1500)
              const text = document.body.innerText || ''
              const capture = await window.bubuDesktop.debugCapture('poc-smoke-' + (i + 1))
              out.push({ file, loaded: text.includes('/'), hasCanvas: !!document.querySelector('[style*="transform"]'), capture, text: text.slice(0, 300) })
            }
            resolve(JSON.stringify(out))
          })
        `
        const result = await mainWindow.webContents.executeJavaScript(script)
        console.log(`[poc-smoke] ${result}`)
      } catch (error) {
        console.error('[poc-smoke-error]', error?.stack || error)
        process.exitCode = 1
      } finally {
        clearTimeout(watchdog)
        app.quit()
      }
    })
  }

  if (isDev) {
    mainWindow.loadURL(isDev)
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'), isPocSmoke ? { hash: '/poc-pptx' } : undefined)
  }

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  const wc = mainWindow.webContents
  let reloadCount = 0
  let resetTimer = null
  wc.on('did-finish-load', () => {
    clearTimeout(resetTimer)
    resetTimer = setTimeout(() => { reloadCount = 0 }, 30000)
  })
  wc.on('render-process-gone', (_event, details) => {
    console.error('[render-process-gone]', details.reason, details.exitCode)
    if (details.reason === 'clean-exit' || mainWindow.isDestroyed()) return
    if (reloadCount < 3) {
      reloadCount++
      console.warn(`[recovery] 渲染进程崩溃，自动重载 (${reloadCount}/3)`)
      mainWindow.reload()
    } else {
      dialog.showErrorBox('页面崩溃', `渲染进程短时间内多次崩溃（原因：${details.reason}）。请重启应用。`)
    }
  })
  wc.on('unresponsive', () => { console.warn('[unresponsive] 页面无响应') })
  wc.on('did-fail-load', (_event, code, desc, url) => {
    if (code === -3) return
    console.error('[did-fail-load]', code, desc, url)
  })
}
app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

ipcMain.handle('workspace:get', (_event, key) => store.get(key))
ipcMain.handle('workspace:set', (_event, key, value) => {
  store.set(key, value)
  return true
})

ipcMain.handle('dialog:open-courseware', async () => {
  const result = await dialog.showOpenDialog({
    title: '选择课件文件',
    properties: ['openFile'],
    filters: [
      { name: '课件 / 文档 / 视频', extensions: ['ppt', 'pptx', 'doc', 'docx', 'xls', 'xlsx', 'pdf', 'mp4', 'mov', 'avi', 'mkv', 'png', 'jpg', 'jpeg'] },
      { name: 'PowerPoint', extensions: ['ppt', 'pptx'] },
      { name: 'Word', extensions: ['doc', 'docx'] },
      { name: 'Excel', extensions: ['xls', 'xlsx'] },
      { name: 'PDF', extensions: ['pdf'] },
      { name: '视频', extensions: ['mp4', 'mov', 'avi', 'mkv'] },
      { name: '全部文件', extensions: ['*'] }
    ]
  })

  if (result.canceled || result.filePaths.length === 0) return null

  const filePath = result.filePaths[0]
  const recent = store.get('recentCourseware', [])
  store.set('recentCourseware', [filePath, ...recent.filter((item) => item !== filePath)].slice(0, 12))
  let size = 0
  try { size = fs.statSync(filePath).size } catch {}
  return { filePath, fileName: path.basename(filePath), ext: path.extname(filePath).slice(1).toLowerCase(), size }
})

ipcMain.handle('dialog:open-media', async (_event, mediaType = 'image') => {
  const filtersByType = {
    image: [{ name: '图片', extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg'] }],
    audio: [{ name: '音频', extensions: ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac'] }],
    video: [{ name: '视频', extensions: ['mp4', 'mov', 'avi', 'mkv', 'webm'] }]
  }
  const result = await dialog.showOpenDialog({
    title: mediaType === 'audio' ? '选择音频文件' : mediaType === 'video' ? '选择视频文件' : '选择图片文件',
    properties: ['openFile'],
    filters: filtersByType[mediaType] || filtersByType.image
  })
  if (result.canceled || result.filePaths.length === 0) return null
  const filePath = result.filePaths[0]
  let size = 0
  try { size = fs.statSync(filePath).size } catch {}
  return { filePath, fileName: path.basename(filePath), ext: path.extname(filePath).slice(1).toLowerCase(), size }
})

ipcMain.handle('dialog:save-snapshot', async (_event, defaultName = 'bubu-snapshot.png') => {
  const result = await dialog.showSaveDialog({
    title: '保存课堂截图',
    defaultPath: defaultName,
    filters: [{ name: 'PNG 图片', extensions: ['png'] }]
  })

  if (result.canceled) return null
  return { filePath: result.filePath }
})

ipcMain.handle('dialog:export-courseware', async (_event, defaultName = 'bubu-homework.pdf') => {
  const result = await dialog.showSaveDialog({
    title: '导出课件/试卷',
    defaultPath: defaultName,
    filters: [
      { name: 'PDF 文档', extensions: ['pdf'] },
      { name: 'PowerPoint 文档', extensions: ['pptx'] }
    ]
  })

  if (result.canceled) return null
  return { filePath: result.filePath }
})

ipcMain.handle('window:print', (event) => {
  const sourceWindow = BrowserWindow.fromWebContents(event.sender)
  if (!sourceWindow) return false
  sourceWindow.webContents.print({ printBackground: true })
  return true
})

const SOFFICE_PATH = process.env.SOFFICE_PATH || 'C:\\Program Files\\LibreOffice\\program\\soffice.exe'
const READABLE_EXTENSIONS = new Set(['.ppt', '.pptx', '.doc', '.docx', '.xls', '.xlsx', '.pdf', '.mp4', '.mov', '.avi', '.mkv', '.webm', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp', '.svg', '.mp3', '.wav', '.ogg', '.m4a', '.aac', '.flac'])
const OFFICE_EXTENSIONS = new Set(['.ppt', '.pptx', '.doc', '.docx', '.xls', '.xlsx'])

function assertReadableCourseware(filePath, allowed = READABLE_EXTENSIONS) {
  const ext = path.extname(String(filePath || '')).toLowerCase()
  if (!allowed.has(ext)) throw new Error(`不支持的课件文件类型：${ext || '未知'}`)
  const stat = fs.statSync(filePath)
  if (!stat.isFile()) throw new Error('只能读取本地文件')
  if (stat.size > 1024 * 1024 * 600) throw new Error('文件超过 600MB，当前演示版暂不支持')
  return { ext, stat }
}

function convertOfficeToPdf(inputPath) {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(SOFFICE_PATH)) {
      reject(new Error(`未找到 LibreOffice：${SOFFICE_PATH}`))
      return
    }
    assertReadableCourseware(inputPath, OFFICE_EXTENSIONS)
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bubu-import-'))
    const profileDir = path.join(outDir, 'profile')
    const args = [
      '--headless', '--norestore', '--nologo', '--nofirststartwizard',
      `-env:UserInstallation=${pathToFileURL(profileDir).href}`,
      '--convert-to', 'pdf', '--outdir', outDir, inputPath
    ]
    const proc = spawn(SOFFICE_PATH, args, { windowsHide: true })
    let stderr = ''
    proc.stderr.on('data', (d) => { stderr += d.toString() })
    proc.on('error', reject)
    proc.on('close', (code) => {
      const outPdf = path.join(outDir, path.basename(inputPath, path.extname(inputPath)) + '.pdf')
      if (fs.existsSync(outPdf)) resolve(outPdf)
      else reject(new Error(`LibreOffice 转换失败 (code=${code}) ${stderr.slice(0, 500)}`))
    })
  })
}

ipcMain.handle('file:read-bytes', async (_event, filePath) => {
  assertReadableCourseware(filePath)
  return fs.readFileSync(filePath)
})

ipcMain.handle('debug:capture', async (event, name = 'poc-capture') => {
  const win = BrowserWindow.fromWebContents(event.sender)
  if (!win) return null
  const image = await win.webContents.capturePage()
  const filePath = path.join(os.tmpdir(), `${String(name).replace(/[^\w-]/g, '')}.png`)
  fs.writeFileSync(filePath, image.toPNG())
  return filePath
})

ipcMain.handle('office:to-pdf', async (_event, filePath) => {
  const pdfPath = await convertOfficeToPdf(filePath)
  return { pdfPath, bytes: fs.readFileSync(pdfPath) }
})

ipcMain.handle('office:integration-status', () => ({
  status: 'local_libreoffice',
  boundary: 'Office 预览采用本地 LibreOffice 转 PDF + pdf.js 渲染，无需外部服务',
  supportedNow: ['PPT/PPTX/DOC/DOCX/XLS/XLSX 转 PDF 预览', 'PDF 直接渲染', '视频原生播放', '导出/打印']
}))
