import { useEffect } from 'react'
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import LoginPage from './modules/auth/pages/LoginPage'
import DashboardPage from './modules/dashboard/DashboardPage'
import SuperAdminPage from './modules/superAdmin/pages/SuperAdminPage'
import PropertiesPage from './modules/properties/pages/PropertiesPage'
import BuildingsFloorsPage from './modules/buildingsFloors/pages/BuildingsFloorsPage'
import RoomsBedsPage from './modules/roomsBeds/pages/RoomsBedsPage'
import BedAllocationPage from './modules/bedAllocation/pages/BedAllocationPage'
import RoomBedHistoryPage from './modules/history/pages/RoomBedHistoryPage'
import RentManagementPage from './modules/rents/pages/RentManagementPage'
import ResidentDashboardPage from './modules/resident/pages/ResidentDashboardPage'
import ResidentBillsPage from './modules/resident/pages/ResidentBillsPage'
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

  const defaultRoute =
    user?.role === 'SUPER_ADMIN'
      ? '/admin'
      : user?.role === 'PG_USER'
      ? '/resident'
      : '/dashboard'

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

      {/* Buildings & Floor Hierarchy */}
      <Route
        path="/buildings-floors"
        element={
          isAuthenticated ? (
            <Layout activeItemId="buildings-floors" title="Buildings & Floors">
              <BuildingsFloorsPage />
            </Layout>
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      {/* Rooms & Beds Management */}
      <Route
        path="/rooms-beds"
        element={
          isAuthenticated ? (
            <Layout activeItemId="rooms-beds" title="Rooms & Beds">
              <RoomsBedsPage />
            </Layout>
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      {/* Bed Allocation and Release */}
      <Route
        path="/bed-allocation"
        element={
          isAuthenticated ? (
            <Layout activeItemId="allocations" title="Bed Allocation">
              <BedAllocationPage />
            </Layout>
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      {/* Room & Bed Audit History */}
      <Route
        path="/room-bed-history"
        element={
          isAuthenticated ? (
            <Layout activeItemId="history" title="Room & Bed History">
              <RoomBedHistoryPage />
            </Layout>
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      {/* Rent & Payment Management */}
      <Route
        path="/rents"
        element={
          isAuthenticated ? (
            <Layout activeItemId="billing" title="Rent & Collections">
              <RentManagementPage />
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
            user?.role === 'PG_USER' ? (
              <Navigate to="/resident" replace />
            ) : (
              <Layout>
                <DashboardPage />
              </Layout>
            )
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      {/* Resident Portal: Active Bed & Room Dashboard */}
      <Route
        path="/resident"
        element={
          isAuthenticated ? (
            <Layout activeItemId="resident-stay" title="My Stay & Room">
              <ResidentDashboardPage />
            </Layout>
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      {/* Resident Bills & Invoices History */}
      <Route
        path="/resident/bills"
        element={
          isAuthenticated ? (
            <Layout activeItemId="resident-bills" title="My Rent & Bills">
              <ResidentBillsPage />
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
