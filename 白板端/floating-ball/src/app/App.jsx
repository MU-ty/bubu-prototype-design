import { useEffect, useState } from 'react'
import { Hammer } from 'lucide-react'
import MacWindow from './components/MacWindow.jsx'
import Account from './pages/Account.jsx'
import CloudSpace from './pages/CloudSpace.jsx'
import Textbook from './pages/Textbook.jsx'
import Classroom from './pages/Classroom.jsx'
import Whiteboard from './pages/Whiteboard.jsx'
import Split from './pages/Split.jsx'
import EndClass from './pages/EndClass.jsx'
import Home from './pages/Home.jsx'

// 路由注册表：每完成一个子页面就在此登记（与需求文档顺序一致）。
const ROUTES = {
  home: { component: Home, title: '主页', kicker: '步步白板' },
  account: { component: Account, title: '账号', kicker: '步步白板' },
  login: { component: Account, title: '登录', kicker: '步步白板' },
  cloud: { component: CloudSpace, title: '云空间', kicker: '步步白板' },
  textbook: { component: Textbook, title: '电子课本', kicker: '步步白板' },
  classroom: { component: Classroom, title: '课堂控制', kicker: '步步白板' },
  whiteboard: { component: Whiteboard, title: '白板', kicker: '步步白板' },
  split: { component: Split, title: '分屏', kicker: '步步白板' },
  endclass: { component: EndClass, title: '下课', kicker: '步步白板' },
}

function ComingSoon({ route }) {
  return (
    <MacWindow title="步步白板端" kicker={route}>
      <div className="empty">
        <Hammer />
        <div className="mac-h2">该子页面正在按顺序开发中</div>
        <div className="muted">路由：#/{route}</div>
      </div>
    </MacWindow>
  )
}

function useHashRoute() {
  const parse = () => {
    const hash = (typeof window !== 'undefined' ? window.location.hash : '') || ''
    return hash.replace(/^#\/?/, '').split('?')[0] || 'home'
  }
  const [route, setRoute] = useState(parse)
  useEffect(() => {
    const onChange = () => setRoute(parse())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}

export default function App() {
  const route = useHashRoute()
  const entry = ROUTES[route]
  if (!entry) return <ComingSoon route={route} />
  const Page = entry.component
  return <Page route={route} title={entry.title} kicker={entry.kicker} />
}
