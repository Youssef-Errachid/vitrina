import { Navigate, Outlet, useLocation } from 'react-router'
import { getToken } from '../lib/auth'

// Admin pages need a valid token; otherwise go to login and come back afterwards.
export default function RequireAuth() {
  const location = useLocation()
  if (!getToken()) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  }
  return <Outlet />
}
