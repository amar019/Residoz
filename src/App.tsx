import { useEffect } from 'react'
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom'
import LoginPage from './modules/auth/pages/LoginPage'
import DashboardPage from './modules/dashboard/DashboardPage'
import SuperAdminPage from './modules/superAdmin/pages/SuperAdminPage'
import FreeListingsPage from './modules/superAdmin/pages/FreeListingsPage'
import AccountDeletionRequestsPage from './modules/superAdmin/pages/AccountDeletionRequestsPage'
import PropertiesPage from './modules/properties/pages/PropertiesPage'
import PropertyDetailPage from './modules/properties/pages/PropertyDetailPage'
import EditPropertyPage from './modules/properties/pages/EditPropertyPage'
import BuildingsFloorsPage from './modules/buildingsFloors/pages/BuildingsFloorsPage'
import RoomsBedsPage from './modules/roomsBeds/pages/RoomsBedsPage'
import RoomBedHistoryPage from './modules/history/pages/RoomBedHistoryPage'
import RentManagementPage from './modules/rents/pages/RentManagementPage'
import SecurityDepositsPage from './modules/deposits/pages/SecurityDepositsPage'
import ResidentDirectoryPage from './modules/residents/pages/ResidentDirectoryPage'
import AnnouncementsPage from './modules/announcements/pages/AnnouncementsPage'
import EnquiryManagementPage from './modules/enquiries/pages/EnquiryManagementPage'
import EnquiryDetailPage from './modules/enquiries/pages/EnquiryDetailPage'
import SettingsPage from './modules/settings/pages/SettingsPage'
import PgSubscriptionPage from './modules/subscription/pages/PgSubscriptionPage'
import SuperAdminPaymentsPage from './modules/subscription/pages/SuperAdminPaymentsPage'
import SuperAdminTenantSubscriptionsPage from './modules/subscription/pages/SuperAdminTenantSubscriptionsPage'
import SuperAdminPlansPage from './modules/subscription/pages/SuperAdminPlansPage'

import Layout from './components/Layout/Layout'
import { PublicLayout } from './modules/publicWebsite/components/layout/PublicLayout'
import HomePage from './modules/publicWebsite/pages/HomePage'
import ExplorePage from './modules/publicWebsite/pages/ExplorePage'
import PublicPgDetailPage from './modules/publicWebsite/pages/PgDetailPage'
import PropertyLookupPage from './modules/publicWebsite/pages/PropertyLookupPage'
import ListYourPgPage from './modules/publicWebsite/pages/ListYourPgPage'
import ListingSubmittedPage from './modules/publicWebsite/pages/ListingSubmittedPage'
import ManageYourPgPage from './modules/publicWebsite/pages/ManageYourPgPage'
import PrivacyPolicyPage from './modules/publicWebsite/pages/PrivacyPolicyPage'
import TermsOfServicePage from './modules/publicWebsite/pages/TermsOfServicePage'
import DeleteAccountPage from './modules/publicWebsite/pages/DeleteAccountPage'
import { useAppDispatch, useAppSelector } from './Redux/store'
import { clearAuth, setTokens } from './modules/auth/authSlice'

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: ("SUPER_ADMIN" | "PG_ADMIN")[];
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Deny dashboard access to RESIDENT and all unauthorized roles
  if (!user?.role || (user.role !== "SUPER_ADMIN" && user.role !== "PG_ADMIN")) {
    return <Navigate to="/login" replace />;
  }

  // Super Admin is strictly isolated to platform administration
  if (user.role === "SUPER_ADMIN" && (!allowedRoles || !allowedRoles.includes("SUPER_ADMIN"))) {
    return <Navigate to="/admin" replace />;
  }

  // PG Admins are not permitted to access platform super admin console
  if (user.role === "PG_ADMIN" && (!allowedRoles || !allowedRoles.includes("PG_ADMIN"))) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

const BedAllocationRedirect: React.FC = () => {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  const userId = params.get("userId");
  const next = new URLSearchParams();
  if (userId) next.set("assignUserId", userId);
  if (params.get("propertyId")) next.set("propertyId", params.get("propertyId")!);
  if (params.get("search")) next.set("search", params.get("search")!);
  if (params.get("tab") === "occupied") next.set("bedStatus", "OCCUPIED");
  const qs = next.toString();
  return <Navigate to={qs ? `/rooms-beds?${qs}` : "/rooms-beds"} replace />;
};

