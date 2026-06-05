import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function RequireAuth() {
  const { user, loading, apiEnabled } = useAuth()
  const location = useLocation()

  if (!apiEnabled) return <Outlet />

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center text-slate-500 text-sm">
        加载中…
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <Outlet />
}
