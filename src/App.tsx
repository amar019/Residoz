import { useEffect } from 'react'
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import LoginPage from './modules/auth/pages/LoginPage'
import DashboardPage from './modules/dashboard/DashboardPage'
import SuperAdminPage from './modules/superAdmin/pages/SuperAdminPage'
import PropertiesPage from './modules/properties/pages/PropertiesPage'
import Layout from './components/Layout/Layout'
import { useAppDispatch, useAppSelector } from './Redux/store'
import { clearAuth } from './modules/auth/authSlice'

function App() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { isAuthenticated, user } = useAppSelector((state) => state.auth)

  // Listen for session expiration events dispatched by axios interceptor
  useEffect(() => {
    const handleSessionExpired = () => {
      dispatch(clearAuth())
      navigate('/login', { replace: true })
    }

    window.addEventListener('residoz:session_expired', handleSessionExpired)
    return () => {
      window.removeEventListener('residoz:session_expired', handleSessionExpired)
    }
  }, [dispatch, navigate])

  const defaultRoute = user?.role === 'SUPER_ADMIN' ? '/admin' : '/dashboard'

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to={defaultRoute} replace /> : <LoginPage />}
      />

      {/* Dedicated PG Property Management Page */}
      <Route
        path="/properties"
        element={
          isAuthenticated ? (
            <Layout activeItemId="properties" title="Properties">
              <PropertiesPage />
            </Layout>
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      {/* PG Admin & Resident Management Dashboard wrapped in Layout */}
      <Route
        path="/dashboard"
        element={
          isAuthenticated ? (
            <Layout>
              <DashboardPage />
            </Layout>
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      {/* Platform Owner / Super Admin Console (Strictly for SUPER_ADMIN) */}
      <Route
        path="/admin"
        element={
          isAuthenticated ? (
            user?.role === 'SUPER_ADMIN' ? (
              <Layout title="Platform Console">
                <SuperAdminPage />
              </Layout>
            ) : (
              <Navigate to="/dashboard" replace />
            )
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      <Route
        path="*"
        element={<Navigate to={isAuthenticated ? defaultRoute : "/login"} replace />}
      />
    </Routes>
  )
}

export default App
