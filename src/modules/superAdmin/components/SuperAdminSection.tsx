import React, { useState, useEffect } from "react";
import {
  ShieldAlert,
  Building,
  UserPlus,
  PlusCircle,
  Users,
  Edit,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  X,
  Shield,
  Layers,
  KeyRound,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../../Redux/store";
import {
  fetchTenantsThunk,
  createTenantThunk,
  updateTenantThunk,
  createTenantAdminThunk,
  fetchTenantAdminsThunk,
  updateUserStatusGloballyThunk,
  setSuperAdminStatusFilter,
  setSelectedTenant,
  clearSuperAdminMessages,
} from "../superAdminSlice";
import type {
  CreateTenantDTO,
  UpdateAdminTenantDTO,
  CreateTenantAdminDTO,
  TenantDetails,
  UserStatus,
} from "../../../types/management.types";

export default function SuperAdminSection() {
  const dispatch = useAppDispatch();
  const {
    tenants,
    selectedTenant,
    tenantAdmins,
    statusFilter,
    isLoading,
    isSubmitting,
    error,
    successMessage,
  } = useAppSelector((state) => state.superAdmin);

  // Modal controls
  const [isOnboardTenantOpen, setIsOnboardTenantOpen] = useState(false);
  const [isEditTenantOpen, setIsEditTenantOpen] = useState(false);
  const [isAssignAdminOpen, setIsAssignAdminOpen] = useState(false);
  const [isAdminsListOpen, setIsAdminsListOpen] = useState(false);
  const [isGlobalStatusModalOpen, setIsGlobalStatusModalOpen] = useState(false);

  // Forms
  const [newTenantData, setNewTenantData] = useState<CreateTenantDTO>({
    code: "",
    name: "",
    contactMobile: "",
  });

  const [editTenantData, setEditTenantData] = useState<UpdateAdminTenantDTO>({
    name: "",
    contactMobile: "",
    status: "ACTIVE",
  });

  const [newAdminData, setNewAdminData] = useState<CreateTenantAdminDTO>({
    mobile: "",
    password: "",
    firstName: "",
    lastName: "",
  });

  const [globalStatusData, setGlobalStatusData] = useState<{
    userId: string;
    status: UserStatus;
  }>({
    userId: "",
    status: "ACTIVE",
  });

  useEffect(() => {
    dispatch(fetchTenantsThunk(statusFilter === "ALL" ? undefined : statusFilter));
  }, [dispatch, statusFilter]);

  const handleRefresh = () => {
    dispatch(fetchTenantsThunk(statusFilter === "ALL" ? undefined : statusFilter));
  };

  const handleCreateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await dispatch(createTenantThunk(newTenantData));
    if (createTenantThunk.fulfilled.match(result)) {
      setIsOnboardTenantOpen(false);
      setNewTenantData({ code: "", name: "", contactMobile: "" });
      setTimeout(() => dispatch(clearSuperAdminMessages()), 4000);
    }
  };

  const openEditTenantModal = (tenant: TenantDetails) => {
    dispatch(setSelectedTenant(tenant));
    setEditTenantData({
      name: tenant.name,
      contactMobile: tenant.contactMobile,
      status: tenant.status || "ACTIVE",
    });
    setIsEditTenantOpen(true);
  };

  const handleUpdateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTenant?._id) return;
    const result = await dispatch(
      updateTenantThunk({ tenantId: selectedTenant._id, data: editTenantData }),
    );
    if (updateTenantThunk.fulfilled.match(result)) {
      setIsEditTenantOpen(false);
      setTimeout(() => dispatch(clearSuperAdminMessages()), 4000);
    }
  };

  const openAssignAdminModal = (tenant: TenantDetails) => {
    dispatch(setSelectedTenant(tenant));
    setNewAdminData({ mobile: "", password: "", firstName: "", lastName: "" });
    setIsAssignAdminOpen(true);
  };

  const handleAssignAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTenant?._id) return;
    const result = await dispatch(
      createTenantAdminThunk({
        tenantId: selectedTenant._id,
        adminData: newAdminData,
      }),
    );
    if (createTenantAdminThunk.fulfilled.match(result)) {
      setIsAssignAdminOpen(false);
      setTimeout(() => dispatch(clearSuperAdminMessages()), 4000);
    }
  };

  const openViewAdminsModal = (tenant: TenantDetails) => {
    if (!tenant._id) return;
    dispatch(setSelectedTenant(tenant));
    dispatch(fetchTenantAdminsThunk(tenant._id));
    setIsAdminsListOpen(true);
  };

  const handleGlobalStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await dispatch(
      updateUserStatusGloballyThunk({
        userId: globalStatusData.userId,
        status: globalStatusData.status,
      }),
    );
    if (updateUserStatusGloballyThunk.fulfilled.match(result)) {
      setIsGlobalStatusModalOpen(false);
      setGlobalStatusData({ userId: "", status: "ACTIVE" });
      setTimeout(() => dispatch(clearSuperAdminMessages()), 4000);
    }
  };

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case "ACTIVE":
        return "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
      case "INACTIVE":
        return "bg-slate-500/15 text-slate-400 border-slate-500/30";
      case "SUSPENDED":
        return "bg-rose-500/15 text-rose-400 border-rose-500/30";
      default:
        return "bg-slate-500/15 text-slate-300 border-slate-500/30";
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Super Admin Platform Header */}
      <div className="p-6 bg-slate-900/90 border border-slate-800 rounded-3xl space-y-4 backdrop-blur-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-purple-500/25">
              <ShieldAlert size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white">Platform Owner Console</h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  SUPER_ADMIN
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Centralized tenant onboarding, global user status management & PG Admin assignments.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleRefresh}
              disabled={isLoading}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition cursor-pointer"
              title="Refresh tenants"
            >
              <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} />
            </button>
            <button
              onClick={() => setIsGlobalStatusModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
            >
              <KeyRound size={13} /> Global Status Tool
            </button>
            <button
              onClick={() => setIsOnboardTenantOpen(true)}
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold flex items-center gap-2 shadow-md shadow-purple-600/20 transition cursor-pointer"
            >
              <PlusCircle size={14} /> Onboard New Tenant
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between text-xs text-slate-400 gap-2">
          <div className="flex items-center gap-2">
            <Layers size={14} className="text-purple-400" />
            <span>Manage all PG Organizations registered across Residoz.</span>
          </div>
          <span className="text-[11px] font-mono text-slate-500">Endpoints: /api/admin/*</span>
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

      {/* Tenants Table Section */}
      <div className="p-6 bg-slate-900/70 border border-slate-800 rounded-3xl space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Building size={18} className="text-purple-400" />
              Registered PG Tenants
            </h3>
            <span className="text-xs text-slate-400">
              Platform-wide tenant inventory (<code>GET /api/admin/tenants</code>).
            </span>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1.5 bg-slate-950/60 p-1 rounded-2xl border border-slate-800">
            {["ALL", "ACTIVE", "INACTIVE", "SUSPENDED"].map((status) => (
              <button
                key={status}
                onClick={() => dispatch(setSuperAdminStatusFilter(status))}
                className={`px-3 py-1 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  statusFilter === status
                    ? "bg-purple-600 text-white shadow-xs"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {isLoading && tenants.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            <RefreshCw size={24} className="animate-spin mx-auto text-purple-500 mb-2" />
            Loading tenants...
          </div>
        ) : tenants.length === 0 ? (
          <div className="p-12 text-center rounded-2xl bg-slate-950/40 border border-slate-800/60 space-y-3">
            <Building size={32} className="mx-auto text-slate-600" />
            <p className="text-sm font-semibold text-slate-300">No tenants registered</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              No PG organizations found with status "{statusFilter}".
            </p>
            <button
              onClick={() => setIsOnboardTenantOpen(true)}
              className="mt-2 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <PlusCircle size={14} /> Onboard New Tenant
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950/50 text-[10px] uppercase font-bold text-slate-500 border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Organization Name</th>
                  <th className="py-3 px-4">Contact Phone</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {tenants.map((t) => (
                  <tr key={t._id || t.code} className="hover:bg-slate-800/30 transition">
                    <td className="py-3.5 px-4">
                      <span className="font-mono font-bold text-purple-300 bg-purple-950/40 border border-purple-500/30 px-2 py-0.5 rounded-lg">
                        {t.code}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-white">
                      {t.name}
                    </td>
                    <td className="py-3.5 px-4 text-slate-300 font-medium">
                      {t.contactMobile || "—"}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${getStatusBadge(
                          t.status,
                        )}`}
                      >
                        ● {t.status || "ACTIVE"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openViewAdminsModal(t)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium inline-flex items-center gap-1 transition cursor-pointer"
                          title="View PG Admins (GET /api/admin/tenants/:tenantId/admins)"
                        >
                          <Users size={12} /> Admins
                        </button>
                        <button
                          onClick={() => openAssignAdminModal(t)}
                          className="px-2.5 py-1.5 rounded-lg bg-indigo-950/50 hover:bg-indigo-900/60 text-indigo-300 border border-indigo-500/30 text-xs font-medium inline-flex items-center gap-1 transition cursor-pointer"
                          title="Assign PG Admin (POST /api/admin/tenants/:tenantId/admins)"
                        >
                          <UserPlus size={12} /> Assign Admin
                        </button>
                        <button
                          onClick={() => openEditTenantModal(t)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium inline-flex items-center gap-1 transition cursor-pointer"
                          title="Edit Tenant (PATCH /api/admin/tenants/:tenantId)"
                        >
                          <Edit size={12} /> Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Onboard Tenant (POST /api/admin/tenants) */}
      {isOnboardTenantOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4"
        >
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5 animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400">
                  <Building size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Onboard PG Tenant</h3>
                  <span className="text-[10px] text-slate-500 font-mono">
                    POST /api/admin/tenants
                  </span>
                </div>
              </div>
              <button
                onClick={() => setIsOnboardTenantOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateTenant} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300">Tenant Code</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. PG002"
                  value={newTenantData.code}
                  onChange={(e) => setNewTenantData({ ...newTenantData, code: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-purple-500 font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300">Organization Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Beta Paying Guest"
                  value={newTenantData.name}
                  onChange={(e) => setNewTenantData({ ...newTenantData, name: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300">Contact Mobile</label>
                <input
                  type="tel"
                  required
                  placeholder="+919888888888"
                  value={newTenantData.contactMobile}
                  onChange={(e) =>
                    setNewTenantData({ ...newTenantData, contactMobile: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsOnboardTenantOpen(false)}
                  className="flex-1 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 h-10 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer"
                >
                  {isSubmitting ? "Onboarding..." : "Register Tenant"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Tenant (PATCH /api/admin/tenants/:tenantId) */}
      {isEditTenantOpen && selectedTenant && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4"
        >
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5 animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400">
                  <Edit size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    Edit Tenant ({selectedTenant.code})
                  </h3>
                  <span className="text-[10px] text-slate-500 font-mono">
                    PATCH /api/admin/tenants/{selectedTenant._id}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setIsEditTenantOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpdateTenant} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300">Organization Name</label>
                <input
                  type="text"
                  value={editTenantData.name || ""}
                  onChange={(e) => setEditTenantData({ ...editTenantData, name: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300">Contact Mobile</label>
                <input
                  type="tel"
                  value={editTenantData.contactMobile || ""}
                  onChange={(e) =>
                    setEditTenantData({ ...editTenantData, contactMobile: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300">Tenant Status</label>
                <select
                  value={editTenantData.status}
                  onChange={(e) =>
                    setEditTenantData({ ...editTenantData, status: e.target.value as any })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-purple-500"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                  <option value="SUSPENDED">SUSPENDED</option>
                </select>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditTenantOpen(false)}
                  className="flex-1 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 h-10 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer"
                >
                  {isSubmitting ? "Updating..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Assign PG Admin (POST /api/admin/tenants/:tenantId/admins) */}
      {isAssignAdminOpen && selectedTenant && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4"
        >
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5 animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                  <UserPlus size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    Assign Admin to {selectedTenant.name}
                  </h3>
                  <span className="text-[10px] text-slate-500 font-mono">
                    POST /api/admin/tenants/{selectedTenant._id}/admins
                  </span>
                </div>
              </div>
              <button
                onClick={() => setIsAssignAdminOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAssignAdmin} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300">First Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Anita"
                    value={newAdminData.firstName}
                    onChange={(e) =>
                      setNewAdminData({ ...newAdminData, firstName: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-300">Last Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Roy"
                    value={newAdminData.lastName}
                    onChange={(e) =>
                      setNewAdminData({ ...newAdminData, lastName: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300">Mobile Number</label>
                <input
                  type="tel"
                  required
                  placeholder="+919888888888"
                  value={newAdminData.mobile}
                  onChange={(e) => setNewAdminData({ ...newAdminData, mobile: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300">Admin Password</label>
                <input
                  type="password"
                  required
                  placeholder="Min 6 characters"
                  value={newAdminData.password || ""}
                  onChange={(e) => setNewAdminData({ ...newAdminData, password: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAssignAdminOpen(false)}
                  className="flex-1 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 h-10 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer"
                >
                  {isSubmitting ? "Assigning..." : "Assign PG Admin"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: View Assigned Admins (GET /api/admin/tenants/:tenantId/admins) */}
      {isAdminsListOpen && selectedTenant && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4"
        >
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5 animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400">
                  <Users size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    PG Admins for {selectedTenant.name}
                  </h3>
                  <span className="text-[10px] text-slate-500 font-mono">
                    GET /api/admin/tenants/{selectedTenant._id}/admins
                  </span>
                </div>
              </div>
              <button
                onClick={() => setIsAdminsListOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3 max-h-72 overflow-y-auto">
              {(tenantAdmins[selectedTenant._id || ""] || []).length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400 border border-slate-800 rounded-2xl bg-slate-950/40">
                  No PG Admins assigned to this tenant yet.
                </div>
              ) : (
                tenantAdmins[selectedTenant._id || ""].map((adm) => (
                  <div
                    key={adm._id}
                    className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-semibold text-white block">
                        {adm.profile ? `${adm.profile.firstName} ${adm.profile.lastName}` : "Admin"}
                      </span>
                      <span className="text-[11px] text-slate-400">{adm.mobile}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                      ● {adm.status}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setIsAdminsListOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Global User Status (PATCH /api/admin/users/:userId/status) */}
      {isGlobalStatusModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4"
        >
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5 animate-in fade-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
                  <Shield size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Global User Status</h3>
                  <span className="text-[10px] text-slate-500 font-mono">
                    PATCH /api/admin/users/:userId/status
                  </span>
                </div>
              </div>
              <button
                onClick={() => setIsGlobalStatusModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleGlobalStatusSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300">Target User ID</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 65ab1234567890abcdef"
                  value={globalStatusData.userId}
                  onChange={(e) =>
                    setGlobalStatusData({ ...globalStatusData, userId: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-rose-500 font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-300">New Account Status</label>
                <select
                  value={globalStatusData.status}
                  onChange={(e) =>
                    setGlobalStatusData({
                      ...globalStatusData,
                      status: e.target.value as UserStatus,
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-rose-500"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                  <option value="SUSPENDED">SUSPENDED</option>
                  <option value="PENDING">PENDING</option>
                </select>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsGlobalStatusModalOpen(false)}
                  className="flex-1 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 h-10 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer"
                >
                  {isSubmitting ? "Updating..." : "Update Status Globally"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
