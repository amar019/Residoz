import React, { useEffect, useState, useMemo } from "react";
import {
  Search,
  Eye,
  Calendar,
  Filter,
  RefreshCw,
  ShieldCheck,
  AlertCircle,
  X,
  Clock,
  CheckCircle2,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../../Redux/store";
import { fetchTenantsThunk } from "../../superAdmin/superAdminSlice";
import { fetchSubscriptionSummaryThunk } from "../superAdminSubscriptionSlice";
import { SubscriptionStatusBadge } from "../components/SubscriptionStatusBadge";
import { TenantSubscriptionInspectionModal } from "../components/TenantSubscriptionInspectionModal";
import { formatDueDate, getSubscriptionDaysRemaining } from "../../../utils/dateUtils";

export const SuperAdminTenantSubscriptionsPage: React.FC = () => {
  const dispatch = useAppDispatch();

  // Search Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  // Tenant Inspection Modal State (GET /api/admin/subscriptions/tenants/:tenantId)
  const [inspectTenantId, setInspectTenantId] = useState<string | null>(null);
  const [inspectTenantName, setInspectTenantName] = useState<string>("");
  const [inspectTenantCode, setInspectTenantCode] = useState<string>("");
  const [isInspectionModalOpen, setIsInspectionModalOpen] = useState(false);

  // Redux State
  const {
    tenants,
    tenantsLastFetchedKey,
    tenantsLastFetchedAt,
    isLoading: isLoadingTenants,
  } = useAppSelector((state) => state.superAdmin);
  const {
    summary,
    tenantSubscriptions,
    summaryLastFetchedAt,
    isLoading: isLoadingSummary,
  } = useAppSelector((state) => state.superAdminSubscription);

  const loadData = () => {
    dispatch(fetchSubscriptionSummaryThunk());
    dispatch(fetchTenantsThunk());
  };

  useEffect(() => {
    const now = Date.now();
    const CACHE_TTL_MS = 60_000;
    if (!summary || !summaryLastFetchedAt || now - summaryLastFetchedAt > CACHE_TTL_MS) {
      dispatch(fetchSubscriptionSummaryThunk());
    }
    if (
      tenantsLastFetchedKey !== "ALL" ||
      !tenantsLastFetchedAt ||
      now - tenantsLastFetchedAt > CACHE_TTL_MS
    ) {
      dispatch(fetchTenantsThunk());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  const handleOpenInspection = (id: string, name?: string, code?: string) => {
    setInspectTenantId(id);
    setInspectTenantName(name || "Tenant Organization");
    setInspectTenantCode(code || "");
    setIsInspectionModalOpen(true);
  };

  // Filter tenants directory
  const filteredTenants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tenants.filter((t) => {
      // Search matching
      const matchesSearch =
        !q ||
        t.name?.toLowerCase().includes(q) ||
        t.code?.toLowerCase().includes(q) ||
        (t.contactMobile && t.contactMobile.includes(q));

      if (!matchesSearch) return false;

      // Status matching
      if (statusFilter === "ALL") return true;

      const subData = t._id ? tenantSubscriptions[t._id] : undefined;
      const endRaw =
        subData?.trialEndDate ||
        t.subscription?.trialEndDate ||
        t.trialEndDate;
      const daysRemaining =
        typeof subData?.daysRemaining === "number"
          ? subData.daysRemaining
          : getSubscriptionDaysRemaining(
              endRaw,
              t.subscription?.daysRemaining ?? t.daysRemaining,
            );

      const subStatus =
        subData?.status ||
        t.subscription?.status ||
        (daysRemaining !== null && daysRemaining > 0 ? "TRIAL" : "EXPIRED");

      return subStatus.toUpperCase() === statusFilter.toUpperCase();
    });
  }, [tenants, searchQuery, statusFilter, tenantSubscriptions]);

  const isLoading = isLoadingTenants || isLoadingSummary;

  return (
    <div className="w-full space-y-4 animate-in fade-in duration-150">
      {/* 1. Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#D9DED7]">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
            <span>Platform Governance</span>
            <span className="text-slate-300">/</span>
            <span className="text-[#28513D]">Subscriptions</span>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black text-[#17251D] tracking-tight">
              Tenant Subscriptions
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7]">
              {tenants.length} Tenant Accounts
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Inspect tenant organizations&apos; subscription status, trial countdowns, bed quotas, and account health.
          </p>
        </div>

        <button
          type="button"
          onClick={loadData}
          disabled={isLoading}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-3.5 py-2.5 sm:py-2 rounded-xl text-xs font-bold text-slate-700 bg-white border border-[#D9DED7] hover:bg-[#F5F1E8] hover:text-[#17251D] transition shadow-2xs cursor-pointer disabled:opacity-60 shrink-0"
        >
          <RefreshCw size={13} className={isLoading ? "animate-spin text-[#28513D]" : ""} />
          <span>Sync Records</span>
        </button>
      </div>

      {/* 2. Tenant Subscription Metrics (3 Equal-Width Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-3.5">
        {/* Active Subscriptions */}
        <div className="bg-gradient-to-br from-emerald-50/40 via-white to-white p-4 rounded-2xl border border-emerald-200/80 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center">
              <ShieldCheck size={16} />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/60">
              Paid
            </span>
          </div>
          <div>
            <span className="text-2xl sm:text-3xl font-black text-slate-900 block leading-tight">
              {summary?.activeSubscriptions ?? 0}
            </span>
            <span className="text-xs font-semibold text-slate-500 block mt-0.5">
              Active Paid Subscriptions
            </span>
          </div>
        </div>

        {/* Active Trials */}
        <div className="bg-gradient-to-br from-[#F5F1E8]/50 via-white to-white p-4 rounded-2xl border border-[#D9DED7] shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-xl bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7] flex items-center justify-center">
              <Clock size={16} />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#28513D] bg-[#F5F1E8] px-2.5 py-0.5 rounded-full border border-[#D9DED7]">
              45d Trial
            </span>
          </div>
          <div>
            <span className="text-2xl sm:text-3xl font-black text-slate-900 block leading-tight">
              {summary?.trialSubscriptions ?? 0}
            </span>
            <span className="text-xs font-semibold text-slate-500 block mt-0.5">
              Active 45-Day Trials
            </span>
          </div>
        </div>

        {/* Expired Accounts */}
        <div className="bg-gradient-to-br from-rose-50/40 via-white to-white p-4 rounded-2xl border border-rose-200/80 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 flex items-center justify-center">
              <AlertCircle size={16} />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-800 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200/60">
              Lapsed
            </span>
          </div>
          <div>
            <span className="text-2xl sm:text-3xl font-black text-slate-900 block leading-tight">
              {summary?.expiredSubscriptions ?? 0}
            </span>
            <span className="text-xs font-semibold text-slate-500 block mt-0.5">
              Expired Accounts
            </span>
          </div>
        </div>
      </div>

      {/* 3. Tenants Directory Table Container */}
      <div className="bg-white rounded-2xl border border-[#D9DED7] shadow-2xs overflow-hidden w-full">
        {/* Integrated Card Header & Search/Filter Controls */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-3 border-b border-[#D9DED7] bg-[#F5F1E8]/60 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center flex-wrap gap-2">
              <h3 className="text-sm font-extrabold text-[#17251D]">
                Tenant Organizations Subscription &amp; Quota Inspection
              </h3>
              <span className="text-[10px] font-extrabold text-slate-600 bg-white px-2 py-0.5 rounded-full border border-[#D9DED7] shrink-0">
                {filteredTenants.length} of {tenants.length}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Inspect complete subscription state, configured rentable bed count, active properties, and transaction history.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
            {/* Status Filter Dropdown */}
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter tenants by subscription status"
                className="w-full sm:w-auto h-10 sm:h-auto px-3 py-1.5 pr-8 rounded-xl border border-[#D9DED7] bg-white text-base sm:text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] appearance-none cursor-pointer shadow-2xs"
              >
                <option value="ALL">All Statuses</option>
                <option value="TRIAL">In Trial</option>
                <option value="ACTIVE">Active (Paid)</option>
                <option value="EXPIRED">Expired</option>
                <option value="GRACE_PERIOD">Grace Period</option>
              </select>
              <Filter size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>

            {/* Search Box */}
            <div className="relative w-full sm:w-64">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Search tenant name, code..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-10 sm:h-auto pl-8.5 pr-8 py-1.5 rounded-xl border border-[#D9DED7] bg-white text-base sm:text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] transition shadow-2xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Card View (< 768px) */}
        <div className="md:hidden divide-y divide-slate-100">
          {filteredTenants.map((tenant) => {
            const subData = tenant._id ? tenantSubscriptions[tenant._id] : undefined;
            const onboardedDate = formatDueDate(tenant.createdAt);
            const endRaw =
              subData?.trialEndDate ||
              tenant.subscription?.trialEndDate ||
              tenant.trialEndDate;
            const daysRemaining =
              typeof subData?.daysRemaining === "number"
                ? subData.daysRemaining
                : getSubscriptionDaysRemaining(
                    endRaw,
                    tenant.subscription?.daysRemaining ?? tenant.daysRemaining,
                  );
            const subStatus =
              subData?.status ||
              tenant.subscription?.status ||
              (daysRemaining !== null && daysRemaining > 0 ? "TRIAL" : "EXPIRED");

            return (
              <div key={tenant._id || tenant.code} className="p-4 space-y-3 bg-white">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0">
                    <strong className="text-slate-900 text-sm block truncate">
                      {tenant.name}
                    </strong>
                    <span className="font-mono text-slate-500 text-[11px] font-semibold block mt-0.5">
                      Code: {tenant.code}
                    </span>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <SubscriptionStatusBadge status={subStatus} size="sm" />
                    {daysRemaining !== null && daysRemaining > 0 && (
                      <span className="text-[10px] bg-[#F5F1E8] text-[#28513D] font-bold px-2 py-0.5 rounded-full border border-[#D9DED7]">
                        {daysRemaining}d left
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-[#FBF9F4] border border-[#EFEAE0] text-xs">
                  <div className="min-w-0">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                      Contact Phone
                    </span>
                    {tenant.contactMobile ? (
                      <a
                        href={`tel:${tenant.contactMobile}`}
                        className="text-slate-800 font-semibold block truncate mt-0.5 hover:text-[#28513D]"
                      >
                        {tenant.contactMobile}
                      </a>
                    ) : (
                      <span className="text-slate-400 block mt-0.5">—</span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                      Onboarded On
                    </span>
                    <div className="flex items-center gap-1 font-semibold text-slate-700 mt-0.5 truncate">
                      <Calendar size={12} className="text-slate-400 shrink-0" />
                      <span className="truncate">{onboardedDate}</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleOpenInspection(tenant._id || "", tenant.name, tenant.code)}
                  className="w-full h-9.5 px-3 rounded-xl bg-[#F5F1E8] hover:bg-[#F0D8C0] text-[#28513D] border border-[#D9DED7] font-bold text-xs inline-flex items-center justify-center gap-1.5 transition cursor-pointer shadow-2xs"
                >
                  <Eye size={13} />
                  <span>Inspect Subscription</span>
                </button>
              </div>
            );
          })}

          {filteredTenants.length === 0 && (
            <div className="py-10 px-4 text-center flex flex-col items-center justify-center space-y-1.5">
              <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200/80">
                <CheckCircle2 size={16} />
              </div>
              <span className="text-xs font-bold text-slate-800">
                {searchQuery ? "No matching tenant organizations" : "No Tenant Records Found"}
              </span>
              <p className="text-[11px] text-slate-400 max-w-sm">
                {searchQuery
                  ? `No organizations match "${searchQuery}" in ${statusFilter} status.`
                  : "No tenant organizations found matching the filter criteria."}
              </p>
            </div>
          )}
        </div>

        {/* Desktop Table (>= 768px) */}
        <div className="hidden md:block overflow-x-auto w-full">
          <table className="w-full min-w-[720px] text-left text-xs table-fixed">
            <colgroup>
              <col className="w-[28%]" />
              <col className="w-[18%]" />
              <col className="w-[16%]" />
              <col className="w-[18%]" />
              <col className="w-[20%]" />
            </colgroup>
            <thead className="bg-[#F5F1E8] text-slate-600 uppercase font-bold text-[10.5px] tracking-wider border-b border-[#D9DED7]">
              <tr>
                <th className="py-3 px-3.5 sm:px-4">Tenant Organization</th>
                <th className="py-3 px-3.5 sm:px-4">Contact Phone</th>
                <th className="py-3 px-3.5 sm:px-4">Onboarded On</th>
                <th className="py-3 px-3.5 sm:px-4">Subscription Status</th>
                <th className="py-3 px-3.5 sm:px-4 text-right">Subscription Audit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredTenants.map((tenant) => {
                const subData = tenant._id ? tenantSubscriptions[tenant._id] : undefined;

                const onboardedDate = formatDueDate(tenant.createdAt);

                const endRaw =
                  subData?.trialEndDate ||
                  tenant.subscription?.trialEndDate ||
                  tenant.trialEndDate;

                const daysRemaining =
                  typeof subData?.daysRemaining === "number"
                    ? subData.daysRemaining
                    : getSubscriptionDaysRemaining(
                        endRaw,
                        tenant.subscription?.daysRemaining ?? tenant.daysRemaining,
                      );

                const subStatus =
                  subData?.status ||
                  tenant.subscription?.status ||
                  (daysRemaining !== null && daysRemaining > 0 ? "TRIAL" : "EXPIRED");

                return (
                  <tr key={tenant._id} className="hover:bg-[#F5F1E8]/60 transition-colors">
                    <td className="py-2.5 px-3.5 sm:px-4">
                      <strong className="text-slate-900 text-xs sm:text-sm block truncate max-w-[220px]">
                        {tenant.name}
                      </strong>
                      <span className="font-mono text-slate-500 text-[11px] font-semibold">
                        Code: {tenant.code}
                      </span>
                    </td>

                    <td className="py-2.5 px-3.5 sm:px-4 text-slate-600 font-medium whitespace-nowrap">
                      {tenant.contactMobile || "—"}
                    </td>

                    <td className="py-2.5 px-3.5 sm:px-4 text-slate-700 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 font-semibold text-xs">
                        <Calendar size={13} className="text-slate-400" />
                        <span>{onboardedDate}</span>
                      </div>
                    </td>

                    <td className="py-2.5 px-3.5 sm:px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <SubscriptionStatusBadge status={subStatus} size="sm" />
                        {daysRemaining !== null && daysRemaining > 0 && (
                          <span className="text-[10px] bg-[#F5F1E8] text-[#28513D] font-bold px-2 py-0.5 rounded-full border border-[#D9DED7]">
                            {daysRemaining}d left
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-2.5 px-3.5 sm:px-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => handleOpenInspection(tenant._id || "", tenant.name, tenant.code)}
                        className="h-7 px-2.5 rounded-lg bg-[#F5F1E8] hover:bg-[#F0D8C0] text-[#28513D] border border-[#D9DED7] font-bold text-xs inline-flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
                      >
                        <Eye size={12} />
                        <span>Inspect Subscription</span>
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filteredTenants.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-9 sm:py-11 text-center">
                    <div className="flex flex-col items-center justify-center space-y-1.5">
                      <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200/80">
                        <CheckCircle2 size={16} />
                      </div>
                      <span className="text-xs font-bold text-slate-800">
                        {searchQuery ? "No matching tenant organizations" : "No Tenant Records Found"}
                      </span>
                      <p className="text-[11px] text-slate-400 max-w-sm">
                        {searchQuery
                          ? `No organizations match "${searchQuery}" in ${statusFilter} status.`
                          : "No tenant organizations found matching the filter criteria."}
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Tenant Subscription Complete Dossier Inspection Modal */}
      <TenantSubscriptionInspectionModal
        tenantId={inspectTenantId}
        tenantName={inspectTenantName}
        tenantCode={inspectTenantCode}
        isOpen={isInspectionModalOpen}
        onClose={() => {
          setIsInspectionModalOpen(false);
          setInspectTenantId(null);
        }}
      />
    </div>
  );
};

export default SuperAdminTenantSubscriptionsPage;