function App() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);

  // Listen for token refresh, session expiration, or account suspension events dispatched by axios interceptor
  useEffect(() => {
    const handleAuthReset = () => {
      dispatch(clearAuth());
      navigate("/login", { replace: true });
    };

    const handleTokenRefreshed = (event: Event) => {
      const customEvent = event as CustomEvent<{
        accessToken?: string;
        refreshToken?: string;
      }>;
      if (customEvent.detail?.accessToken) {
        dispatch(
          setTokens({
            accessToken: customEvent.detail.accessToken,
            refreshToken: customEvent.detail.refreshToken,
          }),
        );
      }
    };

    window.addEventListener("residoz:token_refreshed", handleTokenRefreshed);
    window.addEventListener("residoz:session_expired", handleAuthReset);
    window.addEventListener("residoz:account_suspended", handleAuthReset);
    return () => {
      window.removeEventListener("residoz:token_refreshed", handleTokenRefreshed);
      window.removeEventListener("residoz:session_expired", handleAuthReset);
      window.removeEventListener("residoz:account_suspended", handleAuthReset);
    };
  }, [dispatch, navigate]);

  const defaultRoute =
    user?.role === "SUPER_ADMIN"
      ? "/admin"
      : user?.role === "PG_ADMIN"
        ? "/dashboard"
        : "/login";

  return (
    <Routes>
      {/* Public Consumer Website Routes (No Auth Guard, Dedicated PublicLayout) */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/pgs" element={<Navigate to="/explore" replace />} />
        <Route path="/pgs/:id" element={<PublicPgDetailPage />} />
        <Route path="/pg/:id" element={<PublicPgDetailPage />} />
        <Route path="/lookup" element={<PropertyLookupPage />} />
        <Route path="/list-your-pg" element={<ListYourPgPage />} />
        <Route path="/manage-your-pg" element={<ManageYourPgPage />} />
        <Route path="/listing-submitted" element={<ListingSubmittedPage />} />
        <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
        <Route path="/privacy" element={<Navigate to="/privacy-policy" replace />} />
        <Route path="/terms-of-service" element={<TermsOfServicePage />} />
        <Route path="/terms" element={<Navigate to="/terms-of-service" replace />} />
        <Route path="/delete-account" element={<DeleteAccountPage />} />
        <Route path="/account-deletion" element={<Navigate to="/delete-account" replace />} />
      </Route>

      <Route
        path="/login"
        element={<LoginPage />}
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
        <Route path="/bed-allocation" element={<BedAllocationRedirect />} />
        <Route path="/room-bed-history" element={<RoomBedHistoryPage />} />
        <Route path="/rents" element={<RentManagementPage />} />
        <Route path="/deposits" element={<SecurityDepositsPage />} />
        <Route path="/admin/deposits" element={<SecurityDepositsPage />} />
        <Route path="/residents" element={<ResidentDirectoryPage />} />
        <Route path="/announcements" element={<AnnouncementsPage />} />
        <Route path="/enquiries" element={<EnquiryManagementPage />} />
        <Route path="/enquiries/:enquiryId" element={<EnquiryDetailPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/subscription" element={<PgSubscriptionPage />} />
        <Route path="/subscription/plans" element={<PgSubscriptionPage defaultTab="plans" />} />
        <Route path="/subscription/history" element={<PgSubscriptionPage defaultTab="history" />} />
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
        <Route path="/admin/listings" element={<FreeListingsPage />} />
        <Route path="/admin/account-deletion-requests" element={<AccountDeletionRequestsPage />} />
        <Route path="/admin/subscriptions" element={<SuperAdminPaymentsPage />} />
        <Route path="/admin/subscriptions/pending" element={<Navigate to="/admin/subscriptions" replace />} />
        <Route path="/admin/subscriptions/tenants" element={<SuperAdminTenantSubscriptionsPage />} />
        <Route path="/admin/subscriptions/plans" element={<SuperAdminPlansPage />} />
      </Route>



      <Route
        path="*"
        element={<Navigate to={isAuthenticated ? defaultRoute : "/"} replace />}
      />
    </Routes>
  );
}

export default App
