import React, { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  User,
  Building2,
  CheckCircle,
  AlertCircle,
  Sliders,
  CreditCard,
  X,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../../Redux/store";
import {
  fetchCurrentUserThunk,
  updateProfileThunk,
  fetchMyTenantThunk,
  clearProfileMessages,
} from "../../profile/profileSlice";
import {
  fetchPgMeThunk,
  updatePgMeThunk,
  clearPgAdminMessages,
} from "../../pgAdmin/pgAdminSlice";
import type { UpdateProfileDTO, UpdatePgTenantDTO } from "../../../types/management.types";
import { ProfileTabView } from "../components/ProfileTabView";
import { OrganizationTabView } from "../components/OrganizationTabView";
import { EditPgModal, EditProfileModal } from "../components/SettingsModals";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";

export default function SettingsPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Active tab derived directly from URL query param ('profile' | 'organization')
  const tabParam = searchParams.get("tab");
  const activeTab: "profile" | "organization" =
    tabParam === "organization" ? "organization" : "profile";

  // Sync tab with URL
  const handleTabChange = (tab: "profile" | "organization") => {
    setSearchParams({ tab });
  };

  // Auth & Profile state
  const { user: authUser } = useAppSelector((state) => state.auth);
  const {
    currentUser,
    profile,
    tenant,
    isUpdating: isProfileUpdating,
    error: profileError,
    successMessage: profileSuccess,
  } = useAppSelector((state) => state.profile);

  // PG Tenant state from pgAdmin slice
  const {
    pgTenant,
    isSubmitting: isPgSubmitting,
    error: pgError,
    successMessage: pgSuccess,
  } = useAppSelector((state) => state.pgAdmin);

  // Modal states
  const [isEditProfileModalOpen, setIsEditProfileModalOpen] = useState(false);
  const [isEditPgModalOpen, setIsEditPgModalOpen] = useState(false);

  // Profile Form Data
  const [profileFormData, setProfileFormData] = useState<UpdateProfileDTO>({
    firstName: "",
    lastName: "",
    gender: "MALE",
    dateOfBirth: "",
    address: { street: "", city: "", state: "", zipCode: "" },
    emergencyContact: { name: "", phone: "", relationship: "" },
    profilePhoto: "",
  });

  // PG Tenant Form Data
  const [pgFormData, setPgFormData] = useState<UpdatePgTenantDTO>({
    name: "",
    contactMobile: "",
  });

  useEffect(() => {
    dispatch(fetchCurrentUserThunk());
    dispatch(fetchMyTenantThunk());
    dispatch(fetchPgMeThunk());
  }, [dispatch]);

  const openEditProfileModal = () => {
    setProfileFormData({
      firstName: profile?.firstName || "",
      lastName: profile?.lastName || "",
      gender: profile?.gender || "MALE",
      dateOfBirth: profile?.dateOfBirth ? profile.dateOfBirth.split("T")[0] : "",
      address: {
        street: profile?.address?.street || "",
        city: profile?.address?.city || "",
        state: profile?.address?.state || "",
        zipCode: profile?.address?.zipCode || "",
      },
      emergencyContact: {
        name: profile?.emergencyContact?.name || "",
        phone: profile?.emergencyContact?.phone || "",
        relationship: profile?.emergencyContact?.relationship || "",
      },
      profilePhoto: profile?.profilePhoto || "",
    });
    setIsEditProfileModalOpen(true);
  };

  const openEditPgModal = () => {
    const activeTenant = pgTenant || tenant;
    setPgFormData({
      name: activeTenant?.name || "",
      contactMobile: formatPhoneDisplay(activeTenant?.contactMobile),
    });
    setIsEditPgModalOpen(true);
  };

  const handleDismissMessages = () => {
    dispatch(clearProfileMessages());
    dispatch(clearPgAdminMessages());
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await dispatch(updateProfileThunk(profileFormData));
    if (updateProfileThunk.fulfilled.match(result)) {
      setIsEditProfileModalOpen(false);
      setTimeout(() => dispatch(clearProfileMessages()), 4000);
    }
  };

  const handleSavePgTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await dispatch(updatePgMeThunk(pgFormData));
    if (updatePgMeThunk.fulfilled.match(result)) {
      setIsEditPgModalOpen(false);
      dispatch(fetchMyTenantThunk());
      setTimeout(() => dispatch(clearPgAdminMessages()), 4000);
    }
  };

  const displayedUser = currentUser || authUser;
  const fullName = profile?.firstName
    ? `${profile.firstName} ${profile.lastName || ""}`.trim()
    : formatPhoneDisplay(displayedUser?.mobile) || "Administrator";

  const effectiveTenant = pgTenant || tenant;
  const successAlert = profileSuccess || pgSuccess;
  const errorAlert = profileError || pgError;

  return (
    <div className="max-w-6xl mx-auto space-y-4 sm:space-y-6 pb-6 sm:pb-2 animate-in fade-in duration-200">
      {/* Top Page Header */}
      <div className="p-4 sm:p-6 bg-white rounded-2xl sm:rounded-3xl border border-[#D9DED7] shadow-2xs space-y-3.5 sm:space-y-4">
        <div className="flex items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-[#28513D] flex items-center justify-center text-white shadow-lg shadow-[#28513D]/20 shrink-0">
              <Sliders size={18} className="sm:w-[22px] sm:h-[22px]" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl font-black text-[#17251D] tracking-tight leading-tight truncate">
                Settings & Administration
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 sm:mt-1 line-clamp-2">
                Manage your administrator account, contact details, and PG branch settings.
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Tabs: Segmented control fits 320px+ mobile viewports cleanly */}
        <div className="pt-2.5 border-t border-[#D9DED7]">
          <div
            role="tablist"
            aria-label="Settings sections"
            className="grid grid-cols-3 sm:inline-flex gap-1 p-1 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "profile"}
              onClick={() => handleTabChange("profile")}
              className={`min-h-[40px] sm:min-h-[38px] px-2 sm:px-4 rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap transition cursor-pointer ${
                activeTab === "profile"
                  ? "bg-[#28513D] text-white shadow-xs shadow-[#28513D]/20"
                  : "text-slate-600 hover:text-[#17251D] hover:bg-white/60"
              }`}
            >
              <User size={14} className="shrink-0" />
              <span className="sm:hidden">Profile</span>
              <span className="hidden sm:inline">Admin Profile & Account</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "organization"}
              onClick={() => handleTabChange("organization")}
              className={`min-h-[40px] sm:min-h-[38px] px-2 sm:px-4 rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap transition cursor-pointer ${
                activeTab === "organization"
                  ? "bg-[#28513D] text-white shadow-xs shadow-[#28513D]/20"
                  : "text-slate-600 hover:text-[#17251D] hover:bg-white/60"
              }`}
            >
              <Building2 size={14} className="shrink-0" />
              <span className="sm:hidden">PG Branch</span>
              <span className="hidden sm:inline">PG Organization & Branch</span>
            </button>

            <button
              type="button"
              onClick={() => navigate("/subscription")}
              className="min-h-[40px] sm:min-h-[38px] px-2 sm:px-4 rounded-xl text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap transition cursor-pointer text-slate-600 hover:text-[#17251D] hover:bg-white/60"
            >
              <CreditCard size={14} className="shrink-0" />
              <span className="sm:hidden">Billing</span>
              <span className="hidden sm:inline">Subscription & Billing</span>
            </button>
          </div>
        </div>
      </div>

      {/* Dismissible Status Alerts */}
      {successAlert && (
        <div className="p-3.5 sm:p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] text-[#28513D] text-xs flex items-center justify-between gap-3 shadow-2xs animate-in fade-in">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle size={16} className="shrink-0 text-[#28513D]" />
            <span className="break-words">{successAlert}</span>
          </div>
          <button
            type="button"
            onClick={handleDismissMessages}
            className="p-1 rounded-lg hover:bg-white/70 text-[#28513D] transition cursor-pointer shrink-0"
            aria-label="Dismiss message"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {errorAlert && (
        <div className="p-3.5 sm:p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between gap-3 shadow-2xs animate-in fade-in">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle size={16} className="shrink-0 text-rose-600" />
            <span className="break-words">{errorAlert}</span>
          </div>
          <button
            type="button"
            onClick={handleDismissMessages}
            className="p-1 rounded-lg hover:bg-rose-100 text-rose-700 transition cursor-pointer shrink-0"
            aria-label="Dismiss error"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* TAB 1: Admin Profile & Account */}
      {activeTab === "profile" && (
        <ProfileTabView
          displayedUser={displayedUser}
          profile={profile}
          effectiveTenant={effectiveTenant}
          fullName={fullName}
          onEditProfile={openEditProfileModal}
          onSwitchToOrganization={() => handleTabChange("organization")}
          onNavigateToSubscription={() => navigate("/subscription")}
        />
      )}

      {/* TAB 2: PG Organization & Branch Settings */}
      {activeTab === "organization" && (
        <OrganizationTabView
          effectiveTenant={effectiveTenant}
          onEditPg={openEditPgModal}
          onNavigate={(path) => navigate(path)}
        />
      )}

      {/* Edit Profile Modal */}
      <EditProfileModal
        isOpen={isEditProfileModalOpen}
        onClose={() => setIsEditProfileModalOpen(false)}
        isUpdating={isProfileUpdating}
        formData={profileFormData}
        onChange={setProfileFormData}
        onSubmit={handleSaveProfile}
      />

      {/* Edit PG Tenant Modal */}
      <EditPgModal
        isOpen={isEditPgModalOpen}
        onClose={() => setIsEditPgModalOpen(false)}
        isSubmitting={isPgSubmitting}
        formData={pgFormData}
        onChange={setPgFormData}
        onSubmit={handleSavePgTenant}
      />
    </div>
  );
}
