import { useEffect } from 'react'
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import LoginPage from './modules/auth/pages/LoginPage'
import DashboardPage from './modules/dashboard/DashboardPage'
import SuperAdminPage from './modules/superAdmin/pages/SuperAdminPage'
import PropertiesPage from './modules/properties/pages/PropertiesPage'
import PropertyDetailPage from './modules/properties/pages/PropertyDetailPage'
import EditPropertyPage from './modules/properties/pages/EditPropertyPage'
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

      {/* PG Admin Routes under single persistent Layout */}
      <Route
        element={
          <ProtectedRoute allowedRoles={["PG_ADMIN"]}>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/properties" element={<PropertiesPage />} />
        <Route path="/properties/:propertyId" element={<PropertyDetailPage />} />
        <Route path="/properties/:propertyId/edit" element={<EditPropertyPage />} />
        <Route path="/buildings-floors" element={<BuildingsFloorsPage />} />
        <Route path="/rooms-beds" element={<RoomsBedsPage />} />
        <Route path="/bed-allocation" element={<BedAllocationPage />} />
        <Route path="/room-bed-history" element={<RoomBedHistoryPage />} />
        <Route path="/rents" element={<RentManagementPage />} />
        <Route path="/residents" element={<ResidentDirectoryPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      {/* Resident Portal Routes under single persistent Layout */}
      <Route
        element={
          <ProtectedRoute allowedRoles={["PG_USER"]}>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/resident" element={<ResidentDashboardPage />} />
        <Route path="/resident/bills" element={<ResidentBillsPage />} />
      </Route>

      {/* Platform Owner / Super Admin Console under single persistent Layout */}
      <Route
        element={
          <ProtectedRoute allowedRoles={["SUPER_ADMIN"]}>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/admin" element={<SuperAdminPage />} />
      </Route>

      <Route
        path="*"
        element={<Navigate to={isAuthenticated ? defaultRoute : "/login"} replace />}
      />
    </Routes>
  );
}

export default App
