import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Building,
  Building2,
  UserPlus,
  PlusCircle,
  Users,
  Edit,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  X,
  Shield,
  KeyRound,
  Copy,
  Check,
  Eye,
  Phone,
  Power,
  Search,
  CreditCard,
  MoreHorizontal,
} from "lucide-react";
import { Modal } from "../../../components/common/Modal";
import { TenantSubscriptionInspectionModal } from "../../subscription/components/TenantSubscriptionInspectionModal";
import { formatDueDate } from "../../../utils/dateUtils";
import { useAppDispatch, useAppSelector } from "../../../Redux/store";
import {
  fetchTenantsThunk,
  fetchTenantByIdThunk,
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
import {
  showToastSuccess,
  showToastError,
  showConfirmDialog,
  showSuccessAlert,
} from "../../../lib/sweetalert";
import { extractApiErrorMessage, extractApiFieldErrors } from "../../../utils/apiErrorHandler";

export default function SuperAdminSection() {
  const dispatch = useAppDispatch();
  const {
    tenants,
    selectedTenant,
    tenantAdmins,
    statusFilter,
    tenantsLastFetchedKey,
    tenantsLastFetchedAt,
    isLoading,
    isLoadingDetails,
    isSubmitting,
    error,
    successMessage,
  } = useAppSelector((state) => state.superAdmin);

  // Search filter
  const [searchQuery, setSearchQuery] = useState("");

  // Modals state
  const [isOnboardTenantOpen, setIsOnboardTenantOpen] = useState(false);
  const [isEditTenantOpen, setIsEditTenantOpen] = useState(false);
  const [isTenantDetailsOpen, setIsTenantDetailsOpen] = useState(false);
  const [isAssignAdminOpen, setIsAssignAdminOpen] = useState(false);
  const [isAdminsListOpen, setIsAdminsListOpen] = useState(false);
  const [isGlobalStatusModalOpen, setIsGlobalStatusModalOpen] = useState(false);
  const [isInspectionModalOpen, setIsInspectionModalOpen] = useState(false);

  // Copied clipboard indicator
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Dropdown action menu for compact/tablet view
  const [activeActionMenuTenantId, setActiveActionMenuTenantId] = useState<string | null>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = () => setActiveActionMenuTenantId(null);
    if (activeActionMenuTenantId) {
      window.addEventListener("click", handleClickOutside);
      return () => window.removeEventListener("click", handleClickOutside);
    }
  }, [activeActionMenuTenantId]);

  // Form states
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
    firstName: "",
    lastName: "",
  });
  const [adminFormErrors, setAdminFormErrors] = useState<{
    firstName?: string;
    lastName?: string;
    mobile?: string;
  }>({});

  const [globalStatusData, setGlobalStatusData] = useState<{
    userId: string;
    userName?: string;
    status: UserStatus;
  }>({
    userId: "",
    userName: "",
    status: "ACTIVE",
  });

  // Load tenants on filter change (skipping if valid cached data exists)
  const loadTenants = useCallback(() => {
    dispatch(fetchTenantsThunk(statusFilter === "ALL" ? undefined : statusFilter));
  }, [dispatch, statusFilter]);

  useEffect(() => {
    const cacheKey = statusFilter === "ALL" ? "ALL" : statusFilter;
    const isFresh =
      tenantsLastFetchedKey === cacheKey &&
      tenantsLastFetchedAt !== null &&
      Date.now() - tenantsLastFetchedAt < 60_000;
    if (isFresh) return;

    loadTenants();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadTenants]);

  // Copy helper
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(text);
    showToastSuccess("Copied to clipboard", text);
    setTimeout(() => setCopiedId(null), 2500);
  };

  // Filtered tenants by search query
  const filteredTenants = useMemo(() => {
    if (!searchQuery.trim()) return tenants;
    const q = searchQuery.toLowerCase().trim();
    return tenants.filter(
      (t) =>
        t.code?.toLowerCase().includes(q) ||
        t.name?.toLowerCase().includes(q) ||
        t.contactMobile?.toLowerCase().includes(q) ||
        t._id?.toLowerCase().includes(q),
    );
  }, [tenants, searchQuery]);

  // Metrics summary
  const metrics = useMemo(() => {
    const total = tenants.length;
    const active = tenants.filter((t) => t.status === "ACTIVE").length;
    const suspended = tenants.filter((t) => t.status === "SUSPENDED").length;
    const inactive = tenants.filter((t) => t.status === "INACTIVE").length;
    return { total, active, suspended, inactive };
  }, [tenants]);

  // 1. POST /api/admin/tenants (Onboard Tenant)
  const handleCreateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTenantData.code.trim() || !newTenantData.name.trim() || !newTenantData.contactMobile.trim()) {
      showToastError("Validation Error", "All fields are required");
      return;
    }

    const rawMobile = newTenantData.contactMobile.trim();
    if (!/^\d{10}$/.test(rawMobile)) {
      showToastError("Validation Error", "Contact mobile must be exactly 10 digits");
      return;
    }

    const mobile = `+91${rawMobile}`;

    try {
      const result = await dispatch(
        createTenantThunk({
          code: newTenantData.code.trim().toUpperCase(),
          name: newTenantData.name.trim(),
          contactMobile: mobile,
        }),
      );

      if (createTenantThunk.fulfilled.match(result)) {
        setIsOnboardTenantOpen(false);
        setNewTenantData({ code: "", name: "", contactMobile: "" });
        showSuccessAlert(
          "Tenant Onboarded",
          `Organization <b>${result.payload.name}</b> (${result.payload.code}) has been created successfully.`,
        );
      } else {
        showToastError("Onboarding Failed", result.payload || "Failed to create tenant");
      }
    } catch (err: unknown) {
      showToastError("Error", extractApiErrorMessage(err, "Failed to create tenant"));
    }
  };

  // 2. GET /api/admin/tenants/:tenantId (View Details Dossier)
  const openTenantDetailsModal = async (tenant: TenantDetails) => {
    if (!tenant._id) return;
    dispatch(setSelectedTenant(tenant));
    setIsTenantDetailsOpen(true);
    dispatch(fetchTenantByIdThunk(tenant._id));
    dispatch(fetchTenantAdminsThunk(tenant._id));
  };

  // 3. PATCH /api/admin/tenants/:tenantId (Edit Details)
  const openEditTenantModal = (tenant: TenantDetails) => {
    dispatch(setSelectedTenant(tenant));
    const rawMobile = tenant.contactMobile || "";
    const cleanMobile = rawMobile.replace(/^\+91/, "").replace(/\D/g, "").slice(0, 10);
    setEditTenantData({
      name: tenant.name,
      contactMobile: cleanMobile,
      status: tenant.status || "ACTIVE",
    });
    setIsEditTenantOpen(true);
  };

  const handleUpdateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTenant?._id) return;

    const rawMobile = editTenantData.contactMobile?.trim() || "";
    if (!rawMobile) {
      showToastError("Validation Error", "Contact mobile is required");
      return;
    }
    if (!/^\d{10}$/.test(rawMobile)) {
      showToastError("Validation Error", "Contact mobile must be exactly 10 digits");
      return;
    }

    const mobile = `+91${rawMobile}`;

    try {
      const result = await dispatch(
        updateTenantThunk({
          tenantId: selectedTenant._id,
          data: {
            ...editTenantData,
            contactMobile: mobile,
          },
        }),
      );

      if (updateTenantThunk.fulfilled.match(result)) {
        setIsEditTenantOpen(false);
        showToastSuccess("Tenant Updated", `Tenant ${result.payload.name} updated successfully.`);
      } else {
        showToastError("Update Failed", result.payload || "Failed to update tenant details");
      }
    } catch (err: unknown) {
      showToastError("Error", extractApiErrorMessage(err, "Failed to update tenant"));
    }
  };

  // Quick Suspend / Activate Tenant organization
  const handleToggleTenantStatus = async (tenant: TenantDetails) => {
    if (!tenant._id) return;
    const isCurrentlyActive = tenant.status === "ACTIVE";
    const nextStatus: "ACTIVE" | "SUSPENDED" = isCurrentlyActive ? "SUSPENDED" : "ACTIVE";

    const confirmed = await showConfirmDialog({
      title: isCurrentlyActive ? `Suspend ${tenant.name}?` : `Activate ${tenant.name}?`,
      text: isCurrentlyActive
        ? `Suspending will block all assigned PG Admins and residents from accessing the system until re-activated.`
        : `Re-activating will restore operational platform access for this PG organization.`,
      confirmButtonText: isCurrentlyActive ? "Yes, Suspend Organization" : "Yes, Activate Organization",
      isDestructive: isCurrentlyActive,
    });

    if (!confirmed) return;

    try {
      const result = await dispatch(
        updateTenantThunk({
          tenantId: tenant._id,
          data: { status: nextStatus },
        }),
      );

      if (updateTenantThunk.fulfilled.match(result)) {
        showToastSuccess(
          `Tenant ${nextStatus}`,
          `${tenant.name} is now ${nextStatus.toLowerCase()}.`,
        );
      } else {
        showToastError("Status Change Failed", result.payload || "Failed to change tenant status");
      }
    } catch (err: unknown) {
      showToastError("Error", extractApiErrorMessage(err, "Failed to change tenant status"));
    }
  };

  // 4. POST /api/admin/tenants/:tenantId/admins (Onboard & Assign PG Admin)
  const openAssignAdminModal = (tenant: TenantDetails) => {
    dispatch(setSelectedTenant(tenant));
    setNewAdminData({ mobile: "", firstName: "", lastName: "" });
    setAdminFormErrors({});
    setIsAssignAdminOpen(true);
  };

  const handleAssignAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTenant?._id) return;

    // Client-side input validation
    const errors: {
      firstName?: string;
      lastName?: string;
      mobile?: string;
    } = {};

    if (!newAdminData.firstName.trim()) {
      errors.firstName = "First name is required";
    }

    if (!newAdminData.lastName.trim()) {
      errors.lastName = "Last name is required";
    }

    const rawMobile = newAdminData.mobile.trim();
    if (!rawMobile) {
      errors.mobile = "Mobile number is required";
    } else if (!/^\d{10}$/.test(rawMobile)) {
      errors.mobile = "Mobile number must be exactly 10 digits";
    }

    if (Object.keys(errors).length > 0) {
      setAdminFormErrors(errors);
      showToastError(
        "Validation Failed",
        errors.firstName || errors.lastName || errors.mobile || "Please check the form inputs.",
      );
      return;
    }

    let mobile = rawMobile;
    if (/^\d{10}$/.test(mobile)) {
      mobile = `+91${mobile}`;
    }

    try {
      const result = await dispatch(
        createTenantAdminThunk({
          tenantId: selectedTenant._id,
          adminData: {
            firstName: newAdminData.firstName.trim(),
            lastName: newAdminData.lastName.trim(),
            mobile,
          },
        }),
      );

      if (createTenantAdminThunk.fulfilled.match(result)) {
        setIsAssignAdminOpen(false);
        setAdminFormErrors({});

        const credentials = result.payload.credentials;
        const plainPassword =
          credentials?.plainPassword ||
          (result.payload.admin as any)?.password ||
          (result.payload.admin as any)?.tempPassword;
        const whatsAppShareLink = credentials?.whatsAppShareLink;
        const adminFullName = `${newAdminData.firstName} ${newAdminData.lastName}`.trim();

        showSuccessAlert(
          "PG Admin Appointed",
          `<div class="text-left space-y-3 mt-2 font-sans">
            <p class="text-xs text-slate-700">
              <b>${adminFullName}</b> (${mobile}) has been successfully appointed as <b>PG Admin</b> for <b>${selectedTenant.name}</b>.
            </p>
            
            <div class="p-3.5 bg-[#F5F1E8] border border-[#D9DED7] rounded-2xl space-y-2">
              <div class="flex items-center justify-between">
                <span class="text-[11px] font-bold uppercase tracking-wider text-slate-700">Auto-Generated Password</span>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#28513D]/10 text-[#28513D] border border-[#28513D]/20">Active</span>
              </div>
              <div class="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-[#D9DED7]">
                <code class="font-mono text-sm font-bold text-[#17251D] select-all">${plainPassword || "—"}</code>
              </div>
              <p class="text-[10.5px] text-slate-500">
                Please share this initial password securely. The administrator should change it upon first login.
              </p>
            </div>

            ${
              whatsAppShareLink
                ? `<a
                    href="${whatsAppShareLink}"
                    target="_blank"
                    rel="noopener noreferrer"
                    style="display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; padding: 11px 16px; background-color: #25D366; color: white; font-weight: 700; border-radius: 14px; font-size: 12px; text-decoration: none; text-align: center; box-sizing: border-box; box-shadow: 0 4px 12px rgba(37, 211, 102, 0.25);"
                  >
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86.174.086.275.073.376-.044.101-.116.433-.506.549-.68.116-.173.231-.144.39-.086s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.1.824zm-3.423-14.416c-6.627 0-12 5.373-12 12 0 2.164.577 4.195 1.583 5.952l-1.68 6.136 6.302-1.653c1.706.93 3.662 1.465 5.795 1.465 6.627 0 12-5.373 12-12s-5.373-12-12-12z"/>
                    </svg>
                    <span>Share Details via WhatsApp</span>
                  </a>`
                : ""
            }
          </div>`,
        );
        dispatch(fetchTenantAdminsThunk(selectedTenant._id));
      } else {
        const errorMsg = result.payload || "Failed to assign PG Admin";
        showToastError("Assignment Failed", errorMsg);
      }
    } catch (err: unknown) {
      const fieldErrors = extractApiFieldErrors(err);
      const errorMsg = extractApiErrorMessage(err, "Failed to assign PG Admin");
      setAdminFormErrors((prev) => ({ ...prev, ...fieldErrors }));
      showToastError("Validation Error", errorMsg);
    }
  };

  // 5. GET /api/admin/tenants/:tenantId/admins (View Assigned Admins)
  const openViewAdminsModal = (tenant: TenantDetails) => {
    if (!tenant._id) return;
    dispatch(setSelectedTenant(tenant));
    dispatch(fetchTenantAdminsThunk(tenant._id));
    setIsAdminsListOpen(true);
  };

  // 6. PATCH /api/admin/users/:userId/status (Global User Status)
  const openGlobalStatusModalForUser = (userId: string, userName?: string, currentStatus: UserStatus = "ACTIVE") => {
    setGlobalStatusData({
      userId,
      userName: userName || `User (${userId.slice(-6)})`,
      status: currentStatus,
    });
    setIsGlobalStatusModalOpen(true);
  };

  const handleGlobalStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!globalStatusData.userId.trim()) {
      showToastError("Validation Error", "User ID is required");
      return;
    }

    try {
      const result = await dispatch(
        updateUserStatusGloballyThunk({
          userId: globalStatusData.userId.trim(),
          status: globalStatusData.status,
        }),
      );

      if (updateUserStatusGloballyThunk.fulfilled.match(result)) {
        setIsGlobalStatusModalOpen(false);
        showToastSuccess(
          "Status Updated",
          `User ${globalStatusData.userId} account is now ${globalStatusData.status}.`,
        );
        setGlobalStatusData({ userId: "", userName: "", status: "ACTIVE" });
      } else {
        showToastError("Update Failed", result.payload || "Failed to update global user status");
      }
    } catch (err: unknown) {
      showToastError("Error", extractApiErrorMessage(err, "Failed to update user status globally"));
    }
  };

  // Status badge styling helper (Warm, clean tones)
  const getStatusBadge = (status?: string) => {
    switch (status) {
      case "ACTIVE":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "INACTIVE":
        return "bg-slate-100 text-slate-700 border-slate-200";
      case "SUSPENDED":
        return "bg-rose-50 text-rose-700 border-rose-200";
      case "PENDING":
        return "bg-amber-50 text-amber-700 border-amber-200";
      default:
        return "bg-slate-100 text-slate-700 border-slate-200";
    }
  };

  return (
    <div className="w-full space-y-5 animate-in fade-in duration-200">
      {/* 1. Forest Green & Warm Cream Hero Header */}
      <div className="relative overflow-hidden bg-white rounded-2xl sm:rounded-3xl border border-[#D9DED7] shadow-[0_4px_24px_rgba(40,95,73,0.06)] p-4 sm:p-6 space-y-4">
        {/* Soft background ambient gradient glow */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-[#28513D]/10 via-[#F0D8C0]/20 to-transparent rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
        <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-[#28513D]/5 rounded-full blur-2xl pointer-events-none" />

        <div className="relative flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3 sm:gap-3.5 flex-1 min-w-0">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-tr from-[#28513D] to-[#19382A] flex items-center justify-center text-white shadow-lg shadow-[#28513D]/25 shrink-0">
              <Building2 size={20} className="sm:w-6 sm:h-6" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap">
                <h1 className="text-lg sm:text-2xl font-black text-[#17251D] tracking-tight">
                  Tenant Organizations
                </h1>
                <span className="px-2.5 sm:px-3 py-0.5 rounded-full text-[10px] sm:text-[11px] font-mono font-bold bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7] shadow-2xs shrink-0">
                  SUPER_ADMIN
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live Platform
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-relaxed">
                Centralized platform governance: Onboard new PG organizations, inspect detailed dossiers,
                appoint organization administrators, and manage operational account statuses.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 sm:gap-2.5 shrink-0 w-full xl:w-auto">
            <button
              type="button"
              onClick={loadTenants}
              disabled={isLoading}
              className="h-10 sm:h-auto p-2.5 rounded-xl bg-white hover:bg-[#F5F1E8] text-slate-700 hover:text-[#28513D] border border-[#D9DED7] hover:border-[#28513D]/30 transition-all shadow-2xs cursor-pointer shrink-0 flex items-center justify-center"
              title="Refresh tenants"
              aria-label="Refresh tenants"
            >
              <RefreshCw size={16} className={isLoading ? "animate-spin text-[#28513D]" : ""} />
            </button>
            <button
              type="button"
              onClick={() => setIsGlobalStatusModalOpen(true)}
              className="flex-1 sm:flex-none h-10 sm:h-auto px-3 sm:px-4 py-2.5 rounded-xl bg-white hover:bg-[#F5F1E8] text-slate-700 hover:text-[#28513D] border border-[#D9DED7] hover:border-[#28513D]/30 text-xs font-bold flex items-center justify-center gap-1.5 sm:gap-2 transition-all shadow-2xs cursor-pointer whitespace-nowrap"
            >
              <KeyRound size={15} className="text-[#28513D] shrink-0" />
              <span className="truncate">Global User Status</span>
            </button>
            <button
              type="button"
              onClick={() => setIsOnboardTenantOpen(true)}
              className="w-full sm:w-auto h-10 sm:h-auto px-4 sm:px-4.5 py-2.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] active:bg-[#19382A] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-[#28513D]/25 hover:shadow-[#28513D]/35 transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <PlusCircle size={15} />
              <span>Onboard New Tenant</span>
            </button>
          </div>
        </div>

        {/* KPI Metrics Cards */}
        <div className="relative grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 pt-0.5">
          {/* Total */}
          <div className="p-3 sm:p-3.5 rounded-2xl bg-gradient-to-br from-[#F5F1E8] via-white to-white border border-[#D9DED7] shadow-2xs hover:shadow-md hover:border-[#28513D]/40 transition-all min-w-0">
            <div className="flex items-center justify-between gap-1 mb-1">
              <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wider truncate">Total PGs</span>
              <div className="w-6.5 h-6.5 rounded-lg bg-[#28513D]/10 text-[#28513D] flex items-center justify-center shrink-0">
                <Building size={13} />
              </div>
            </div>
            <span className="text-lg sm:text-xl font-black text-slate-900 block">{metrics.total}</span>
            <span className="text-[10px] sm:text-[10.5px] text-slate-500 block font-medium truncate">Platform organizations</span>
          </div>

          {/* Active */}
          <div className="p-3 sm:p-3.5 rounded-2xl bg-gradient-to-br from-emerald-50/60 via-white to-white border border-emerald-200/80 shadow-2xs hover:shadow-md hover:border-emerald-300 transition-all min-w-0">
            <div className="flex items-center justify-between gap-1 mb-1">
              <span className="text-[10px] sm:text-[11px] font-bold text-emerald-700 uppercase tracking-wider truncate">Active PGs</span>
              <div className="w-6.5 h-6.5 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle size={13} />
              </div>
            </div>
            <span className="text-lg sm:text-xl font-black text-emerald-700 block">{metrics.active}</span>
            <span className="text-[10px] sm:text-[10.5px] text-emerald-600 block font-medium truncate">Operational &amp; accessible</span>
          </div>

          {/* Suspended */}
          <div className="p-3 sm:p-3.5 rounded-2xl bg-gradient-to-br from-rose-50/60 via-white to-white border border-rose-200/80 shadow-2xs hover:shadow-md hover:border-rose-300 transition-all min-w-0">
            <div className="flex items-center justify-between gap-1 mb-1">
              <span className="text-[10px] sm:text-[11px] font-bold text-rose-700 uppercase tracking-wider truncate">Suspended</span>
              <div className="w-6.5 h-6.5 rounded-lg bg-rose-500/10 text-rose-600 flex items-center justify-center shrink-0">
                <Power size={13} />
              </div>
            </div>
            <span className="text-lg sm:text-xl font-black text-rose-700 block">{metrics.suspended}</span>
            <span className="text-[10px] sm:text-[10.5px] text-rose-600 block font-medium truncate">Access blocked</span>
          </div>

          {/* Inactive */}
          <div className="p-3 sm:p-3.5 rounded-2xl bg-gradient-to-br from-slate-50 via-white to-white border border-slate-200/80 shadow-2xs hover:shadow-md hover:border-slate-300 transition-all min-w-0">
            <div className="flex items-center justify-between gap-1 mb-1">
              <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wider truncate">Inactive</span>
              <div className="w-6.5 h-6.5 rounded-lg bg-slate-500/10 text-slate-600 flex items-center justify-center shrink-0">
                <Shield size={13} />
              </div>
            </div>
            <span className="text-lg sm:text-xl font-black text-slate-700 block">{metrics.inactive}</span>
            <span className="text-[10px] sm:text-[10.5px] text-slate-500 block font-medium truncate">Dormant accounts</span>
          </div>
        </div>
      </div>

      {/* Alerts / Feedback */}
      {successMessage && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between gap-2 shadow-xs animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <CheckCircle size={16} className="text-emerald-600 shrink-0" />
            <span className="font-semibold">{successMessage}</span>
          </div>
          <button
            onClick={() => dispatch(clearSuperAdminMessages())}
            className="text-emerald-600 hover:text-emerald-900 cursor-pointer p-0.5"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between gap-2 shadow-xs animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <AlertCircle size={16} className="text-rose-600 shrink-0" />
            <span className="font-semibold">{error}</span>
          </div>
          <button
            onClick={() => dispatch(clearSuperAdminMessages())}
            className="text-rose-600 hover:text-rose-900 cursor-pointer p-0.5"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* 2. Platform Tenants Directory & Controls */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-[#D9DED7] shadow-[0_2px_12px_rgba(0,0,0,0.03)] p-4 sm:p-5 space-y-4 w-full">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 pb-3.5 border-b border-[#D9DED7]">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[#17251D] flex items-center gap-2">
              <Building2 className="text-[#28513D] shrink-0" size={19} />
              <span className="truncate">Registered PG Organizations</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Browse tenant organizations, inspect full administrative dossiers, and manage administrators.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full lg:w-auto">
            {/* Search Input */}
            <div className="relative flex items-center min-w-0">
              <Search size={15} className="absolute left-3.5 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search code, name, phone..."
                className="pl-9.5 pr-8 py-2 rounded-xl border border-[#D9DED7] bg-white text-base sm:text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-3 focus:ring-[#28513D]/20 focus:border-[#28513D] w-full sm:w-56 md:w-64 transition shadow-2xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {/* Status Filter Tabs (Forest Green Accent, Responsive on Mobile) */}
            <div
              role="group"
              aria-label="Filter tenant organizations by status"
              className="flex flex-wrap sm:flex-nowrap items-center gap-1 bg-[#F5F1E8] p-1 rounded-xl sm:rounded-2xl border border-[#D9DED7] w-full sm:w-auto shrink-0"
            >
              {(
                [
                  { value: "ALL", label: "All" },
                  { value: "ACTIVE", label: "Active" },
                  { value: "INACTIVE", label: "Inactive" },
                  { value: "SUSPENDED", label: "Suspended" },
                ] as const
              ).map((item) => (
                <button
                  type="button"
                  key={item.value}
                  onClick={() => dispatch(setSuperAdminStatusFilter(item.value))}
                  aria-pressed={statusFilter === item.value}
                  className={`flex-1 sm:flex-none min-w-[72px] sm:min-w-0 px-2.5 sm:px-3 py-2 sm:py-1.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer text-center whitespace-nowrap ${
                    statusFilter === item.value
                      ? "bg-[#28513D] text-white shadow-xs shadow-[#28513D]/30"
                      : "text-slate-600 hover:text-[#17251D] hover:bg-white/80"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 3. Table of Tenants */}
        {isLoading && tenants.length === 0 ? (
          <div className="p-16 text-center text-slate-500 text-xs">
            <RefreshCw size={26} className="animate-spin mx-auto text-[#28513D] mb-3" />
            <span className="font-semibold text-slate-700">Loading PG tenant organizations...</span>
          </div>
        ) : filteredTenants.length === 0 ? (
          <div className="p-14 text-center rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-3">
            <div className="w-13 h-13 rounded-2xl bg-[#F5F1E8] text-[#28513D] flex items-center justify-center mx-auto border border-[#D9DED7] shadow-2xs">
              <Building2 size={26} />
            </div>
            <h3 className="text-sm font-bold text-slate-800">No Tenant Organizations Found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {searchQuery
                ? `No organizations matching "${searchQuery}" in ${statusFilter} status.`
                : `No organizations registered under "${statusFilter}" status filter.`}
            </p>
            <button
              onClick={() => setIsOnboardTenantOpen(true)}
              className="mt-2 px-4 py-2 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer shadow-md shadow-[#28513D]/20"
            >
              <PlusCircle size={14} /> Onboard New Tenant
            </button>
          </div>
        ) : (
          <>
            {/* Mobile Card List (< 768px) */}
            <div className="md:hidden divide-y divide-[#D9DED7]/70 border border-[#D9DED7] rounded-2xl bg-white overflow-hidden">
              {filteredTenants.map((t) => (
                <div key={t._id || t.code} className="p-4 space-y-3 bg-white">
                  {/* Top Row: Org Identity + Status Pill */}
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[#F5F1E8] border border-[#D9DED7] flex items-center justify-center text-[#28513D] shrink-0">
                        <Building2 size={16} />
                      </div>
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => openTenantDetailsModal(t)}
                          className="font-bold text-slate-900 hover:text-[#28513D] transition text-left cursor-pointer text-sm leading-snug block truncate max-w-full"
                        >
                          {t.name}
                        </button>
                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                          <span className="font-mono font-bold text-[#28513D] bg-[#F5F1E8] border border-[#D9DED7] px-2 py-0.5 rounded-md text-[11px]">
                            {t.code}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(t.code)}
                            aria-label={`Copy code ${t.code}`}
                            className="p-1 rounded text-slate-400 hover:text-[#28513D] cursor-pointer"
                          >
                            {copiedId === t.code ? (
                              <Check size={12} className="text-emerald-600" />
                            ) : (
                              <Copy size={12} />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border inline-flex items-center gap-1.5 shrink-0 ${getStatusBadge(
                        t.status,
                      )}`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          t.status === "ACTIVE"
                            ? "bg-emerald-500"
                            : t.status === "SUSPENDED"
                            ? "bg-rose-500"
                            : "bg-slate-400"
                        }`}
                      />
                      {t.status || "ACTIVE"}
                    </span>
                  </div>

                  {/* Metadata Grid */}
                  <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-[#FBF9F4] border border-[#EFEAE0] text-xs">
                    <div className="min-w-0">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                        Contact Phone
                      </span>
                      {t.contactMobile ? (
                        <a
                          href={`tel:${t.contactMobile}`}
                          className="inline-flex items-center gap-1 text-slate-800 font-semibold mt-0.5 truncate max-w-full hover:text-[#28513D]"
                        >
                          <Phone size={11} className="text-[#28513D] shrink-0" />
                          <span className="truncate">{t.contactMobile}</span>
                        </a>
                      ) : (
                        <span className="text-slate-400 italic text-[11px] block mt-0.5">
                          Not provided
                        </span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                        Onboarded On
                      </span>
                      <span className="text-slate-700 font-medium block truncate mt-0.5">
                        {t.createdAt ? formatDueDate(t.createdAt) : "—"}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => openTenantDetailsModal(t)}
                      className="h-9 px-3 rounded-xl bg-[#F5F1E8] hover:bg-[#F0D8C0] text-[#28513D] border border-[#D9DED7] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer flex-1"
                    >
                      <Eye size={13} />
                      <span>Details</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openViewAdminsModal(t)}
                      className="h-9 px-3 rounded-xl bg-white hover:bg-[#F5F1E8] text-slate-700 border border-[#D9DED7] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer flex-1"
                    >
                      <Users size={13} />
                      <span>Admins</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openAssignAdminModal(t)}
                      className="h-9 px-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                      aria-label={`Add Admin to ${t.name}`}
                    >
                      <UserPlus size={13} className="text-amber-700" />
                      <span>+ Admin</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditTenantModal(t)}
                      className="h-9 px-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-[#D9DED7] text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                      aria-label={`Edit ${t.name}`}
                    >
                      <Edit size={13} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleTenantStatus(t)}
                      className={`h-9 px-2.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                        t.status === "ACTIVE"
                          ? "bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200"
                          : "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200"
                      }`}
                      aria-label={t.status === "ACTIVE" ? `Suspend ${t.name}` : `Activate ${t.name}`}
                    >
                      <Power size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table View (>= 768px) */}
            <div className="hidden md:block overflow-x-auto border border-[#D9DED7] rounded-2xl shadow-2xs bg-white min-h-[220px]">
              <table className="w-full min-w-[820px] text-left text-xs text-slate-700 table-fixed">
              <colgroup>
                <col className="w-[9%]" />
                <col className="w-[19%]" />
                <col className="w-[14%]" />
                <col className="w-[11%]" />
                <col className="w-[10%]" />
                <col className="w-[37%]" />
              </colgroup>
              <thead className="bg-[#F5F1E8] text-[10.5px] uppercase font-bold text-slate-500 tracking-wider border-b border-[#D9DED7]">
                <tr>
                  <th className="py-3 px-3.5 font-bold">Code</th>
                  <th className="py-3 px-3.5 font-bold">Organization Name</th>
                  <th className="py-3 px-3.5 font-bold">Contact Phone</th>
                  <th className="py-3 px-3.5 font-bold">Onboarded On</th>
                  <th className="py-3 px-3.5 font-bold">Status</th>
                  <th className="py-3 px-3.5 font-bold text-right">Administrative Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredTenants.map((t, idx) => (
                  <tr key={t._id || t.code} className="hover:bg-[#F5F1E8]/30 transition-colors duration-150 group">
                    <td className="py-2.5 px-3.5 whitespace-nowrap align-middle">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-[#28513D] bg-[#F5F1E8] border border-[#D9DED7] px-2 py-0.5 rounded-lg text-xs inline-block shadow-2xs">
                          {t.code}
                        </span>
                        <button
                          onClick={() => copyToClipboard(t.code)}
                          title="Copy Organization Code"
                          className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-[#28513D] transition p-0.5 rounded hover:bg-[#F5F1E8] cursor-pointer"
                        >
                          {copiedId === t.code ? <Check size={11} className="text-emerald-600" /> : <Copy size={11} />}
                        </button>
                      </div>
                    </td>
                    <td className="py-2.5 px-3.5 align-middle">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-7 h-7 rounded-lg bg-[#F5F1E8] border border-[#D9DED7] flex items-center justify-center text-[#28513D] font-bold text-xs shrink-0 shadow-2xs group-hover:border-[#28513D]/40 group-hover:bg-[#F5F1E8] transition">
                          <Building2 size={13} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <button
                            onClick={() => openTenantDetailsModal(t)}
                            className="font-bold text-slate-900 hover:text-[#28513D] transition text-left cursor-pointer text-xs sm:text-sm truncate block w-full leading-tight"
                            title={t.name}
                          >
                            {t.name}
                          </button>
                          {t._id && (
                            <div className="flex items-center gap-1 text-[10.5px] font-mono text-slate-400 mt-0.5 leading-none">
                              <span>ID: {t._id.slice(-8)}</span>
                              <button
                                onClick={() => copyToClipboard(t._id!)}
                                title="Copy Full ID"
                                className="opacity-0 group-hover:opacity-100 hover:text-[#28513D] transition cursor-pointer p-0.5"
                              >
                                {copiedId === t._id ? <Check size={10} className="text-emerald-600" /> : <Copy size={10} />}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3.5 whitespace-nowrap text-slate-600 font-medium text-xs align-middle">
                      {t.contactMobile ? (
                        <a
                          href={`tel:${t.contactMobile}`}
                          className="inline-flex items-center gap-1.5 text-slate-700 hover:text-[#28513D] transition"
                        >
                          <Phone size={12} className="text-[#28513D]/70 shrink-0" />
                          <span>{t.contactMobile}</span>
                        </a>
                      ) : (
                        <span className="text-slate-400 italic text-[11px]">Not provided</span>
                      )}
                    </td>

                    <td className="py-2.5 px-3.5 whitespace-nowrap text-slate-600 font-medium text-xs align-middle">
                      {t.createdAt ? formatDueDate(t.createdAt) : "—"}
                    </td>

                    <td className="py-2.5 px-3.5 whitespace-nowrap align-middle">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border inline-flex items-center gap-1.5 shadow-2xs ${getStatusBadge(
                          t.status,
                        )}`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            t.status === "ACTIVE"
                              ? "bg-emerald-500 animate-pulse"
                              : t.status === "SUSPENDED"
                              ? "bg-rose-500"
                              : "bg-slate-400"
                          }`}
                        />
                        {t.status || "ACTIVE"}
                      </span>
                    </td>
                    <td className="py-2.5 px-3.5 text-right whitespace-nowrap align-middle">
                      {/* Desktop Full Compact Action Group (min-[1200px]) */}
                      <div className="hidden min-[1200px]:flex items-center justify-end gap-1">
                        {/* 1. View Details (replaces Dossier) */}
                        <button
                          onClick={() => openTenantDetailsModal(t)}
                          className="h-7 px-2 rounded-lg bg-[#F5F1E8] hover:bg-[#F0D8C0] text-[#28513D] border border-[#D9DED7] text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer shadow-2xs shrink-0"
                          title="View Full Organization Details"
                        >
                          <Eye size={12} className="shrink-0" />
                          <span>View Details</span>
                        </button>

                        {/* 2. Admins */}
                        <button
                          onClick={() => openViewAdminsModal(t)}
                          className="h-7 px-2 rounded-lg bg-white hover:bg-[#F5F1E8] text-slate-700 border border-[#D9DED7] text-[11px] font-semibold inline-flex items-center gap-1 transition cursor-pointer shadow-2xs shrink-0"
                          title="Inspect Assigned PG Admins"
                        >
                          <Users size={12} className="shrink-0 text-slate-500" />
                          <span>Admins</span>
                        </button>

                        {/* 3. Add Admin */}
                        <button
                          onClick={() => openAssignAdminModal(t)}
                          className="h-7 px-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer shadow-2xs shrink-0"
                          title="Appoint New PG Admin"
                        >
                          <UserPlus size={12} className="shrink-0 text-amber-700" />
                          <span>Add Admin</span>
                        </button>

                        {/* 4. Edit */}
                        <button
                          onClick={() => openEditTenantModal(t)}
                          className="h-7 px-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-[#D9DED7] text-[11px] font-semibold inline-flex items-center gap-1 transition cursor-pointer shadow-2xs shrink-0"
                          title="Edit Organization Details"
                        >
                          <Edit size={12} className="shrink-0 text-slate-500" />
                          <span>Edit</span>
                        </button>

                        {/* 5. Suspend / Activate toggle */}
                        {t.status === "ACTIVE" ? (
                          <button
                            onClick={() => handleToggleTenantStatus(t)}
                            className="h-7 px-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer shadow-2xs shrink-0"
                            title="Suspend Tenant Organization"
                          >
                            <Power size={12} className="shrink-0 text-rose-600" />
                            <span>Suspend</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => handleToggleTenantStatus(t)}
                            className="h-7 px-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer shadow-2xs shrink-0"
                            title="Activate Tenant Organization"
                          >
                            <Power size={12} className="shrink-0 text-emerald-600" />
                            <span>Activate</span>
                          </button>
                        )}
                      </div>

                      {/* Tablet / Responsive View (<1200px): View Details + Admins + More Actions Dropdown */}
                      <div className="flex min-[1200px]:hidden items-center justify-end gap-1">
                        <button
                          onClick={() => openTenantDetailsModal(t)}
                          className="h-7 px-2 rounded-lg bg-[#F5F1E8] hover:bg-[#F0D8C0] text-[#28513D] border border-[#D9DED7] text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer shadow-2xs shrink-0"
                          title="View Full Organization Details"
                        >
                          <Eye size={12} className="shrink-0" />
                          <span>View Details</span>
                        </button>

                        <button
                          onClick={() => openViewAdminsModal(t)}
                          className="h-7 px-2 rounded-lg bg-white hover:bg-[#F5F1E8] text-slate-700 border border-[#D9DED7] text-[11px] font-semibold inline-flex items-center gap-1 transition cursor-pointer shadow-2xs shrink-0"
                          title="Inspect Assigned PG Admins"
                        >
                          <Users size={12} className="shrink-0 text-slate-500" />
                          <span>Admins</span>
                        </button>

                        {/* More Actions Dropdown */}
                        <div className="relative inline-block text-left">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveActionMenuTenantId(
                                activeActionMenuTenantId === (t._id || t.code) ? null : (t._id || t.code),
                              );
                            }}
                            className={`h-7 px-2 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer shadow-2xs ${
                              activeActionMenuTenantId === (t._id || t.code)
                                ? "bg-[#F5F1E8] text-[#28513D] border-[#28513D]"
                                : "bg-white hover:bg-[#F5F1E8] text-slate-700 border-[#D9DED7]"
                            }`}
                            title="More Actions"
                          >
                            <MoreHorizontal size={13} />
                            <span className="hidden sm:inline">More</span>
                          </button>

                          {activeActionMenuTenantId === (t._id || t.code) && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className={`absolute right-0 w-44 rounded-xl bg-white border border-[#D9DED7] shadow-lg shadow-slate-900/10 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100 text-left ${
                                idx >= filteredTenants.length - 2 && filteredTenants.length > 2
                                  ? "bottom-full mb-1"
                                  : "top-full mt-1"
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveActionMenuTenantId(null);
                                  openAssignAdminModal(t);
                                }}
                                className="w-full px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-amber-50 hover:text-amber-900 flex items-center gap-2 transition cursor-pointer"
                              >
                                <UserPlus size={13} className="text-amber-700 shrink-0" />
                                <span>Add Admin</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setActiveActionMenuTenantId(null);
                                  openEditTenantModal(t);
                                }}
                                className="w-full px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-[#F5F1E8] hover:text-slate-900 flex items-center gap-2 transition cursor-pointer"
                              >
                                <Edit size={13} className="text-slate-500 shrink-0" />
                                <span>Edit Organization</span>
                              </button>

                              <div className="my-1 border-t border-slate-100" />

                              {t.status === "ACTIVE" ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveActionMenuTenantId(null);
                                    handleToggleTenantStatus(t);
                                  }}
                                  className="w-full px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 flex items-center gap-2 transition cursor-pointer"
                                >
                                  <Power size={13} className="text-rose-600 shrink-0" />
                                  <span>Suspend Organization</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveActionMenuTenantId(null);
                                    handleToggleTenantStatus(t);
                                  }}
                                  className="w-full px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 flex items-center gap-2 transition cursor-pointer"
                                >
                                  <Power size={13} className="text-emerald-600 shrink-0" />
                                  <span>Activate Organization</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </>
        )}
      </div>

      {/* ========================================================= */}
      {/* MODAL 1: ONBOARD TENANT (POST /api/admin/tenants)          */}
      {/* ========================================================= */}
      <Modal
        isOpen={isOnboardTenantOpen}
        onClose={() => setIsOnboardTenantOpen(false)}
        title="Onboard PG Tenant"
        subtitle="Register new organization on Residoz"
        icon={Building}
        maxWidth="max-w-md"
        preventClose={isSubmitting}
      >
        <form onSubmit={handleCreateTenant} className="p-4 sm:p-6 space-y-4">
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
              Tenant Code <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. PG002"
              value={newTenantData.code}
              onChange={(e) => setNewTenantData({ ...newTenantData, code: e.target.value.toUpperCase() })}
              className="w-full h-11 px-3.5 rounded-xl border border-[#D9DED7] bg-white text-base sm:text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-3 focus:ring-[#28513D]/20 focus:border-[#28513D] shadow-2xs transition"
            />
            <p className="text-[10px] text-slate-400">Unique identifier for this organization across the system.</p>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
              Organization Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Beta Paying Guest"
              value={newTenantData.name}
              onChange={(e) => setNewTenantData({ ...newTenantData, name: e.target.value })}
              className="w-full h-11 px-3.5 rounded-xl border border-[#D9DED7] bg-white text-base sm:text-xs font-semibold text-slate-900 focus:outline-none focus:ring-3 focus:ring-[#28513D]/20 focus:border-[#28513D] shadow-2xs transition"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
              Contact Mobile <span className="text-rose-500">*</span>
            </label>
            <input
              type="tel"
              required
              maxLength={10}
              pattern="[0-9]{10}"
              inputMode="numeric"
              title="Please enter a 10-digit mobile number"
              placeholder="e.g. 9888888888"
              value={newTenantData.contactMobile}
              onChange={(e) => {
                const onlyNums = e.target.value.replace(/\D/g, "").slice(0, 10);
                setNewTenantData({ ...newTenantData, contactMobile: onlyNums });
              }}
              className="w-full h-11 px-3.5 rounded-xl border border-[#D9DED7] bg-white text-base sm:text-xs text-slate-900 focus:outline-none focus:ring-3 focus:ring-[#28513D]/20 focus:border-[#28513D] shadow-2xs transition"
            />
            <p className="text-[10px] text-slate-400">10-digit contact mobile for organizational alerts.</p>
          </div>

          <div className="flex gap-3 pt-3">
            <button
              type="button"
              onClick={() => setIsOnboardTenantOpen(false)}
              className="flex-1 h-11 rounded-xl bg-white hover:bg-[#F5F1E8] text-slate-700 text-xs font-bold transition cursor-pointer border border-[#D9DED7]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 h-11 rounded-xl bg-[#28513D] hover:bg-[#19382A] active:bg-[#19382A] disabled:opacity-50 text-white text-xs font-bold transition cursor-pointer shadow-md shadow-[#28513D]/25"
            >
              {isSubmitting ? "Onboarding..." : "Register Organization"}
            </button>
          </div>
        </form>
      </Modal>

      {/* ========================================================= */}
      {/* MODAL 2: TENANT DOSSIER / DETAILS (GET /api/admin/tenants/:id) */}
      {/* ========================================================= */}
      {isTenantDetailsOpen && selectedTenant && (
        <Modal
          isOpen={true}
          onClose={() => setIsTenantDetailsOpen(false)}
          title={`${selectedTenant.name} (${selectedTenant.code})`}
          subtitle="Tenant Organization Dossier"
          icon={Building2}
          maxWidth="max-w-2xl"
        >
          <div className="p-5 sm:p-6 space-y-6">

            {isLoadingDetails ? (
              <div className="p-12 text-center text-slate-500 text-xs">
                <RefreshCw size={24} className="animate-spin mx-auto text-[#28513D] mb-2" />
                Fetching fresh tenant dossier...
              </div>
            ) : (
              <div className="space-y-5">
                {/* Dossier Information Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Tenant Database ID</span>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-slate-800 truncate">
                        {selectedTenant._id}
                      </span>
                      <button
                        onClick={() => copyToClipboard(selectedTenant._id || "")}
                        className="text-slate-400 hover:text-[#28513D] cursor-pointer p-1"
                        title="Copy ID"
                      >
                        <Copy size={13} />
                      </button>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Contact Phone</span>
                    <span className="text-xs font-semibold text-slate-800 block">
                      {selectedTenant.contactMobile || "—"}
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50/60 border border-slate-100 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Registered At</span>
                    <span className="text-xs font-semibold text-slate-800 block">
                      {selectedTenant.createdAt ? new Date(selectedTenant.createdAt).toLocaleString() : "—"}
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50/60 border border-slate-100 space-y-1">
                    <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Last Updated</span>
                    <span className="text-xs font-semibold text-slate-800 block">
                      {selectedTenant.updatedAt ? new Date(selectedTenant.updatedAt).toLocaleString() : "—"}
                    </span>
                  </div>
                </div>

                {/* Assigned Admins Section */}
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <h4 className="text-xs font-bold text-[#17251D] uppercase tracking-wider flex items-center gap-1.5">
                      <Users size={15} className="text-[#28513D]" />
                      Assigned PG Admins ({(tenantAdmins[selectedTenant._id || ""] || []).length})
                    </h4>
                    <button
                      onClick={() => {
                        setIsTenantDetailsOpen(false);
                        openAssignAdminModal(selectedTenant);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[#F5F1E8] hover:bg-[#F0D8C0] text-[#28513D] border border-[#D9DED7] text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition"
                    >
                      <UserPlus size={13} /> Assign Admin
                    </button>
                  </div>

                  <div className="space-y-2.5 max-h-56 overflow-y-auto">
                    {(tenantAdmins[selectedTenant._id || ""] || []).length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-400 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7]">
                        No PG Admins assigned to this tenant yet.
                      </div>
                    ) : (
                      tenantAdmins[selectedTenant._id || ""].map((adm) => (
                        <div
                          key={adm._id}
                          className="p-3.5 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs hover:border-[#28513D]/40 transition"
                        >
                          <div className="min-w-0">
                            <span className="font-bold text-slate-900 block text-sm truncate">
                              {adm.profile ? `${adm.profile.firstName} ${adm.profile.lastName}` : "Admin"}
                            </span>
                            <span className="text-[11px] text-slate-500 font-medium">{adm.mobile}</span>
                          </div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border ${getStatusBadge(
                                adm.status,
                              )}`}
                            >
                              ● {adm.status}
                            </span>
                            <button
                              onClick={() => {
                                setIsTenantDetailsOpen(false);
                                openGlobalStatusModalForUser(
                                  adm._id,
                                  adm.profile ? `${adm.profile.firstName} ${adm.profile.lastName}` : adm.mobile,
                                  adm.status,
                                );
                              }}
                              className="px-2.5 py-1 rounded-lg bg-white hover:bg-[#F5F1E8] border border-[#D9DED7] hover:border-[#28513D]/40 text-[11px] font-bold text-[#28513D] cursor-pointer shadow-2xs transition"
                            >
                              Change Status
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Footer Controls */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-3 border-t border-[#D9DED7]">
                  <div className="flex items-center gap-2 flex-wrap">
                    {selectedTenant.status === "ACTIVE" ? (
                      <button
                        onClick={() => {
                          setIsTenantDetailsOpen(false);
                          handleToggleTenantStatus(selectedTenant);
                        }}
                        className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <Power size={13} /> Suspend Tenant
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          setIsTenantDetailsOpen(false);
                          handleToggleTenantStatus(selectedTenant);
                        }}
                        className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <Power size={13} /> Activate Tenant
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setIsTenantDetailsOpen(false);
                        openEditTenantModal(selectedTenant);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-[#F5F1E8] hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer border border-[#D9DED7]"
                    >
                      <Edit size={13} /> Edit Info
                    </button>

                    <button
                      onClick={() => setIsInspectionModalOpen(true)}
                      className="px-3.5 py-2 rounded-xl bg-[#F5F1E8] hover:bg-[#F0D8C0] text-[#28513D] border border-[#D9DED7] text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <CreditCard size={13} />
                      <span>Subscription &amp; Quotas</span>
                    </button>
                  </div>

                  <button
                    onClick={() => setIsTenantDetailsOpen(false)}
                    className="w-full sm:w-auto px-5 py-2 rounded-xl bg-white hover:bg-[#F5F1E8] text-slate-700 text-xs font-bold transition cursor-pointer border border-[#D9DED7]"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
        </div>
      </Modal>
      )}

      {/* ========================================================= */}
      {/* MODAL 3: EDIT TENANT (PATCH /api/admin/tenants/:tenantId)  */}
      {/* ========================================================= */}
      {isEditTenantOpen && selectedTenant && (
        <Modal
          isOpen={true}
          onClose={() => setIsEditTenantOpen(false)}
          title={`Edit Tenant (${selectedTenant.code})`}
          subtitle="Update organization details and operational status"
          icon={Edit}
          maxWidth="max-w-md"
          preventClose={isSubmitting}
        >
          <form onSubmit={handleUpdateTenant} className="p-4 sm:p-6 space-y-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  Organization Name
                </label>
                <input
                  type="text"
                  required
                  value={editTenantData.name || ""}
                  onChange={(e) => setEditTenantData({ ...editTenantData, name: e.target.value })}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D9DED7] bg-white text-base sm:text-xs font-semibold text-slate-900 focus:outline-none focus:ring-3 focus:ring-[#28513D]/20 focus:border-[#28513D] shadow-2xs transition"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  Contact Mobile <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  pattern="[0-9]{10}"
                  inputMode="numeric"
                  title="Please enter a 10-digit mobile number"
                  placeholder="e.g. 9888888888"
                  value={editTenantData.contactMobile || ""}
                  onChange={(e) => {
                    const onlyNums = e.target.value.replace(/\D/g, "").slice(0, 10);
                    setEditTenantData({ ...editTenantData, contactMobile: onlyNums });
                  }}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D9DED7] bg-white text-base sm:text-xs text-slate-900 focus:outline-none focus:ring-3 focus:ring-[#28513D]/20 focus:border-[#28513D] shadow-2xs transition"
                />
                <p className="text-[10px] text-slate-400">10-digit contact mobile for organizational alerts.</p>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  Organization Status
                </label>
                <select
                  value={editTenantData.status}
                  onChange={(e) =>
                    setEditTenantData({ ...editTenantData, status: e.target.value as any })
                  }
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D9DED7] bg-white text-base sm:text-xs font-semibold text-slate-900 focus:outline-none focus:ring-3 focus:ring-[#28513D]/20 focus:border-[#28513D] shadow-2xs transition"
                >
                  <option value="ACTIVE">ACTIVE (Operational)</option>
                  <option value="INACTIVE">INACTIVE (Temporarily Closed)</option>
                  <option value="SUSPENDED">SUSPENDED (Access Blocked)</option>
                </select>
                <p className="text-[10px] text-slate-400">
                  Changing status to SUSPENDED blocks platform logins for this PG's admins and residents.
                </p>
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsEditTenantOpen(false)}
                  className="flex-1 h-11 rounded-xl bg-white hover:bg-[#F5F1E8] text-slate-700 text-xs font-bold transition cursor-pointer border border-[#D9DED7]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 h-11 rounded-xl bg-[#28513D] hover:bg-[#19382A] active:bg-[#19382A] disabled:opacity-50 text-white text-xs font-bold transition cursor-pointer shadow-md shadow-[#28513D]/25"
                >
                  {isSubmitting ? "Updating..." : "Save Changes"}
                </button>
              </div>
            </form>
      </Modal>
      )}

      {/* ========================================================= */}
      {/* MODAL 4: ASSIGN PG ADMIN (POST /api/admin/tenants/:id/admins)*/}
      {/* ========================================================= */}
      {isAssignAdminOpen && selectedTenant && (
        <Modal
          isOpen={true}
          onClose={() => setIsAssignAdminOpen(false)}
          title={`Assign Admin to ${selectedTenant.name}`}
          subtitle="Create new PG_ADMIN credentials for this tenant"
          icon={UserPlus}
          maxWidth="max-w-md"
          preventClose={isSubmitting}
        >
          <form onSubmit={handleAssignAdmin} className="p-4 sm:p-6 space-y-4">
              <div className="p-3.5 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] flex items-center justify-between flex-wrap gap-2 text-xs">
                <div className="min-w-0">
                  <span className="font-bold text-slate-900 block truncate">{selectedTenant.name}</span>
                  <span className="font-mono text-[11px] text-[#28513D] font-bold">Code: {selectedTenant.code}</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7] shrink-0">
                  Role: PG_ADMIN
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                    First Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Anita"
                    value={newAdminData.firstName}
                    onChange={(e) => {
                      setNewAdminData({ ...newAdminData, firstName: e.target.value });
                      if (adminFormErrors.firstName) {
                        setAdminFormErrors((prev) => ({ ...prev, firstName: undefined }));
                      }
                    }}
                    className={`w-full h-11 px-3.5 rounded-xl border bg-white text-base sm:text-xs font-semibold text-slate-900 focus:outline-none focus:ring-3 shadow-2xs transition ${
                      adminFormErrors.firstName
                        ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15"
                        : "border-[#D9DED7] focus:border-[#28513D] focus:ring-[#28513D]/20"
                    }`}
                  />
                  {adminFormErrors.firstName && (
                    <p className="text-[10.5px] text-rose-600 font-semibold flex items-center gap-1 mt-0.5">
                      <AlertCircle size={11} /> {adminFormErrors.firstName}
                    </p>
                  )}
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                    Last Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Roy"
                    value={newAdminData.lastName}
                    onChange={(e) => {
                      setNewAdminData({ ...newAdminData, lastName: e.target.value });
                      if (adminFormErrors.lastName) {
                        setAdminFormErrors((prev) => ({ ...prev, lastName: undefined }));
                      }
                    }}
                    className={`w-full h-11 px-3.5 rounded-xl border bg-white text-base sm:text-xs font-semibold text-slate-900 focus:outline-none focus:ring-3 shadow-2xs transition ${
                      adminFormErrors.lastName
                        ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15"
                        : "border-[#D9DED7] focus:border-[#28513D] focus:ring-[#28513D]/20"
                    }`}
                  />
                  {adminFormErrors.lastName && (
                    <p className="text-[10.5px] text-rose-600 font-semibold flex items-center gap-1 mt-0.5">
                      <AlertCircle size={11} /> {adminFormErrors.lastName}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  Mobile Number <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  pattern="[0-9]{10}"
                  inputMode="numeric"
                  title="Please enter a 10-digit mobile number"
                  placeholder="e.g. 9888888888"
                  value={newAdminData.mobile}
                  onChange={(e) => {
                    const onlyNums = e.target.value.replace(/\D/g, "").slice(0, 10);
                    setNewAdminData({ ...newAdminData, mobile: onlyNums });
                    if (adminFormErrors.mobile) {
                      setAdminFormErrors((prev) => ({ ...prev, mobile: undefined }));
                    }
                  }}
                  className={`w-full h-11 px-3.5 rounded-xl border bg-white text-base sm:text-xs text-slate-900 focus:outline-none focus:ring-3 shadow-2xs transition ${
                    adminFormErrors.mobile
                      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15"
                      : "border-[#D9DED7] focus:border-[#28513D] focus:ring-[#28513D]/20"
                  }`}
                />
                {adminFormErrors.mobile ? (
                  <p className="text-[10.5px] text-rose-600 font-semibold flex items-center gap-1 mt-0.5">
                    <AlertCircle size={11} /> {adminFormErrors.mobile}
                  </p>
                ) : (
                  <p className="text-[10px] text-slate-400 mt-1">
                    10-digit mobile number for administrative login.
                  </p>
                )}
              </div>

              <div className="p-3.5 rounded-2xl bg-[#F5F1E8]/70 border border-[#D9DED7] flex items-start gap-3 text-xs">
                <div className="w-9 h-9 rounded-xl bg-white border border-[#D9DED7] text-[#28513D] flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                  <KeyRound size={17} />
                </div>
                <div className="space-y-0.5 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 text-xs">Password Auto-Generated</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#28513D]/10 text-[#28513D] border border-[#28513D]/20">
                      Auto by Backend
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    A secure password will be automatically generated by the backend and assigned to this administrator upon registration.
                  </p>
                </div>
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsAssignAdminOpen(false)}
                  className="flex-1 h-11 rounded-xl bg-white hover:bg-[#F5F1E8] text-slate-700 text-xs font-bold transition cursor-pointer border border-[#D9DED7]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 h-11 rounded-xl bg-[#28513D] hover:bg-[#19382A] active:bg-[#19382A] disabled:opacity-50 text-white text-xs font-bold transition cursor-pointer shadow-md shadow-[#28513D]/25"
                >
                  {isSubmitting ? "Assigning..." : "Assign PG Admin"}
                </button>
              </div>
            </form>
      </Modal>
      )}

      {/* ========================================================= */}
      {/* MODAL 5: ASSIGNED ADMINS LIST (GET /api/admin/tenants/:id/admins) */}
      {/* ========================================================= */}
      {isAdminsListOpen && selectedTenant && (
        <Modal
          isOpen={true}
          onClose={() => setIsAdminsListOpen(false)}
          title={`PG Admins — ${selectedTenant.name}`}
          subtitle="Administrators assigned to manage this tenant"
          icon={Users}
          maxWidth="max-w-lg"
        >
          <div className="p-4 sm:p-6 space-y-4">

            <div className="space-y-3 max-h-80 overflow-y-auto">
              {(tenantAdmins[selectedTenant._id || ""] || []).length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-400 border border-[#D9DED7] rounded-2xl bg-[#F5F1E8] space-y-2">
                  <Users size={24} className="mx-auto text-slate-300" />
                  <p className="font-semibold text-slate-600">No PG Admins assigned yet</p>
                  <p className="text-slate-400 text-[11px]">Click "Assign New Admin" to onboard one.</p>
                </div>
              ) : (
                tenantAdmins[selectedTenant._id || ""].map((adm) => (
                  <div
                    key={adm._id}
                    className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs hover:border-[#28513D]/40 transition"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-slate-900 block text-sm truncate">
                        {adm.profile ? `${adm.profile.firstName} ${adm.profile.lastName}` : "PG Admin"}
                      </span>
                      <span className="text-[11px] text-slate-500 font-medium flex items-center gap-1.5 mt-0.5">
                        <Phone size={11} className="text-[#28513D]" />
                        {adm.mobile}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400 block mt-0.5 truncate">
                        User ID: {adm._id}
                      </span>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1.5">
                      <span
                        className={`px-3 py-0.5 rounded-full text-[10.5px] font-bold border ${getStatusBadge(
                          adm.status,
                        )}`}
                      >
                        ● {adm.status}
                      </span>
                      <button
                        onClick={() => {
                          setIsAdminsListOpen(false);
                          openGlobalStatusModalForUser(
                            adm._id,
                            adm.profile ? `${adm.profile.firstName} ${adm.profile.lastName}` : adm.mobile,
                            adm.status,
                          );
                        }}
                        className="px-2.5 py-1 rounded-xl bg-white hover:bg-[#F5F1E8] border border-[#D9DED7] hover:border-[#28513D]/40 text-[11px] font-bold text-[#28513D] cursor-pointer shadow-2xs transition"
                      >
                        Change Status
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center justify-between flex-wrap gap-2 pt-3 border-t border-[#D9DED7]">
              <button
                onClick={() => {
                  setIsAdminsListOpen(false);
                  openAssignAdminModal(selectedTenant);
                }}
                className="px-3.5 py-2 rounded-xl bg-[#F5F1E8] hover:bg-[#F0D8C0] text-[#28513D] border border-[#D9DED7] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
              >
                <UserPlus size={13} /> Assign Another Admin
              </button>

              <button
                onClick={() => setIsAdminsListOpen(false)}
                className="px-5 py-2 rounded-xl bg-white hover:bg-[#F5F1E8] text-slate-700 text-xs font-bold transition cursor-pointer border border-[#D9DED7]"
              >
                Close
              </button>
            </div>
          </div>
      </Modal>
      )}

      {/* ========================================================= */}
      {/* MODAL 6: GLOBAL USER STATUS (PATCH /api/admin/users/:userId/status) */}
      {/* ========================================================= */}
      <Modal
        isOpen={isGlobalStatusModalOpen}
        onClose={() => setIsGlobalStatusModalOpen(false)}
        title="Global User Status"
        subtitle="Update account operational status platform-wide"
        icon={Shield}
        maxWidth="max-w-md"
        preventClose={isSubmitting}
      >
        <form onSubmit={handleGlobalStatusSubmit} className="p-4 sm:p-6 space-y-4">
              {globalStatusData.userName && (
                <div className="p-3.5 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] flex items-center justify-between flex-wrap gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900 block truncate">{globalStatusData.userName}</span>
                    <span className="font-mono text-[11px] text-[#28513D] font-bold">Target Account</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7] shrink-0">
                    Platform User
                  </span>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  Target User Database ID <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 65ab1234567890abcdef"
                  value={globalStatusData.userId}
                  onChange={(e) =>
                    setGlobalStatusData({ ...globalStatusData, userId: e.target.value })
                  }
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D9DED7] bg-white text-base sm:text-xs text-slate-900 font-mono font-bold focus:outline-none focus:ring-3 focus:ring-[#28513D]/20 focus:border-[#28513D] shadow-2xs transition"
                />
                <p className="text-[10px] text-slate-400">
                  Global MongoDB ObjectId of the user account to update.
                </p>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  New Account Status <span className="text-rose-500">*</span>
                </label>
                <select
                  value={globalStatusData.status}
                  onChange={(e) =>
                    setGlobalStatusData({
                      ...globalStatusData,
                      status: e.target.value as UserStatus,
                    })
                  }
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D9DED7] bg-white text-base sm:text-xs font-semibold text-slate-900 focus:outline-none focus:ring-3 focus:ring-[#28513D]/20 focus:border-[#28513D] shadow-2xs transition"
                >
                  <option value="ACTIVE">ACTIVE (Authorized & Operational)</option>
                  <option value="INACTIVE">INACTIVE (Temporarily Disabled)</option>
                  <option value="SUSPENDED">SUSPENDED (Access Denied / Blocked)</option>
                  <option value="PENDING">PENDING (Awaiting Onboarding)</option>
                </select>
              </div>

              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                <AlertCircle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                <p className="leading-relaxed text-[11px]">
                  <b>Platform Security Note:</b> Changing status to SUSPENDED immediately invalidates
                  active user sessions and denies token generation across all modules.
                </p>
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsGlobalStatusModalOpen(false)}
                  className="flex-1 h-11 rounded-xl bg-white hover:bg-[#F5F1E8] text-slate-700 text-xs font-bold transition cursor-pointer border border-[#D9DED7]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 h-11 rounded-xl bg-[#28513D] hover:bg-[#19382A] active:bg-[#19382A] disabled:opacity-50 text-white text-xs font-bold transition cursor-pointer shadow-md shadow-[#28513D]/25"
                >
                  {isSubmitting ? "Updating..." : "Update Status Globally"}
                </button>
              </div>
            </form>
      </Modal>

      {/* Tenant Subscription Dossier Inspection Modal */}
      <TenantSubscriptionInspectionModal
        tenantId={selectedTenant?._id || null}
        tenantName={selectedTenant?.name}
        tenantCode={selectedTenant?.code}
        isOpen={isInspectionModalOpen}
        onClose={() => setIsInspectionModalOpen(false)}
      />
    </div>
  );
}
