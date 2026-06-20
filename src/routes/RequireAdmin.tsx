import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../state/auth/AuthContext'

export default function RequireAdmin() {
  const { role } = useAuth()
  if (role !== 'ADMIN') return <Navigate to="/" replace />
  return <Outlet />
}

