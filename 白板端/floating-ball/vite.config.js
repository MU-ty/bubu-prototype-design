import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = dirname(fileURLToPath(import.meta.url))

// 单窗口容器架构：只有 desktop.html 一个入口（整个白板端的容器）。
// 旧的 index/app/demo/same-screen 入口与纯 JS 悬浮球已不再构建。
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5174,
  },
  build: {
    rollupOptions: {
      input: {
        desktop: resolve(rootDir, 'desktop.html'),
      },
    },
  },
})
