import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { copyFileSync } from 'node:fs'

const rootDir = dirname(fileURLToPath(import.meta.url))

export default defineConfig(({ command }) => ({
  // dev 用绝对 base '/'（相对 base 会让 /@vite/client 被 SPA fallback 成 HTML 导致白屏）；build 用 './' 便于 Electron 本地加载
  base: command === 'build' ? './' : '/',
  plugins: [
    react(),
    {
      name: 'copy-standalone-floating-ball',
      closeBundle() {
        copyFileSync(resolve(rootDir, 'floating-ball.js'), resolve(rootDir, 'dist/floating-ball.js'))
      },
    },
  ],
  server: {
    host: '0.0.0.0',
    port: 5174,
    proxy: {
      '/api': { target: 'http://127.0.0.1:3000', changeOrigin: true },
      '/ws': { target: 'ws://127.0.0.1:3000', ws: true },
    },
  },
  build: {
    rollupOptions: {
      input: {
        index: resolve(rootDir, 'index.html'),
        sameScreen: resolve(rootDir, 'same-screen.html'),
        desktop: resolve(rootDir, 'desktop.html'),
        ballDemo: resolve(rootDir, 'demo.html'),
      },
    },
  },
}))
