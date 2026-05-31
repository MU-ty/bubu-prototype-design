const { contextBridge, ipcRenderer } = require('electron')

// 透明置顶悬浮层：鼠标穿透（仅悬浮球/条形组件可点）
contextBridge.exposeInMainWorld('desktopOverlay', {
  setMousePassthrough(ignored) {
    ipcRenderer.send('overlay:set-ignore-mouse-events', Boolean(ignored))
  },
})

// 白板端统一桥：多窗口、窗口控制、跨窗口事件总线、桌面壁纸
contextBridge.exposeInMainWorld('whiteboard', {
  isElectron: true,
  platform: process.platform,
  openWindow: (name) => ipcRenderer.invoke('window:open', name),
  minimize: () => ipcRenderer.send('window:minimize'),
  toggleMaximize: () => ipcRenderer.send('window:toggle-maximize'),
  closeWindow: () => ipcRenderer.send('window:close'),
  setMousePassthrough: (ignored) => ipcRenderer.send('overlay:set-ignore-mouse-events', Boolean(ignored)),
  setWallpaper: (dataUrl) => ipcRenderer.invoke('wallpaper:set', dataUrl),
  broadcast: (channel, payload) => ipcRenderer.send('whiteboard:broadcast', { channel, payload }),
  onBroadcast: (handler) => {
    const listener = (_event, message) => {
      if (message && typeof message.channel === 'string') handler(message.channel, message.payload)
    }
    ipcRenderer.on('whiteboard:broadcast', listener)
    return () => ipcRenderer.removeListener('whiteboard:broadcast', listener)
  },
})
