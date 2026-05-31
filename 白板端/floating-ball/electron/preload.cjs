const { contextBridge, ipcRenderer } = require('electron')

// 白板端统一桥：单窗口控制 + 应用内事件总线（同源各视图共享）
contextBridge.exposeInMainWorld('whiteboard', {
  isElectron: true,
  platform: process.platform,
  minimize: () => ipcRenderer.send('window:minimize'),
  toggleMaximize: () => ipcRenderer.send('window:toggle-maximize'),
  closeWindow: () => ipcRenderer.send('window:close'),
  broadcast: (channel, payload) => ipcRenderer.send('whiteboard:broadcast', { channel, payload }),
  onBroadcast: (handler) => {
    const listener = (_event, message) => {
      if (message && typeof message.channel === 'string') handler(message.channel, message.payload)
    }
    ipcRenderer.on('whiteboard:broadcast', listener)
    return () => ipcRenderer.removeListener('whiteboard:broadcast', listener)
  },
})
