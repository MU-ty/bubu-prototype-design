// 跨窗口事件总线 + 共享持久化。
// 优先用 Electron preload 的 whiteboard.broadcast/onBroadcast（多 BrowserWindow 间可靠），
// 浏览器调试时回退到 BroadcastChannel；持久化统一用 localStorage（同源各窗口共享）。

const bridge = typeof window !== 'undefined' ? window.whiteboard : undefined
export const isElectron = Boolean(bridge && bridge.isElectron)

let channel = null
if (!isElectron && typeof window !== 'undefined' && 'BroadcastChannel' in window) {
  channel = new BroadcastChannel('bubu-whiteboard')
}

const listeners = new Map() // channel -> Set<fn>

function dispatch(name, payload) {
  const set = listeners.get(name)
  if (set) set.forEach((fn) => fn(payload))
  const all = listeners.get('*')
  if (all) all.forEach((fn) => fn(name, payload))
}

if (bridge && typeof bridge.onBroadcast === 'function') {
  bridge.onBroadcast((name, payload) => dispatch(name, payload))
} else if (channel) {
  channel.onmessage = (event) => {
    const { name, payload } = event.data || {}
    if (name) dispatch(name, payload)
  }
}

// 发送一个跨窗口事件
export function emit(name, payload) {
  if (bridge && typeof bridge.broadcast === 'function') bridge.broadcast(name, payload)
  else if (channel) channel.postMessage({ name, payload })
  // 同窗口内的监听者也要收到
  dispatch(name, payload)
}

// 订阅事件，返回取消函数。name 用 '*' 监听全部。
export function on(name, fn) {
  if (!listeners.has(name)) listeners.set(name, new Set())
  listeners.get(name).add(fn)
  return () => listeners.get(name)?.delete(fn)
}

// ---------------- 共享持久化 ----------------
export function load(key, fallback) {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

export function save(key, value) {
  if (typeof window === 'undefined') return value
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* ignore quota */
  }
  return value
}
