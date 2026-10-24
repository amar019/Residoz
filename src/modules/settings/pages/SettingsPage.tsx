import React, { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  User,
  Building2,
  Phone,
  Calendar,
  MapPin,
  Edit3,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  X,
  HeartHandshake,
  Shield,
  Layers,
  DoorOpen,
  BedDouble,
  ArrowRight,
  Sparkles,
  Sliders,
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

export default function SettingsPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Active tab state: 'profile' | 'organization'
  const tabParam = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState<"profile" | "organization">(
    tabParam === "organization" ? "organization" : "profile"
  );

  // Sync tab with URL
  const handleTabChange = (tab: "profile" | "organization") => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  // Auth & Profile state
  const { user: authUser } = useAppSelector((state) => state.auth);
  const {
    currentUser,
    profile,
    tenant,
    isLoading: isProfileLoading,
    isUpdating: isProfileUpdating,
    error: profileError,
    successMessage: profileSuccess,
  } = useAppSelector((state) => state.profile);

  // PG Tenant state from pgAdmin slice
  const {
    pgTenant,
    isLoading: isPgLoading,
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

  // Sync profile form data
  useEffect(() => {
    if (profile) {
      setProfileFormData({
        firstName: profile.firstName || "",
        lastName: profile.lastName || "",
        gender: profile.gender || "MALE",
        dateOfBirth: profile.dateOfBirth ? profile.dateOfBirth.split("T")[0] : "",
        address: {
          street: profile.address?.street || "",
          city: profile.address?.city || "",
          state: profile.address?.state || "",
          zipCode: profile.address?.zipCode || "",
        },
        emergencyContact: {
          name: profile.emergencyContact?.name || "",
          phone: profile.emergencyContact?.phone || "",
          relationship: profile.emergencyContact?.relationship || "",
        },
        profilePhoto: profile.profilePhoto || "",
      });
    }
  }, [profile]);

  // Sync PG tenant form data
  useEffect(() => {
    const activeTenant = pgTenant || tenant;
    if (activeTenant) {
      setPgFormData({
        name: activeTenant.name || "",
        contactMobile: activeTenant.contactMobile || "",
      });
    }
  }, [pgTenant, tenant]);

  const handleRefresh = () => {
    dispatch(fetchCurrentUserThunk());
    dispatch(fetchMyTenantThunk());
    dispatch(fetchPgMeThunk());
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
    : displayedUser?.mobile || "Administrator";

  const effectiveTenant = pgTenant || tenant;

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in duration-200">
      {/* Top Page Header */}
      <div className="p-6 bg-white rounded-3xl border border-slate-200/90 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-orange-500 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-orange-500/20 shrink-0">
              <Sliders size={22} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-none">
                Settings & Administration
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Manage your administrator account, contact information, and PG organization branch settings.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={handleRefresh}
              disabled={isProfileLoading || isPgLoading}
              className="h-10 px-3.5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
              title="Refresh settings"
            >
              <RefreshCw
                size={14}
                className={isProfileLoading || isPgLoading ? "animate-spin text-orange-600" : ""}
              />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
          <button
            onClick={() => handleTabChange("profile")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === "profile"
                ? "bg-orange-600 text-white shadow-xs shadow-orange-600/20"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/60"
            }`}
          >
            <User size={15} />
            <span>Admin Profile & Account</span>
          </button>

          <button
            onClick={() => handleTabChange("organization")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === "organization"
                ? "bg-orange-600 text-white shadow-xs shadow-orange-600/20"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/60"
            }`}
          >
            <Building2 size={15} />
            <span>PG Organization & Branch</span>
          </button>
        </div>
      </div>

      {/* Messages */}
      {(profileSuccess || pgSuccess) && (
        <div className="p-4 rounded-2xl bg-orange-50 border border-orange-200 text-orange-800 text-xs flex items-center gap-2 shadow-2xs animate-in fade-in">
          <CheckCircle size={16} className="flex-shrink-0 text-orange-600" />
          <span>{profileSuccess || pgSuccess}</span>
        </div>
      )}

      {(profileError || pgError) && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 shadow-2xs animate-in fade-in">
          <AlertCircle size={16} className="flex-shrink-0 text-rose-600" />
          <span>{profileError || pgError}</span>
        </div>
      )}

      {/* TAB 1: Admin Profile & Account */}
      {activeTab === "profile" && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Admin Hero Card */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6 bg-white border border-slate-200/90 rounded-3xl shadow-2xs">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-orange-500 to-amber-500 flex items-center justify-center text-white text-2xl font-bold shadow-lg shadow-orange-500/20 overflow-hidden shrink-0">
                {profile?.profilePhoto ? (
                  <img
                    src={profile.profilePhoto}
                    alt={fullName}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = "none";
                    }}
                  />
                ) : (
                  fullName[0] || "A"
                )}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-xl font-black text-slate-900 tracking-tight leading-none">
                    {fullName}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-orange-50 text-orange-700 border border-orange-200">
                    {displayedUser?.role || "PG_ADMIN"}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    ● {displayedUser?.status || "ACTIVE"}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5 flex-wrap">
                  <Phone size={12} className="text-orange-600" />
                  <span>{displayedUser?.mobile || "Not specified"}</span>
                  {effectiveTenant?.name && (
                    <>
                      <span className="text-slate-400">•</span>
                      <span className="text-slate-600 font-medium">
                        {effectiveTenant.name}
                      </span>
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setIsEditProfileModalOpen(true)}
                className="h-10 px-4 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white text-xs font-bold flex items-center gap-2 shadow-md shadow-orange-500/20 transition cursor-pointer"
              >
                <Edit3 size={15} />
                <span>Edit Profile</span>
              </button>
            </div>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Personal Details */}
            <div className="md:col-span-2 p-6 bg-white border border-slate-200/90 rounded-3xl space-y-5 shadow-2xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <User size={16} className="text-orange-600" />
                  Personal & Contact Details
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] uppercase text-slate-400 font-bold block mb-1">
                    Full Name
                  </span>
                  <span className="font-semibold text-slate-900">{fullName}</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] uppercase text-slate-400 font-bold block mb-1">
                    Gender
                  </span>
                  <span className="font-semibold text-slate-900">
                    {profile?.gender || "Not specified"}
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] uppercase text-slate-400 font-bold block mb-1">
                    Date of Birth
                  </span>
                  <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                    <Calendar size={13} className="text-orange-600" />
                    {profile?.dateOfBirth
                      ? new Date(profile.dateOfBirth).toLocaleDateString()
                      : "Not specified"}
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] uppercase text-slate-400 font-bold block mb-1">
                    Mobile Number
                  </span>
                  <span className="font-semibold text-slate-900">
                    {displayedUser?.mobile || "Not specified"}
                  </span>
                </div>
              </div>

              {/* Address Details */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <MapPin size={14} className="text-orange-600" />
                  <span>Residential Address</span>
                </div>
                {profile?.address ? (
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {[
                      profile.address.street,
                      profile.address.city,
                      profile.address.state,
                      profile.address.zipCode,
                    ]
                      .filter(Boolean)
                      .join(", ") || "No address on file."}
                  </p>
                ) : (
                  <p className="text-xs text-slate-400 italic">No address on file.</p>
                )}
              </div>

              {/* Emergency Contact */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <HeartHandshake size={14} className="text-orange-600" />
                  <span>Emergency Contact</span>
                </div>
                {profile?.emergencyContact?.name ? (
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
                    <span>
                      Name: <strong className="text-slate-900">{profile.emergencyContact.name}</strong>
                    </span>
                    <span>
                      Phone: <strong className="text-slate-900">{profile.emergencyContact.phone}</strong>
                    </span>
                    {profile.emergencyContact.relationship && (
                      <span>
                        Relation:{" "}
                        <strong className="text-slate-900">
                          {profile.emergencyContact.relationship}
                        </strong>
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">No emergency contact provided.</p>
                )}
              </div>
            </div>

            {/* Account Privileges & Security */}
            <div className="p-6 bg-white border border-slate-200/90 rounded-3xl space-y-5 shadow-2xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Shield size={16} className="text-emerald-600" />
                  Security & Privileges
                </h3>
              </div>

              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-100 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-emerald-800">
                      Authorized Administrator
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-white text-emerald-700 border border-emerald-200">
                      Full Access
                    </span>
                  </div>
                  <p className="text-xs text-emerald-700 leading-relaxed">
                    You have administrative control over properties, rooms, beds, resident records, and collections for your PG organization.
                  </p>
                </div>

                <div className="text-xs text-slate-500 space-y-2.5 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Account Role</span>
                    <span className="font-semibold text-slate-800 font-mono">
                      {displayedUser?.role || "PG_ADMIN"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Status</span>
                    <span className="font-semibold text-emerald-700">
                      ● Active Session
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Linked Tenant</span>
                    <span className="font-semibold text-slate-800">
                      {effectiveTenant?.code || "PG_TENANT"}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleTabChange("organization")}
                  className="w-full h-10 px-4 rounded-xl border border-orange-200/80 bg-orange-50 hover:bg-orange-100/80 text-orange-700 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <span>View Organization Settings</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PG Organization & Branch Settings */}
      {activeTab === "organization" && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* PG Tenant Overview Card */}
          <div className="p-6 bg-white rounded-3xl border border-slate-200/90 shadow-2xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-orange-500 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-orange-500/25 shrink-0">
                  <Building2 size={28} />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-xl font-black text-slate-900 tracking-tight leading-none">
                      {effectiveTenant?.name || "Assigned PG Organization"}
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-orange-50 text-orange-700 border border-orange-200">
                      {effectiveTenant?.code || "PG_TENANT"}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      ● {effectiveTenant?.status || "ACTIVE"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 flex items-center gap-2 flex-wrap">
                    <Phone size={12} className="text-orange-600" />
                    <span>{effectiveTenant?.contactMobile || "+919876543210"}</span>
                    <span className="text-slate-400">•</span>
                    <span>Official Branch Contact</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                <button
                  onClick={() => setIsEditPgModalOpen(true)}
                  className="h-10 px-4 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white text-xs font-bold flex items-center gap-2 shadow-md shadow-orange-500/20 transition cursor-pointer"
                >
                  <Edit3 size={15} />
                  <span>Update PG Details</span>
                </button>
              </div>
            </div>

            {/* Quick Navigation to PG Resources */}
            <div className="space-y-3 pt-1">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Management Modules & Resources
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                <button
                  type="button"
                  onClick={() => navigate("/properties")}
                  className="p-4 rounded-2xl bg-slate-50 hover:bg-orange-50/50 border border-slate-200/80 hover:border-orange-200 text-left transition cursor-pointer group space-y-1.5"
                >
                  <div className="w-8 h-8 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-orange-600 group-hover:scale-105 transition">
                    <Building2 size={16} />
                  </div>
                  <p className="text-xs font-bold text-slate-900 group-hover:text-orange-600 transition">
                    Property Portfolio
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Manage properties, addresses, and rules
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => navigate("/buildings-floors")}
                  className="p-4 rounded-2xl bg-slate-50 hover:bg-orange-50/50 border border-slate-200/80 hover:border-orange-200 text-left transition cursor-pointer group space-y-1.5"
                >
                  <div className="w-8 h-8 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-orange-600 group-hover:scale-105 transition">
                    <Layers size={16} />
                  </div>
                  <p className="text-xs font-bold text-slate-900 group-hover:text-orange-600 transition">
                    Buildings & Floors
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Configure blocks, floors, and layouts
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => navigate("/rooms-beds")}
                  className="p-4 rounded-2xl bg-slate-50 hover:bg-orange-50/50 border border-slate-200/80 hover:border-orange-200 text-left transition cursor-pointer group space-y-1.5"
                >
                  <div className="w-8 h-8 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-orange-600 group-hover:scale-105 transition">
                    <DoorOpen size={16} />
                  </div>
                  <p className="text-xs font-bold text-slate-900 group-hover:text-orange-600 transition">
                    Rooms & Beds
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Room sharings, amenities, and bed states
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => navigate("/bed-allocation")}
                  className="p-4 rounded-2xl bg-slate-50 hover:bg-orange-50/50 border border-slate-200/80 hover:border-orange-200 text-left transition cursor-pointer group space-y-1.5"
                >
                  <div className="w-8 h-8 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-orange-600 group-hover:scale-105 transition">
                    <BedDouble size={16} />
                  </div>
                  <p className="text-xs font-bold text-slate-900 group-hover:text-orange-600 transition">
                    Bed Allocations
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Assign beds, set rent terms, and release
                  </p>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      {isEditProfileModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4"
        >
          <div className="w-full max-w-lg bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-7 shadow-2xl space-y-5 animate-in fade-in duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-center text-orange-600">
                  <Edit3 size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Update Admin Profile</h3>
                  <p className="text-xs text-slate-500">Edit your personal and contact details</p>
                </div>
              </div>
              <button
                onClick={() => setIsEditProfileModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700">First Name</label>
                  <input
                    type="text"
                    required
                    value={profileFormData.firstName || ""}
                    onChange={(e) =>
                      setProfileFormData({ ...profileFormData, firstName: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700">Last Name</label>
                  <input
                    type="text"
                    required
                    value={profileFormData.lastName || ""}
                    onChange={(e) =>
                      setProfileFormData({ ...profileFormData, lastName: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700">Gender</label>
                  <select
                    value={profileFormData.gender || "MALE"}
                    onChange={(e) =>
                      setProfileFormData({ ...profileFormData, gender: e.target.value as any })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white"
                  >
                    <option value="MALE">MALE</option>
                    <option value="FEMALE">FEMALE</option>
                    <option value="OTHER">OTHER</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700">Date of Birth</label>
                  <input
                    type="date"
                    value={profileFormData.dateOfBirth || ""}
                    onChange={(e) =>
                      setProfileFormData({ ...profileFormData, dateOfBirth: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-orange-500 focus:bg-white"
                  />
                </div>
              </div>

              {/* Address Fields */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                <span className="text-[11px] font-bold text-slate-700 block">Address Details</span>
                <input
                  type="text"
                  placeholder="Street"
                  value={profileFormData.address?.street || ""}
                  onChange={(e) =>
                    setProfileFormData({
                      ...profileFormData,
                      address: { ...profileFormData.address, street: e.target.value },
                    })
                  }
                  className="w-full h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="City"
                    value={profileFormData.address?.city || ""}
                    onChange={(e) =>
                      setProfileFormData({
                        ...profileFormData,
                        address: { ...profileFormData.address, city: e.target.value },
                      })
                    }
                    className="w-full h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                  <input
                    type="text"
                    placeholder="State"
                    value={profileFormData.address?.state || ""}
                    onChange={(e) =>
                      setProfileFormData({
                        ...profileFormData,
                        address: { ...profileFormData.address, state: e.target.value },
                      })
                    }
                    className="w-full h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                  <input
                    type="text"
                    placeholder="Zip Code"
                    value={profileFormData.address?.zipCode || ""}
                    onChange={(e) =>
                      setProfileFormData({
                        ...profileFormData,
                        address: { ...profileFormData.address, zipCode: e.target.value },
                      })
                    }
                    className="w-full h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              {/* Emergency Contact */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                <span className="text-[11px] font-bold text-slate-700 block">Emergency Contact</span>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="Contact Name"
                    value={profileFormData.emergencyContact?.name || ""}
                    onChange={(e) =>
                      setProfileFormData({
                        ...profileFormData,
                        emergencyContact: {
                          ...profileFormData.emergencyContact,
                          name: e.target.value,
                        },
                      })
                    }
                    className="w-full h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                  <input
                    type="tel"
                    placeholder="Phone"
                    value={profileFormData.emergencyContact?.phone || ""}
                    onChange={(e) =>
                      setProfileFormData({
                        ...profileFormData,
                        emergencyContact: {
                          ...profileFormData.emergencyContact,
                          phone: e.target.value,
                        },
                      })
                    }
                    className="w-full h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                  <input
                    type="text"
                    placeholder="Relationship"
                    value={profileFormData.emergencyContact?.relationship || ""}
                    onChange={(e) =>
                      setProfileFormData({
                        ...profileFormData,
                        emergencyContact: {
                          ...profileFormData.emergencyContact,
                          relationship: e.target.value,
                        },
                      })
                    }
                    className="w-full h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              {/* Profile Photo URL */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700">
                  Profile Photo URL (optional)
                </label>
                <input
                  type="url"
                  placeholder="https://example.com/photo.jpg"
                  value={profileFormData.profilePhoto || ""}
                  onChange={(e) =>
                    setProfileFormData({ ...profileFormData, profilePhoto: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditProfileModalOpen(false)}
                  className="flex-1 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isProfileUpdating}
                  className="flex-1 h-10 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-orange-500/20 transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  {isProfileUpdating ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit PG Tenant Modal */}
      {isEditPgModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4"
        >
          <div className="w-full max-w-md bg-white border border-slate-200/90 rounded-3xl p-6 shadow-2xl space-y-5 animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-center text-orange-600">
                  <Building2 size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Update PG Details</h3>
                  <p className="text-xs text-slate-500">Update organization contact details</p>
                </div>
              </div>
              <button
                onClick={() => setIsEditPgModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSavePgTenant} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700">PG Tenant Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Alpha PG - Premium Branch"
                  value={pgFormData.name || ""}
                  onChange={(e) => setPgFormData({ ...pgFormData, name: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700">
                  Contact Phone Number
                </label>
                <input
                  type="tel"
                  required
                  placeholder="+919876543210"
                  value={pgFormData.contactMobile || ""}
                  onChange={(e) => setPgFormData({ ...pgFormData, contactMobile: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditPgModalOpen(false)}
                  className="flex-1 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPgSubmitting}
                  className="flex-1 h-10 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-orange-500/20 transition cursor-pointer"
                >
                  {isPgSubmitting ? "Updating..." : "Save PG Details"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
