// 通用错误边界：捕获子树渲染异常，避免单个元素/单页崩溃掀翻整个应用（白屏根治）
// fallback 可为节点或 (error)=>节点；resetKey 变化时自动复位（如翻页后重试渲染）
import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    if (this.props.onError) this.props.onError(error, info)
    else console.error('[ErrorBoundary]', this.props.label || '', error, info?.componentStack)
  }

  componentDidUpdate(prevProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null })
    }
  }

  render() {
    if (this.state.error) {
      const f = this.props.fallback
      return typeof f === 'function' ? f(this.state.error) : (f ?? null)
    }
    return this.props.children
  }
}
