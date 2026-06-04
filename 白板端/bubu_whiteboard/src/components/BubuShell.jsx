import { Pencil } from 'lucide-react'

// bubu 白板端课堂互动外壳：童趣装饰背景（顶部彩带/铅笔、底部波浪、书本花朵）。
// 不再自带静态侧栏/球——边栏与悬浮球统一由运行态真实组件（RuntimeSideStrip / RuntimeFloatingBallOverlay）覆盖，
// 避免与我们真实的边栏/悬浮球重复出现「死边栏 / 死球」。children 渲染主看板内容。
export default function BubuShell({ children, className = '' }) {
  return (
    <div className={`bubu-shell ${className}`}>
      {/* 童趣装饰层 */}
      <div className="bubu-deco" aria-hidden="true">
        <div className="bubu-ribbon bubu-ribbon--tl" />
        <div className="bubu-ribbon bubu-ribbon--tr" />
        <span className="bubu-star" />
        <span className="bubu-pencil-top"><Pencil aria-hidden="true" /></span>
        <svg className="bubu-waves" viewBox="0 0 1180 120" preserveAspectRatio="none">
          <path d="M0 70 C 180 30, 320 95, 520 62 S 880 25, 1180 64 L1180 120 L0 120 Z" fill="#bfe0f5" opacity=".55" />
          <path d="M0 88 C 220 52, 420 104, 640 78 S 980 52, 1180 86 L1180 120 L0 120 Z" fill="#8ec7ee" opacity=".5" />
        </svg>
        <div className="bubu-cup">
          <span className="bubu-cup-pen bubu-cup-pen--a" />
          <span className="bubu-cup-pen bubu-cup-pen--b" />
          <span className="bubu-cup-pen bubu-cup-pen--c" />
          <span className="bubu-cup-body" />
        </div>
        <span className="bubu-flower bubu-flower--1" />
        <span className="bubu-flower bubu-flower--2" />
      </div>

      <main className="bubu-main">{children}</main>
    </div>
  )
}
