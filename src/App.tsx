import { Routes, Route, Navigate } from 'react-router-dom'
import LoginPage from './modules/auth/pages/LoginPage'
import DashboardPage from './modules/dashboard/DashboardPage'
import SuperAdminPage from './modules/superAdmin/pages/SuperAdminPage'
import { useAppSelector } from './Redux/store'

function App() {
  const { isAuthenticated, user } = useAppSelector((state) => state.auth)

  const defaultRoute = user?.role === 'SUPER_ADMIN' ? '/admin' : '/dashboard'

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to={defaultRoute} replace /> : <LoginPage />}
      />

      {/* PG Admin & Resident Management Dashboard */}
      <Route
        path="/dashboard"
        element={
          isAuthenticated ? (
            <DashboardPage />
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
              <SuperAdminPage />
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
