import React, { useState, useEffect } from "react";
import {
  User,
  Building,
  Phone,
  Calendar,
  MapPin,
  Edit3,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  X,
  HeartHandshake,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../../Redux/store";
import {
  fetchCurrentUserThunk,
  updateProfileThunk,
  fetchMyTenantThunk,
  clearProfileMessages,
} from "../profileSlice";
import type { UpdateProfileDTO } from "../../../types/management.types";

export default function UserProfileSection() {
  const dispatch = useAppDispatch();
  const { user: authUser } = useAppSelector((state) => state.auth);
  const { currentUser, profile, tenant, isLoading, isUpdating, error, successMessage } =
    useAppSelector((state) => state.profile);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [formData, setFormData] = useState<UpdateProfileDTO>({
    firstName: "",
    lastName: "",
    gender: "MALE",
    dateOfBirth: "",
    address: { street: "", city: "", state: "", zipCode: "" },
    emergencyContact: { name: "", phone: "", relationship: "" },
    profilePhoto: "",
  });

  useEffect(() => {
    dispatch(fetchCurrentUserThunk());
    if (authUser?.role === "PG_ADMIN" || authUser?.role === "PG_USER") {
      dispatch(fetchMyTenantThunk());
    }
  }, [dispatch, authUser?.role]);

  useEffect(() => {
    if (profile) {
      setFormData({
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

  const handleRefresh = () => {
    dispatch(fetchCurrentUserThunk());
    if (authUser?.role === "PG_ADMIN" || authUser?.role === "PG_USER") {
      dispatch(fetchMyTenantThunk());
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await dispatch(updateProfileThunk(formData));
    if (updateProfileThunk.fulfilled.match(result)) {
      setIsEditModalOpen(false);
      setTimeout(() => dispatch(clearProfileMessages()), 4000);
    }
  };

  const displayedUser = currentUser || authUser;
  const fullName = profile?.firstName
    ? `${profile.firstName} ${profile.lastName || ""}`.trim()
    : displayedUser?.mobile || "User";

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Header Card (White & Orange) */}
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
              fullName[0] || "U"
            )}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-black text-slate-900 tracking-tight leading-none">{fullName}</h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-orange-50 text-orange-700 border border-orange-200">
                {displayedUser?.role || "USER"}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-orange-50 text-orange-700 border border-orange-200">
                ● {displayedUser?.status || "ACTIVE"}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5 flex-wrap">
              <Phone size={12} className="text-orange-600" />
              <span>{displayedUser?.mobile || "Not specified"}</span>
              {tenant?.name && (
                <>
                  <span className="text-slate-400">•</span>
                  <span className="text-slate-600 font-medium">{tenant.name}</span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleRefresh}
            disabled={isLoading}
            className="h-10 px-3.5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
            title="Refresh profile data"
          >
            <RefreshCw size={14} className={isLoading ? "animate-spin text-orange-600" : ""} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            onClick={() => setIsEditModalOpen(true)}
            className="h-10 px-4 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white text-xs font-bold flex items-center gap-2 shadow-md shadow-orange-500/20 transition cursor-pointer"
          >
            <Edit3 size={15} /> Edit Profile
          </button>
        </div>
      </div>

      {/* Messages */}
      {successMessage && (
        <div className="p-4 rounded-2xl bg-orange-50 border border-orange-200 text-orange-800 text-xs flex items-center gap-2 shadow-2xs animate-in fade-in">
          <CheckCircle size={16} className="flex-shrink-0 text-orange-600" />
          <span>{successMessage}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 shadow-2xs animate-in fade-in">
          <AlertCircle size={16} className="flex-shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Grid: Profile Details + Assigned Tenant */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Personal Details (White Card) */}
        <div className="md:col-span-2 p-6 bg-white border border-slate-200/90 rounded-3xl space-y-5 shadow-2xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <User size={16} className="text-orange-600" />
              Personal & Contact Information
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
                {displayedUser?.mobile || "+919876543210"}
              </span>
            </div>
          </div>

          {/* Address Information */}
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

        {/* Assigned Tenant / Organization Profile (White Card) */}
        <div className="p-6 bg-white border border-slate-200/90 rounded-3xl space-y-5 shadow-2xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Building size={16} className="text-orange-600" />
              Assigned PG Organization
            </h3>
          </div>

          {tenant ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-orange-50/60 border border-orange-100 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-white text-orange-700 border border-orange-200">
                    {tenant.code || "PG001"}
                  </span>
                  <span className="text-[11px] text-orange-700 font-semibold">
                    ● {tenant.status || "ACTIVE"}
                  </span>
                </div>
                <h4 className="text-base font-bold text-slate-900 leading-tight">
                  {tenant.name || "Assigned PG Organization"}
                </h4>
                {tenant.contactMobile && (
                  <p className="text-xs text-slate-600 flex items-center gap-1.5">
                    <Phone size={12} className="text-orange-600" />
                    <span>{tenant.contactMobile}</span>
                  </p>
                )}
              </div>

              <div className="text-xs text-slate-500 space-y-1 leading-relaxed bg-slate-50 p-3 rounded-2xl border border-slate-100">
                <p className="font-medium text-slate-700">Account Access</p>
                <p>Your profile is linked to this organization with authorized administrative access.</p>
              </div>
            </div>
          ) : (
            <div className="p-6 text-center rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
              <Building size={28} className="mx-auto text-slate-400" />
              <p className="text-xs text-slate-600 font-medium">
                {tenant?.name || "No organization linked to this account"}
              </p>
              <button
                onClick={() => dispatch(fetchMyTenantThunk())}
                className="mt-2 text-xs text-orange-600 hover:text-orange-700 font-medium underline cursor-pointer"
              >
                Fetch tenant details
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Edit Profile Modal (White & Orange) */}
      {isEditModalOpen && (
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
                  <h3 className="text-base font-bold text-slate-900">Update Profile</h3>
                  <p className="text-xs text-slate-500">Edit your personal and contact details</p>
                </div>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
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
                    value={formData.firstName || ""}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700">Last Name</label>
                  <input
                    type="text"
                    required
                    value={formData.lastName || ""}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700">Gender</label>
                  <select
                    value={formData.gender || "MALE"}
                    onChange={(e) =>
                      setFormData({ ...formData, gender: e.target.value as any })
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
                    value={formData.dateOfBirth || ""}
                    onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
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
                  value={formData.address?.street || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      address: { ...formData.address, street: e.target.value },
                    })
                  }
                  className="w-full h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="City"
                    value={formData.address?.city || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        address: { ...formData.address, city: e.target.value },
                      })
                    }
                    className="w-full h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                  <input
                    type="text"
                    placeholder="State"
                    value={formData.address?.state || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        address: { ...formData.address, state: e.target.value },
                      })
                    }
                    className="w-full h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                  <input
                    type="text"
                    placeholder="Zip Code"
                    value={formData.address?.zipCode || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        address: { ...formData.address, zipCode: e.target.value },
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
                    value={formData.emergencyContact?.name || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        emergencyContact: { ...formData.emergencyContact, name: e.target.value },
                      })
                    }
                    className="w-full h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                  <input
                    type="tel"
                    placeholder="Phone"
                    value={formData.emergencyContact?.phone || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        emergencyContact: { ...formData.emergencyContact, phone: e.target.value },
                      })
                    }
                    className="w-full h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                  <input
                    type="text"
                    placeholder="Relationship"
                    value={formData.emergencyContact?.relationship || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        emergencyContact: {
                          ...formData.emergencyContact,
                          relationship: e.target.value,
                        },
                      })
                    }
                    className="w-full h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              {/* Photo URL */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700">
                  Profile Photo URL (optional)
                </label>
                <input
                  type="url"
                  placeholder="https://example.com/photo.jpg"
                  value={formData.profilePhoto || ""}
                  onChange={(e) => setFormData({ ...formData, profilePhoto: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-slate-50/80 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-500 focus:bg-white"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="flex-1 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="flex-1 h-10 rounded-xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-orange-500/20 transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  {isUpdating ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
