// 白板端课件转换旁路服务：浏览器 POST 上传 Office 文件 → 本地 LibreOffice 转 PDF → 回传 PDF 字节。
// 运行：npm run convert（需本机安装 LibreOffice；可用 SOFFICE_PATH / CONVERT_PORT 环境变量覆盖）。
import { createServer } from 'node:http'
import { spawn } from 'node:child_process'
import { mkdtempSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const SOFFICE_PATH = process.env.SOFFICE_PATH || 'C:\\Program Files\\LibreOffice\\program\\soffice.exe'
const PORT = Number(process.env.CONVERT_PORT || 4191)
const OFFICE_EXT = new Set(['.ppt', '.pptx', '.doc', '.docx', '.xls', '.xlsx'])
const MAX_BYTES = 1024 * 1024 * 200 // 200MB

function convertOfficeToPdf(inputPath) {
  return new Promise((resolve, reject) => {
    if (!existsSync(SOFFICE_PATH)) {
      const err = new Error(`未找到 LibreOffice：${SOFFICE_PATH}`)
      err.code = 'NO_LIBREOFFICE'
      reject(err)
      return
    }
    const outDir = mkdtempSync(path.join(tmpdir(), 'bubu-wb-out-'))
    const profileDir = path.join(outDir, 'profile')
    const args = [
      '--headless', '--norestore', '--nologo', '--nofirststartwizard',
      `-env:UserInstallation=${pathToFileURL(profileDir).href}`,
      '--convert-to', 'pdf', '--outdir', outDir, inputPath,
    ]
    const proc = spawn(SOFFICE_PATH, args, { windowsHide: true })
    let stderr = ''
    proc.stderr.on('data', (d) => { stderr += d.toString() })
    proc.on('error', reject)
    proc.on('close', (code) => {
      const outPdf = path.join(outDir, `${path.basename(inputPath, path.extname(inputPath))}.pdf`)
      if (existsSync(outPdf)) resolve(outPdf)
      else reject(new Error(`LibreOffice 转换失败 (code=${code}) ${stderr.slice(0, 400)}`))
    })
  })
}

const server = createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Headers', 'content-type,x-filename')
  res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS,GET')

  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return }
  if (req.method === 'GET' && req.url === '/health') { res.writeHead(200); res.end('ok'); return }
  if (req.method !== 'POST' || !req.url.startsWith('/convert')) { res.writeHead(404); res.end('not found'); return }

  try {
    const fname = decodeURIComponent(req.headers['x-filename'] || 'courseware.pptx')
    const ext = path.extname(fname).toLowerCase()
    if (!OFFICE_EXT.has(ext)) { res.writeHead(400); res.end(`不支持的文件类型：${ext || '未知'}`); return }

    const chunks = []
    let received = 0
    for await (const chunk of req) {
      received += chunk.length
      if (received > MAX_BYTES) { res.writeHead(413); res.end('文件过大（>200MB）'); return }
      chunks.push(chunk)
    }
    const buf = Buffer.concat(chunks)
    if (!buf.length) { res.writeHead(400); res.end('空文件'); return }

    const inDir = mkdtempSync(path.join(tmpdir(), 'bubu-wb-src-'))
    const inPath = path.join(inDir, `src${ext}`)
    writeFileSync(inPath, buf)

    const t0 = Date.now()
    const pdfPath = await convertOfficeToPdf(inPath)
    const pdfBytes = readFileSync(pdfPath)
    console.log(`[bubu-convert] ${fname} (${buf.length}B) → PDF ${pdfBytes.length}B in ${Date.now() - t0}ms`)
    res.writeHead(200, { 'content-type': 'application/pdf', 'content-length': pdfBytes.length })
    res.end(pdfBytes)
  } catch (e) {
    const status = e?.code === 'NO_LIBREOFFICE' ? 503 : 500
    res.writeHead(status)
    res.end(String(e?.message || e))
  }
})

server.listen(PORT, () => {
  console.log(`[bubu-convert] LibreOffice 转换服务已启动 → http://localhost:${PORT}`)
  console.log(`[bubu-convert] soffice: ${SOFFICE_PATH} ${existsSync(SOFFICE_PATH) ? '(已就绪)' : '(未找到!)'}`)
})
