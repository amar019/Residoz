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
import ResidentDirectoryPage from './modules/residents/pages/ResidentDirectoryPage'
import SettingsPage from './modules/settings/pages/SettingsPage'
import Layout from './components/Layout/Layout'
import { useAppDispatch, useAppSelector } from './Redux/store'
import { clearAuth } from './modules/auth/authSlice'

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: ("SUPER_ADMIN" | "PG_ADMIN" | "PG_USER")[];
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Super Admin is strictly isolated to platform administration
  if (user?.role === "SUPER_ADMIN" && (!allowedRoles || !allowedRoles.includes("SUPER_ADMIN"))) {
    return <Navigate to="/admin" replace />;
  }

  // Residents are strictly isolated to the resident portal
  if (user?.role === "PG_USER" && (!allowedRoles || !allowedRoles.includes("PG_USER"))) {
    return <Navigate to="/resident" replace />;
  }

  // PG Admins are not permitted to access platform super admin console
  if (allowedRoles && user?.role && !allowedRoles.includes(user.role as any)) {
    const fallback =
      user.role === "SUPER_ADMIN" ? "/admin" : user.role === "PG_USER" ? "/resident" : "/dashboard";
    return <Navigate to={fallback} replace />;
  }

  return <>{children}</>;
};

function App() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);

  // Listen for session expiration events dispatched by axios interceptor
  useEffect(() => {
    const handleSessionExpired = () => {
      dispatch(clearAuth());
      navigate("/login", { replace: true });
    };

    window.addEventListener("residoz:session_expired", handleSessionExpired);
    return () => {
      window.removeEventListener("residoz:session_expired", handleSessionExpired);
    };
  }, [dispatch, navigate]);

  const defaultRoute =
    user?.role === "SUPER_ADMIN"
      ? "/admin"
      : user?.role === "PG_USER"
      ? "/resident"
      : "/dashboard";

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
          <ProtectedRoute allowedRoles={["PG_ADMIN"]}>
            <Layout activeItemId="properties" title="Properties">
              <PropertiesPage />
            </Layout>
          </ProtectedRoute>
        }
      />

      {/* Buildings & Floor Hierarchy */}
      <Route
        path="/buildings-floors"
        element={
          <ProtectedRoute allowedRoles={["PG_ADMIN"]}>
            <Layout activeItemId="buildings-floors" title="Buildings & Floors">
              <BuildingsFloorsPage />
            </Layout>
          </ProtectedRoute>
        }
      />

      {/* Rooms & Beds Management */}
      <Route
        path="/rooms-beds"
        element={
          <ProtectedRoute allowedRoles={["PG_ADMIN"]}>
            <Layout activeItemId="rooms-beds" title="Rooms & Beds">
              <RoomsBedsPage />
            </Layout>
          </ProtectedRoute>
        }
      />

      {/* Bed Allocation and Release */}
      <Route
        path="/bed-allocation"
        element={
          <ProtectedRoute allowedRoles={["PG_ADMIN"]}>
            <Layout activeItemId="allocations" title="Bed Allocation">
              <BedAllocationPage />
            </Layout>
          </ProtectedRoute>
        }
      />

      {/* Room & Bed Audit History */}
      <Route
        path="/room-bed-history"
        element={
          <ProtectedRoute allowedRoles={["PG_ADMIN"]}>
            <Layout activeItemId="history" title="Room & Bed History">
              <RoomBedHistoryPage />
            </Layout>
          </ProtectedRoute>
        }
      />

      {/* Rent & Payment Management */}
      <Route
        path="/rents"
        element={
          <ProtectedRoute allowedRoles={["PG_ADMIN"]}>
            <Layout activeItemId="billing" title="Rent & Collections">
              <RentManagementPage />
            </Layout>
          </ProtectedRoute>
        }
      />

      {/* Dedicated Resident Directory Page */}
      <Route
        path="/residents"
        element={
          <ProtectedRoute allowedRoles={["PG_ADMIN"]}>
            <Layout activeItemId="residents" title="Resident Directory">
              <ResidentDirectoryPage />
            </Layout>
          </ProtectedRoute>
        }
      />

      {/* PG Admin & Resident Management Dashboard wrapped in Layout */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute allowedRoles={["PG_ADMIN"]}>
            <Layout activeItemId="residents" title="Resident Directory">
              <ResidentDirectoryPage />
            </Layout>
          </ProtectedRoute>
        }
      />

      {/* Admin Settings & PG Organization Profile */}
      <Route
        path="/settings"
        element={
          <ProtectedRoute allowedRoles={["PG_ADMIN"]}>
            <Layout activeItemId="settings" title="Settings & Profile">
              <SettingsPage />
            </Layout>
          </ProtectedRoute>
        }
      />

      {/* Resident Portal: Active Bed & Room Dashboard */}
      <Route
        path="/resident"
        element={
          <ProtectedRoute allowedRoles={["PG_USER"]}>
            <Layout activeItemId="resident-stay" title="My Stay & Room">
              <ResidentDashboardPage />
            </Layout>
          </ProtectedRoute>
        }
      />

      {/* Resident Bills & Invoices History */}
      <Route
        path="/resident/bills"
        element={
          <ProtectedRoute allowedRoles={["PG_USER"]}>
            <Layout activeItemId="resident-bills" title="My Rent & Bills">
              <ResidentBillsPage />
            </Layout>
          </ProtectedRoute>
        }
      />

      {/* Platform Owner / Super Admin Console (Strictly for SUPER_ADMIN) */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={["SUPER_ADMIN"]}>
            <Layout title="Platform Console">
              <SuperAdminPage />
            </Layout>
          </ProtectedRoute>
        }
      />

      <Route
        path="*"
        element={<Navigate to={isAuthenticated ? defaultRoute : "/login"} replace />}
      />
    </Routes>
  );
}

export default App
