import React, { useState, useEffect } from "react";
import {
  Building2,
  Users,
  UserPlus,
  Edit,
  Shield,
  Phone,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  X,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../../Redux/store";
import {
  fetchPgMeThunk,
  updatePgMeThunk,
  fetchPgUsersThunk,
  createPgUserThunk,
  updatePgUserThunk,
  updatePgUserStatusThunk,
  setStatusFilter,
  setSelectedResident,
  clearPgAdminMessages,
} from "../pgAdminSlice";
import type {
  CreatePgUserDTO,
  UpdatePgTenantDTO,
  UpdateProfileDTO,
  UserStatus,
  PgResidentUser,
} from "../../../types/management.types";

export default function PgAdminSection() {
  const dispatch = useAppDispatch();
  const {
    pgTenant,
    residents,
    selectedResident,
    statusFilter,
    isLoading,
    isSubmitting,
    error,
    successMessage,
  } = useAppSelector((state) => state.pgAdmin);

  // Modal states
  const [isEditPgModalOpen, setIsEditPgModalOpen] = useState(false);
  const [isOnboardUserModalOpen, setIsOnboardUserModalOpen] = useState(false);
  const [isEditUserModalOpen, setIsEditUserModalOpen] = useState(false);

  // PG tenant edit form
  const [pgFormData, setPgFormData] = useState<UpdatePgTenantDTO>({
    name: "",
    contactMobile: "",
  });

  // Onboard user form
  const [onboardFormData, setOnboardFormData] = useState<CreatePgUserDTO>({
    mobile: "",
    password: "",
    firstName: "",
    lastName: "",
    gender: "MALE",
    dateOfBirth: "",
  });

  // Edit user profile form
  const [editUserFormData, setEditUserFormData] = useState<UpdateProfileDTO>({
    firstName: "",
    lastName: "",
    gender: "MALE",
    dateOfBirth: "",
    address: { street: "", city: "", state: "", zipCode: "" },
    emergencyContact: { name: "", phone: "", relationship: "" },
  });

  useEffect(() => {
    dispatch(fetchPgMeThunk());
    dispatch(fetchPgUsersThunk(statusFilter === "ALL" ? undefined : statusFilter));
  }, [dispatch, statusFilter]);

  useEffect(() => {
    if (pgTenant) {
      setPgFormData({
        name: pgTenant.name || "",
        contactMobile: pgTenant.contactMobile || "",
      });
    }
  }, [pgTenant]);

  const handleRefresh = () => {
    dispatch(fetchPgMeThunk());
    dispatch(fetchPgUsersThunk(statusFilter === "ALL" ? undefined : statusFilter));
  };

  const handleUpdatePg = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await dispatch(updatePgMeThunk(pgFormData));
    if (updatePgMeThunk.fulfilled.match(result)) {
      setIsEditPgModalOpen(false);
      setTimeout(() => dispatch(clearPgAdminMessages()), 4000);
    }
  };

  const handleOnboardUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await dispatch(createPgUserThunk(onboardFormData));
    if (createPgUserThunk.fulfilled.match(result)) {
      setIsOnboardUserModalOpen(false);
      setOnboardFormData({
        mobile: "",
        password: "",
        firstName: "",
        lastName: "",
        gender: "MALE",
        dateOfBirth: "",
      });
      setTimeout(() => dispatch(clearPgAdminMessages()), 4000);
    }
  };

  const openEditResidentModal = (resident: PgResidentUser) => {
    dispatch(setSelectedResident(resident));
    setEditUserFormData({
      firstName: resident.profile?.firstName || "",
      lastName: resident.profile?.lastName || "",
      gender: resident.profile?.gender || "MALE",
      dateOfBirth: resident.profile?.dateOfBirth ? resident.profile.dateOfBirth.split("T")[0] : "",
      address: {
        street: resident.profile?.address?.street || "",
        city: resident.profile?.address?.city || "",
        state: resident.profile?.address?.state || "",
        zipCode: resident.profile?.address?.zipCode || "",
      },
      emergencyContact: {
        name: resident.profile?.emergencyContact?.name || "",
        phone: resident.profile?.emergencyContact?.phone || "",
        relationship: resident.profile?.emergencyContact?.relationship || "",
      },
    });
    setIsEditUserModalOpen(true);
  };

  const handleUpdateResident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedResident) return;
    const result = await dispatch(
      updatePgUserThunk({ userId: selectedResident._id, profileData: editUserFormData }),
    );
    if (updatePgUserThunk.fulfilled.match(result)) {
      setIsEditUserModalOpen(false);
      setTimeout(() => dispatch(clearPgAdminMessages()), 4000);
    }
  };

  const handleStatusChange = (userId: string, newStatus: UserStatus) => {
    dispatch(updatePgUserStatusThunk({ userId, status: newStatus }));
    setTimeout(() => dispatch(clearPgAdminMessages()), 4000);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
      case "INACTIVE":
        return "bg-slate-500/15 text-slate-400 border-slate-500/30";
      case "SUSPENDED":
        return "bg-rose-500/15 text-rose-400 border-rose-500/30";
      case "PENDING":
        return "bg-amber-500/15 text-amber-400 border-amber-500/30";
      default:
        return "bg-slate-500/15 text-slate-300 border-slate-500/30";
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Assigned PG Tenant Overview Card */}
      <div className="p-6 bg-slate-900/90 border border-slate-800 rounded-3xl space-y-4 backdrop-blur-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
              <Building2 size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white">
                  {pgTenant?.name || "Assigned PG Organization"}
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  {pgTenant?.code || "PG_TENANT"}
                </span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getStatusBadge(pgTenant?.status || "ACTIVE")}`}>
                  ● {pgTenant?.status || "ACTIVE"}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-2">
                <Phone size={12} className="text-slate-500" />
                <span>{pgTenant?.contactMobile || "+919876543210"}</span>
                <span className="text-slate-600">•</span>
                <span className="font-mono text-slate-400">GET /api/pg/me</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleRefresh}
              disabled={isLoading}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition cursor-pointer"
              title="Refresh PG details"
            >
              <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} />
            </button>
            <button
              onClick={() => setIsEditPgModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Edit size={13} /> Update PG Details
            </button>
            <button
              onClick={() => setIsOnboardUserModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-2 shadow-md shadow-emerald-600/20 transition cursor-pointer"
            >
              <UserPlus size={14} /> Onboard Resident
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between text-xs text-slate-400 gap-2">
          <div className="flex items-center gap-2">
            <Shield size={14} className="text-emerald-400" />
            <span>Strict tenant isolation automatically enforced by <code>req.user.tenantId</code>.</span>
          </div>
          <span className="text-[11px] font-mono text-slate-500">Security: Role PG_ADMIN</span>
        </div>
      </div>

      {/* Messages */}
      {successMessage && (
        <div className="p-3.5 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2 animate-in fade-in">
          <CheckCircle size={15} className="flex-shrink-0 text-emerald-400" />
          <span>{successMessage}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-950/40 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2 animate-in fade-in">
          <AlertCircle size={15} className="flex-shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Residents Management Section */}
      <div className="p-6 bg-slate-900/70 border border-slate-800 rounded-3xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Users size={18} className="text-indigo-400" />
              Tenant Residents & Seekers
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              List of all users inside your PG organization (<code>GET /api/pg/users</code>).
            </p>
          </div>

          {/* Status Filter Pills */}
          <div className="flex items-center gap-1.5 bg-slate-950/60 p-1 rounded-2xl border border-slate-800">
            {["ALL", "ACTIVE", "INACTIVE", "SUSPENDED", "PENDING"].map((status) => (
              <button
                key={status}
                onClick={() => dispatch(setStatusFilter(status))}
                className={`px-3 py-1 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  statusFilter === status
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* Residents Table / List */}
        {isLoading && residents.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            <RefreshCw size={24} className="animate-spin mx-auto text-emerald-500 mb-2" />
            Loading residents...
          </div>
        ) : residents.length === 0 ? (
          <div className="p-12 text-center rounded-2xl bg-slate-950/40 border border-slate-800/60 space-y-3">
            <Users size={32} className="mx-auto text-slate-600" />
            <p className="text-sm font-semibold text-slate-300">No residents found</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              No users matching the status filter "{statusFilter}". Onboard a resident using the button above.
            </p>
            <button
              onClick={() => setIsOnboardUserModalOpen(true)}
              className="mt-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <UserPlus size={14} /> Onboard Resident
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950/50 text-[10px] uppercase font-bold text-slate-500 border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Resident</th>
                  <th className="py-3 px-4">Mobile</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Emergency Contact</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {residents.map((resident) => {
                  const residentName = resident.profile
                    ? `${resident.profile.firstName} ${resident.profile.lastName}`.trim()
                    : "Resident";

                  return (
                    <tr key={resident._id} className="hover:bg-slate-800/30 transition">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-slate-200">
                            {resident.profile?.firstName?.[0] || "U"}
                          </div>
                          <div>
                            <span className="font-semibold text-white block">
                              {residentName}
                            </span>
                            <span className="text-[10px] text-slate-500 font-mono">
                              ID: {resident._id.slice(-6)}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-200">
                        {resident.mobile}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                          {resident.role || "PG_USER"}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          value={resident.status}
                          onChange={(e) =>
                            handleStatusChange(resident._id, e.target.value as UserStatus)
                          }
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold border focus:outline-none cursor-pointer bg-slate-900 ${getStatusBadge(
                            resident.status,
                          )}`}
                          title="Update resident status (PATCH /api/pg/users/:userId/status)"
                        >
                          <option value="ACTIVE" className="bg-slate-900 text-emerald-400">ACTIVE</option>
                          <option value="INACTIVE" className="bg-slate-900 text-slate-400">INACTIVE</option>
                          <option value="SUSPENDED" className="bg-slate-900 text-rose-400">SUSPENDED</option>
                          <option value="PENDING" className="bg-slate-900 text-amber-400">PENDING</option>
                        </select>
                      </td>
                      <td className="py-3.5 px-4 text-slate-400 text-[11px]">
                        {resident.profile?.emergencyContact?.phone ? (
                          <span>
                            {resident.profile.emergencyContact.name} ({resident.profile.emergencyContact.phone})
                          </span>
                        ) : (
                          <span className="text-slate-600">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => openEditResidentModal(resident)}
                          className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 transition cursor-pointer"
                        >
                          <Edit size={12} /> Edit Profile
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Edit PG Tenant (PATCH /api/pg/me) */}
      {isEditPgModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4"
        >
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5 animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <Building2 size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Update PG Organization</h3>
                  <span className="text-[10px] text-slate-500 font-mono">PATCH /api/pg/me</span>
                </div>
              </div>
              <button
                onClick={() => setIsEditPgModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdatePg} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300">PG Tenant Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Alpha PG - Premium Branch"
                  value={pgFormData.name || ""}
                  onChange={(e) => setPgFormData({ ...pgFormData, name: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300">Contact Phone Number</label>
                <input
                  type="tel"
                  required
                  placeholder="+919876543210"
                  value={pgFormData.contactMobile || ""}
                  onChange={(e) => setPgFormData({ ...pgFormData, contactMobile: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditPgModalOpen(false)}
                  className="flex-1 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer"
                >
                  {isSubmitting ? "Updating..." : "Save PG Details"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Onboard Resident (POST /api/pg/users) */}
      {isOnboardUserModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4"
        >
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5 animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <UserPlus size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Onboard New Resident</h3>
                  <span className="text-[10px] text-slate-500 font-mono">POST /api/pg/users</span>
                </div>
              </div>
              <button
                onClick={() => setIsOnboardUserModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleOnboardUser} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300">First Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rahul"
                    value={onboardFormData.firstName}
                    onChange={(e) =>
                      setOnboardFormData({ ...onboardFormData, firstName: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300">Last Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sharma"
                    value={onboardFormData.lastName}
                    onChange={(e) =>
                      setOnboardFormData({ ...onboardFormData, lastName: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300">Mobile Number</label>
                <input
                  type="tel"
                  required
                  placeholder="+919200000001"
                  value={onboardFormData.mobile}
                  onChange={(e) =>
                    setOnboardFormData({ ...onboardFormData, mobile: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300">Temporary Password</label>
                <input
                  type="password"
                  required
                  placeholder="Min 6 characters"
                  value={onboardFormData.password || ""}
                  onChange={(e) =>
                    setOnboardFormData({ ...onboardFormData, password: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300">Gender</label>
                  <select
                    value={onboardFormData.gender}
                    onChange={(e) =>
                      setOnboardFormData({ ...onboardFormData, gender: e.target.value as any })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="MALE">MALE</option>
                    <option value="FEMALE">FEMALE</option>
                    <option value="OTHER">OTHER</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300">Date of Birth</label>
                  <input
                    type="date"
                    value={onboardFormData.dateOfBirth || ""}
                    onChange={(e) =>
                      setOnboardFormData({ ...onboardFormData, dateOfBirth: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsOnboardUserModalOpen(false)}
                  className="flex-1 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer"
                >
                  {isSubmitting ? "Onboarding..." : "Onboard Resident"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Resident Profile (PATCH /api/pg/users/:userId) */}
      {isEditUserModalOpen && selectedResident && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4"
        >
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5 animate-in fade-in duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                  <Edit size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    Edit Resident ({selectedResident.mobile})
                  </h3>
                  <span className="text-[10px] text-slate-500 font-mono">
                    PATCH /api/pg/users/{selectedResident._id}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setIsEditUserModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdateResident} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300">First Name</label>
                  <input
                    type="text"
                    required
                    value={editUserFormData.firstName || ""}
                    onChange={(e) =>
                      setEditUserFormData({ ...editUserFormData, firstName: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300">Last Name</label>
                  <input
                    type="text"
                    required
                    value={editUserFormData.lastName || ""}
                    onChange={(e) =>
                      setEditUserFormData({ ...editUserFormData, lastName: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300">Gender</label>
                  <select
                    value={editUserFormData.gender || "MALE"}
                    onChange={(e) =>
                      setEditUserFormData({ ...editUserFormData, gender: e.target.value as any })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="MALE">MALE</option>
                    <option value="FEMALE">FEMALE</option>
                    <option value="OTHER">OTHER</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300">Date of Birth</label>
                  <input
                    type="date"
                    value={editUserFormData.dateOfBirth || ""}
                    onChange={(e) =>
                      setEditUserFormData({ ...editUserFormData, dateOfBirth: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Emergency Contact */}
              <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2.5">
                <span className="text-[11px] font-bold text-slate-300 block">Emergency Contact</span>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="Name"
                    value={editUserFormData.emergencyContact?.name || ""}
                    onChange={(e) =>
                      setEditUserFormData({
                        ...editUserFormData,
                        emergencyContact: {
                          ...editUserFormData.emergencyContact,
                          name: e.target.value,
                        },
                      })
                    }
                    className="w-full h-9 px-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white"
                  />
                  <input
                    type="tel"
                    placeholder="Phone"
                    value={editUserFormData.emergencyContact?.phone || ""}
                    onChange={(e) =>
                      setEditUserFormData({
                        ...editUserFormData,
                        emergencyContact: {
                          ...editUserFormData.emergencyContact,
                          phone: e.target.value,
                        },
                      })
                    }
                    className="w-full h-9 px-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white"
                  />
                  <input
                    type="text"
                    placeholder="Relationship"
                    value={editUserFormData.emergencyContact?.relationship || ""}
                    onChange={(e) =>
                      setEditUserFormData({
                        ...editUserFormData,
                        emergencyContact: {
                          ...editUserFormData.emergencyContact,
                          relationship: e.target.value,
                        },
                      })
                    }
                    className="w-full h-9 px-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditUserModalOpen(false)}
                  className="flex-1 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer"
                >
                  {isSubmitting ? "Saving..." : "Save Resident Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
