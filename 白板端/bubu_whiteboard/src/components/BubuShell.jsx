import {
  Home,
  Cloud,
  BookOpen,
  MonitorSmartphone,
  Boxes,
  PenSquare,
  Columns2,
  MoreHorizontal,
  Power,
  ChevronRight,
  Pencil,
} from 'lucide-react'

// bubu 白板端课堂互动外壳：左侧深色导航 + 童趣装饰（顶部彩带/铅笔、底部波浪、书本花朵）。
// W01A/B/C 共用，children 渲染主看板内容。
const navItems = [
  { id: 'home', label: '主页', icon: Home, active: true },
  { id: 'cloud', label: '云空间', icon: Cloud },
  { id: 'book', label: '电子课本', icon: BookOpen },
  { id: 'cast', label: '投屏', icon: MonitorSmartphone },
  { id: 'teacher', label: '张老师', avatar: true },
  { id: 'widget', label: '组件', icon: Boxes },
  { id: 'board', label: '白板', icon: PenSquare },
  { id: 'split', label: '分屏', icon: Columns2 },
  { id: 'more', label: '更多', icon: MoreHorizontal },
]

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

      {/* 左侧深色导航 */}
      <aside className="bubu-side">
        <nav className="bubu-side-nav">
          {navItems.map((item) => (
            <button key={item.id} type="button" className={`bubu-nav-item ${item.active ? 'is-active' : ''}`}>
              {item.avatar ? (
                <span className="bubu-nav-avatar">张</span>
              ) : (
                <item.icon aria-hidden="true" />
              )}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <button type="button" className="bubu-nav-item bubu-nav-end">
          <Power aria-hidden="true" />
          <span>下课</span>
        </button>
        <button type="button" className="bubu-side-collapse" aria-label="展开侧栏">
          <ChevronRight aria-hidden="true" />
        </button>
      </aside>

      <main className="bubu-main">{children}</main>
    </div>
  )
}
