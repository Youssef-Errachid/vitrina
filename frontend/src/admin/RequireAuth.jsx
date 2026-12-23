import { Navigate, Outlet, useLocation } from 'react-router'
import { getToken } from '../lib/auth'

// Admin pages need a valid token; otherwise go to login and come back afterwards.
export default function RequireAuth() {
  const location = useLocation()
  if (!getToken()) {
    const from = `${location.pathname}${location.search}${location.hash}`
    return <Navigate to="/admin/login" replace state={{ from }} />
  }
  return <Outlet />
}
