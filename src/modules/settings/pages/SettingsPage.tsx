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
  ArrowUpRight,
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
import type {
  UpdateProfileDTO,
  UpdatePgTenantDTO,
} from "../../../types/management.types";
import { ProfileTabView } from "../components/ProfileTabView";
import { OrganizationTabView } from "../components/OrganizationTabView";
import { EditPgModal, EditProfileModal } from "../components/SettingsModals";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";

export default function SettingsPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const tabParam = searchParams.get("tab");
  const activeTab: "profile" | "organization" =
    tabParam === "organization" ? "organization" : "profile";

  const handleTabChange = (tab: "profile" | "organization") => {
    setSearchParams({ tab });
  };

  const { user: authUser } = useAppSelector((state) => state.auth);
  const {
    currentUser,
    profile,
    tenant,
    isUpdating: isProfileUpdating,
    error: profileError,
    successMessage: profileSuccess,
  } = useAppSelector((state) => state.profile);

  const {
    pgTenant,
    isSubmitting: isPgSubmitting,
    error: pgError,
    successMessage: pgSuccess,
  } = useAppSelector((state) => state.pgAdmin);

  const [isEditProfileModalOpen, setIsEditProfileModalOpen] = useState(false);
  const [isEditPgModalOpen, setIsEditPgModalOpen] = useState(false);

  const [profileFormData, setProfileFormData] = useState<UpdateProfileDTO>({
    firstName: "",
    lastName: "",
    gender: "MALE",
    dateOfBirth: "",
    address: { street: "", city: "", state: "", zipCode: "" },
    emergencyContact: { name: "", phone: "", relationship: "" },
    profilePhoto: "",
  });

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
      dateOfBirth: profile?.dateOfBirth
        ? profile.dateOfBirth.split("T")[0]
        : "",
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
    <div className="max-w-7xl mx-auto space-y-4">
      {/* 1. Compact Borderless Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#164E35] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Sliders size={20} />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-[#17251D] tracking-tight leading-tight">
              Settings
            </h1>
            <p className="text-xs text-[#5C6B62]">
              Manage your profile and PG organization details
            </p>
          </div>
        </div>

        {/* Subscription link placed cleanly outside tablist */}
        <button
          type="button"
          onClick={() => navigate("/subscription")}
          className="h-9 px-3.5 rounded-xl border border-[#DCE5DF] bg-white hover:bg-[#F4F7F5] text-[#17251D] text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-[0_1px_2px_rgba(23,37,29,0.03)] transition cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <CreditCard size={14} className="text-[#164E35]" />
          <span>Subscription &amp; Billing</span>
          <ArrowUpRight size={13} className="text-[#6B7A71]" />
        </button>
      </header>

      {/* 2. Clean Two-Tab Navigation (strictly real tabs inside role="tablist") */}
      <div
        role="tablist"
        aria-label="Settings sections"
        className="inline-flex items-center gap-1 p-1 rounded-xl bg-white border border-[#DCE5DF] shadow-[0_1px_2px_rgba(23,37,29,0.03)]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "profile"}
          onClick={() => handleTabChange("profile")}
          className={`h-9 px-3.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
            activeTab === "profile"
              ? "bg-[#164E35] text-white shadow-2xs"
              : "text-[#5C6B62] hover:text-[#17251D] hover:bg-[#F4F7F5]"
          }`}
        >
          <User size={14} />
          <span>Profile</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "organization"}
          onClick={() => handleTabChange("organization")}
          className={`h-9 px-3.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
            activeTab === "organization"
              ? "bg-[#164E35] text-white shadow-2xs"
              : "text-[#5C6B62] hover:text-[#17251D] hover:bg-[#F4F7F5]"
          }`}
        >
          <Building2 size={14} />
          <span>Organization</span>
        </button>
      </div>

      {/* Dismissible Status Alerts */}
      {successAlert && (
        <div className="px-4 py-3 rounded-2xl bg-[#EEF5F0] border border-[#CBEAD6] text-[#1E6042] text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle size={15} className="shrink-0" />
            <span className="font-medium break-words">{successAlert}</span>
          </div>
          <button
            type="button"
            onClick={handleDismissMessages}
            className="p-1 rounded-lg hover:bg-white/70 transition cursor-pointer shrink-0"
            aria-label="Dismiss message"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {errorAlert && (
        <div className="px-4 py-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle size={15} className="shrink-0 text-rose-600" />
            <span className="font-medium break-words">{errorAlert}</span>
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

      {/* Tab Content */}
      {activeTab === "profile" && (
        <ProfileTabView
          displayedUser={displayedUser}
          profile={profile}
          effectiveTenant={effectiveTenant}
          fullName={fullName}
          onEditProfile={openEditProfileModal}
          onSwitchToOrganization={() => handleTabChange("organization")}
        />
      )}

      {activeTab === "organization" && (
        <OrganizationTabView
          effectiveTenant={effectiveTenant}
          onEditPg={openEditPgModal}
          onNavigate={(path) => navigate(path)}
        />
      )}

      {/* Modals */}
      <EditProfileModal
        isOpen={isEditProfileModalOpen}
        onClose={() => setIsEditProfileModalOpen(false)}
        isUpdating={isProfileUpdating}
        formData={profileFormData}
        onChange={setProfileFormData}
        onSubmit={handleSaveProfile}
      />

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
