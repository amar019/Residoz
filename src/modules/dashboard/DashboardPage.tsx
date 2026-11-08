import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  BedDouble,
  Users,
  CreditCard,
  ShieldCheck,
  MessageSquare,
  AlertTriangle,
  CheckCircle2,
  Clock,
  AlertCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  ArrowUpRight,
  TrendingUp,
  RotateCcw,
  Calendar,
  Sparkles,
} from "lucide-react";
import type { Property } from "../../types/property.types";
import type { DashboardAnalyticsData } from "../../types/analytics.types";
import { getDashboardAnalyticsAPI } from "./dashboardAPI";
import { getPropertiesAPI } from "../properties/propertyAPI";
import { extractApiErrorMessage } from "../../utils/apiErrorHandler";
import { PageLoader } from "../../components/common/PageLoader";
import { useTenantWorkspace } from "../../utils/useTenantWorkspace";

/**
 * Format numeric currency to INR standard (e.g. ₹13,000)
 */
const formatINR = (val?: number | null): string => {
  const num = typeof val === "number" && !isNaN(val) ? val : 0;
  return `₹${num.toLocaleString("en-IN")}`;
};

/**
 * Format percentage safely with one decimal place if needed
 */
const formatPercent = (val?: number | null): string => {
  if (val === undefined || val === null || isNaN(val)) return "0%";
  const num = val > 0 && val < 1 ? val * 100 : val;
  const clamped = Math.min(100, Math.max(0, num));
  return `${clamped.toFixed(1).replace(/\.0$/, "")}%`;
};

/**
 * Format YYYY-MM into human-readable month name e.g. "October 2026"
 */
const formatMonthDisplay = (monthStr?: string | null): string => {
  if (!monthStr || !monthStr.includes("-")) return "Current Cycle";
  try {
    const [yearStr, monthNumStr] = monthStr.split("-");
    const year = parseInt(yearStr, 10);
    const monthIndex = parseInt(monthNumStr, 10) - 1;
    const date = new Date(year, monthIndex, 1);
    if (isNaN(date.getTime())) return monthStr;
    return date.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  } catch {
    return monthStr;
  }
};

/**
 * Get current month formatted as YYYY-MM
 */
const getCurrentMonthString = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
};

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const monthInputRef = useRef<HTMLInputElement>(null);
  const { tenantName } = useTenantWorkspace();

  // Filter States
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonthString());
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>("ALL");
  const [isInitialLoadDone, setIsInitialLoadDone] = useState<boolean>(false);

  // Data States
  const [analyticsData, setAnalyticsData] = useState<DashboardAnalyticsData | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Active Selected Property (or null for "ALL")
  const selectedProperty = useMemo(() => {
    if (selectedPropertyId === "ALL") return null;
    return properties.find((p) => p._id === selectedPropertyId) || null;
  }, [selectedPropertyId, properties]);

  // Dynamic Workspace / Tenant Display Name
  const workspaceDisplayName = useMemo(() => {
    if (tenantName) return tenantName;
    if (properties.length === 1 && properties[0]?.name) {
      return properties[0].name;
    }
    return "PG Workspace";
  }, [tenantName, properties]);

  // Contextual Subtitle
  const contextSubtitle = useMemo(() => {
    if (selectedProperty) {
      return `Viewing operations for ${selectedProperty.name} • ${formatMonthDisplay(selectedMonth)}`;
    }
    if (properties.length > 1) {
      return `Portfolio operations across all ${properties.length} properties • ${formatMonthDisplay(selectedMonth)}`;
    }
    return "Real-time PG operational capacity, rent realization, caution deposits & resident support.";
  }, [selectedProperty, properties.length, selectedMonth]);

  // 1. Fetch available properties for filter dropdown
  useEffect(() => {
    let isMounted = true;
    const fetchProps = async () => {
      try {
        const res = await getPropertiesAPI();
        if (isMounted && res.success && Array.isArray(res.data)) {
          setProperties(res.data);
        }
      } catch {
        // Non-blocking for properties dropdown
      }
    };
    fetchProps();
    return () => {
      isMounted = false;
    };
  }, []);

  // 2. Fetch analytics
  const fetchAnalytics = useCallback(async (isRefreshAction = false) => {
    if (isRefreshAction) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setErrorMessage(null);

    try {
      const params = isInitialLoadDone
        ? {
          propertyId: selectedPropertyId !== "ALL" ? selectedPropertyId : undefined,
          month: selectedMonth.trim() || undefined,
        }
        : undefined;

      const res = await getDashboardAnalyticsAPI(params);

      if (res.success && res.data) {
        setAnalyticsData(res.data);
        // Sync selected month from API response if provided on initial load
        const responseMonth =
          res.data.filter?.month || res.data.rent?.month || res.data.month;
        if (!isInitialLoadDone && responseMonth) {
          setSelectedMonth(responseMonth);
        }
      } else {
        setErrorMessage(res.message || "Unable to load dashboard analytics.");
      }
    } catch (err: unknown) {
      setErrorMessage(extractApiErrorMessage(err, "Failed to load dashboard metrics"));
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
      setIsInitialLoadDone(true);
    }
  }, [selectedPropertyId, selectedMonth, isInitialLoadDone]);

  // Initial load
  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  // Quick month navigation helpers
  const handleShiftMonth = (direction: -1 | 1) => {
    try {
      const [yearStr, monthNumStr] = selectedMonth.split("-");
      let year = parseInt(yearStr, 10);
      let month = parseInt(monthNumStr, 10) + direction;

      if (month > 12) {
        month = 1;
        year += 1;
      } else if (month < 1) {
        month = 12;
        year -= 1;
      }

      const nextMonthStr = `${year}-${String(month).padStart(2, "0")}`;
      setSelectedMonth(nextMonthStr);
    } catch {
      // Ignore parse failure
    }
  };

  const handleOpenMonthPicker = () => {
    if (monthInputRef.current) {
      if ("showPicker" in HTMLInputElement.prototype) {
        try {
          monthInputRef.current.showPicker();
          return;
        } catch {
          // Fallback to focus
        }
      }
      monthInputRef.current.focus();
    }
  };

  // Safe normalized metric resolution
  const metrics = useMemo(() => {
    const raw: Record<string, any> = analyticsData || {};
    const overview: Record<string, any> = raw.overview || raw.propertyOverview || raw.occupancy || {};
    const rent: Record<string, any> = raw.rent || raw.rentAndCollections || {};
    const deposits: Record<string, any> = raw.deposits || raw.securityDeposits || {};
    const complaints: Record<string, any> = raw.complaints || {};
    const actionItems: Record<string, any> = raw.actionItems || {};

    // 1. Overview metrics
    const totalProperties = overview.totalProperties ?? raw.totalProperties ?? properties.length;
    const totalRooms = overview.totalRooms ?? raw.totalRooms ?? 0;

    // Beds resolution supporting nested overview.beds and flat fallbacks
    const beds = overview.beds;
    const totalBeds = beds?.total ?? overview.totalBeds ?? raw.totalBeds ?? 0;
    const occupiedBeds = beds?.occupied ?? overview.occupiedBeds ?? raw.occupiedBeds ?? 0;
    const availableBeds =
      beds?.available ??
      overview.availableBeds ??
      raw.availableBeds ??
      Math.max(0, totalBeds - occupiedBeds);
    const reservedBeds = beds?.reserved ?? overview.reservedBeds ?? raw.reservedBeds ?? 0;
    const maintenanceBeds = beds?.maintenance ?? overview.maintenanceBeds ?? raw.maintenanceBeds ?? 0;
    const occupancyRate =
      beds?.occupancyRate ??
      overview.occupancyRate ??
      raw.occupancyRate ??
      (totalBeds > 0 ? (occupiedBeds / totalBeds) * 100 : 0);

    // Residents resolution supporting nested overview.residents and flat fallbacks
    const residents = overview.residents;
    const totalResidents =
      residents?.total ??
      residents?.allocated ??
      overview.totalResidents ??
      raw.totalResidents ??
      occupiedBeds;
    const allocatedResidents = residents?.allocated ?? occupiedBeds;
    const unallocatedResidents = residents?.unallocated ?? Math.max(0, totalResidents - allocatedResidents);

    // 2. Rent metrics
    const expectedRent = rent.expected ?? rent.expectedRent ?? raw.expectedRent ?? 0;
    const collectedRent = rent.collected ?? rent.collectedRent ?? raw.collectedRent ?? 0;
    const pendingRent =
      rent.pending ??
      rent.pendingRent ??
      raw.pendingRent ??
      Math.max(0, expectedRent - collectedRent);
    const collectionRate =
      rent.collectionRate ??
      raw.collectionRate ??
      (expectedRent > 0 ? (collectedRent / expectedRent) * 100 : 0);

    const invoices: Record<string, any> = rent.invoices || {};
    const totalInvoices = invoices.total ?? rent.totalInvoices ?? 0;
    const paidInvoices = invoices.paid ?? rent.paidInvoices ?? 0;
    const partiallyPaidInvoices = invoices.partiallyPaid ?? rent.partiallyPaidInvoices ?? 0;
    const pendingInvoices = invoices.pending ?? rent.pendingInvoices ?? 0;
    const overdueInvoices = invoices.overdue ?? rent.overdueInvoices ?? 0;

    const overallOverdue: Record<string, any> = rent.overallOverdue || {};
    const overdueAmount = overallOverdue.totalAmount ?? rent.overdueAmount ?? 0;
    const overdueInvoicesCount =
      overallOverdue.invoicesCount ?? rent.overdueInvoicesCount ?? overdueInvoices;
    const overdueResidentsCount = overallOverdue.residentsCount ?? rent.overdueResidentsCount ?? 0;

    // 3. Security deposits metrics
    const totalExpectedDeposits = deposits.totalExpected ?? 0;
    const totalCollectedDeposits = deposits.totalCollected ?? 0;
    const totalPendingDeposits =
      deposits.totalPending ?? Math.max(0, totalExpectedDeposits - totalCollectedDeposits);
    const totalRefundedDeposits = deposits.totalRefunded ?? 0;
    const pendingDepositsCount = deposits.pendingCount ?? 0;

    // 4. Complaints metrics
    const totalComplaints = complaints.total ?? 0;
    const openComplaints = complaints.open ?? 0;
    const inProgressComplaints = complaints.inProgress ?? 0;
    const resolvedComplaints = complaints.resolved ?? 0;
    const urgentComplaints = complaints.urgent ?? 0;

    // 5. Action Items
    const vacantBedsAction = actionItems.vacantBeds ?? availableBeds;
    const unallocatedResidentsAction = actionItems.unallocatedResidents ?? unallocatedResidents;
    const overdueRentInvoicesAction = actionItems.overdueRentInvoices ?? overdueInvoices;
    const pendingComplaintsAction =
      actionItems.pendingComplaints ?? (openComplaints + inProgressComplaints);

    const activeMonthStr =
      raw.filter?.month || raw.rent?.month || raw.month || selectedMonth;

    return {
      monthLabel: formatMonthDisplay(activeMonthStr),
      totalProperties,
      totalRooms,
      totalBeds,
      occupiedBeds,
      availableBeds,
      reservedBeds,
      maintenanceBeds,
      occupancyRate,
      totalResidents,
      allocatedResidents,
      unallocatedResidents,
      expectedRent,
      collectedRent,
      pendingRent,
      collectionRate,
      totalInvoices,
      paidInvoices,
      partiallyPaidInvoices,
      pendingInvoices,
      overdueInvoices,
      overdueAmount,
      overdueInvoicesCount,
      overdueResidentsCount,
      totalExpectedDeposits,
      totalCollectedDeposits,
      totalPendingDeposits,
      totalRefundedDeposits,
      pendingDepositsCount,
      totalComplaints,
      openComplaints,
      inProgressComplaints,
      resolvedComplaints,
      urgentComplaints,
      vacantBedsAction,
      unallocatedResidentsAction,
      overdueRentInvoicesAction,
      pendingComplaintsAction,
    };
  }, [analyticsData, selectedMonth, properties.length]);

  return (
    <div className="w-full space-y-4 sm:space-y-5 animate-in fade-in duration-200">
      {/* 1. Header & Control Bar - Compact, single row on desktop */}
      <div className="bg-white rounded-xl sm:rounded-2xl border border-[#EDE8DA] px-4 py-3 sm:px-5 sm:py-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.02)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Title & Facility Context */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] text-[#28513D] flex items-center justify-center shrink-0 shadow-2xs">
              <Building2 size={22} className="text-[#28513D]" />
            </div>
            <div className="min-w-0">
              {/* Tenant / PG Workspace Identity Badge */}
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="text-xs sm:text-[13px] font-extrabold text-[#28513D] tracking-tight flex items-center gap-1.5 truncate">
                  <span className="truncate max-w-[200px] sm:max-w-[320px]">{workspaceDisplayName}</span>
                </span>

                {selectedProperty && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#EAF4EF] text-[#28513D] border border-[#C5DCCE] shadow-2xs">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#28513D]" />
                    {selectedProperty.name}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-xl font-black text-[#17251D] tracking-tight leading-none">
                  Dashboard Overview
                </h1>
              </div>
              <p className="text-xs text-slate-500 mt-1 truncate">
                {contextSubtitle}
              </p>

            </div>
          </div>

          {/* Filter Toolbar - Single row on desktop */}
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap shrink-0">
            {/* Property Selector */}
            <div className="relative min-w-[170px] sm:min-w-[190px] w-full sm:w-auto">
              <div className="absolute inset-y-0 left-2.5 flex items-center pointer-events-none text-[#28513D]">
                <Building2 size={14} />
              </div>
              <select
                value={selectedPropertyId}
                onChange={(e) => setSelectedPropertyId(e.target.value)}
                disabled={isLoading}
                aria-label="Filter by Property"
                className="w-full h-9 pl-8 pr-7 rounded-xl bg-[#F5F1E8] hover:bg-white border border-[#EDE8DA] text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] cursor-pointer shadow-2xs transition"
              >
                <option value="ALL">All Properties ({properties.length || "All"})</option>
                {properties.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Billing Month Navigator with Calendar Picker */}
            <div className="relative flex items-center bg-[#F5F1E8] hover:bg-white border border-[#EDE8DA] rounded-xl h-9 px-1 shadow-2xs transition">
              <button
                type="button"
                onClick={() => handleShiftMonth(-1)}
                disabled={isLoading}
                className="p-1 text-slate-500 hover:text-[#28513D] hover:bg-white rounded-lg transition cursor-pointer disabled:opacity-40"
                title="Previous Month"
              >
                <ChevronLeft size={15} />
              </button>

              <button
                type="button"
                onClick={handleOpenMonthPicker}
                className="flex items-center gap-1.5 px-2 py-0.5 text-xs font-bold text-slate-800 cursor-pointer select-none hover:text-[#28513D] transition"
                title="Click to select billing month"
              >
                <Calendar size={13} className="text-[#28513D]" />
                <span className="whitespace-nowrap">{formatMonthDisplay(selectedMonth)}</span>
              </button>

              {/* Native invisible month picker for cross-browser picking */}
              <input
                ref={monthInputRef}
                type="month"
                value={selectedMonth}
                onChange={(e) => {
                  if (e.target.value) setSelectedMonth(e.target.value);
                }}
                disabled={isLoading}
                className="sr-only"
                aria-label="Filter by Billing Month"
              />

              <button
                type="button"
                onClick={() => handleShiftMonth(1)}
                disabled={isLoading}
                className="p-1 text-slate-500 hover:text-[#28513D] hover:bg-white rounded-lg transition cursor-pointer disabled:opacity-40"
                title="Next Month"
              >
                <ChevronRight size={15} />
              </button>
            </div>

            {/* Refresh Button */}
            <button
              type="button"
              onClick={() => fetchAnalytics(true)}
              disabled={isLoading || isRefreshing}
              className="h-9 px-3 rounded-xl bg-white hover:bg-[#F5F1E8] text-slate-700 border border-[#EDE8DA] text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-2xs disabled:opacity-50 shrink-0"
              title="Refresh Analytics"
            >
              <RefreshCw
                size={13}
                className={`text-[#28513D] ${isRefreshing ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>
      </div>

      {/* Error State Banner */}
      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-2xs animate-in fade-in duration-150">
          <div className="flex items-center gap-2.5">
            <AlertCircle size={17} className="text-rose-600 shrink-0" />
            <div>
              <p className="font-bold text-rose-900">Analytics Synchronization Notice</p>
              <p className="text-rose-700 mt-0.5">{errorMessage}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => fetchAnalytics(false)}
            className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shrink-0 cursor-pointer shadow-xs transition"
          >
            Retry Sync
          </button>
        </div>
      )}

      {/* Loading State: Clean, Minimal Centered Residoz Logo with Circular Indicator */}
      {isLoading ? (
        <div className="bg-white rounded-3xl border border-[#D9DED7] shadow-2xs flex items-center justify-center min-h-[460px] sm:min-h-[520px]">
          <PageLoader minHeight="min-h-[460px] sm:min-h-[520px]" />
        </div>
      ) : (
        <>
          {/* 2. Key Action Items (Operational Triage Bar - 4 in one row on desktop) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <AlertCircle size={13} className="text-[#28513D]" />
                <span>Operational Triage & Key Actions</span>
              </h2>
              <span className="text-[11px] text-slate-400 font-medium">Quick navigation</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5">
              {/* Item 1: Vacant Beds */}
              <div
                onClick={() => navigate("/bed-allocation")}
                className="group relative px-3.5 py-2.5 sm:px-4 sm:py-3 bg-white hover:bg-[#F5F1E8]/60 rounded-xl sm:rounded-2xl border border-[#EDE8DA] hover:border-[#28513D]/40 transition shadow-[0_1px_2px_rgba(0,0,0,0.02)] hover:shadow-xs cursor-pointer flex items-center justify-between select-none"
              >
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#EAF4EF] text-[#28513D] border border-[#C5DCCE]/60 flex items-center justify-center font-bold text-sm shrink-0 group-hover:scale-105 transition-transform">
                    <BedDouble size={18} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold text-slate-500 block leading-tight truncate">
                      Vacant Beds
                    </span>
                    <div className="flex items-baseline gap-1.5 mt-0.5">
                      <span className="text-lg sm:text-xl font-black text-[#17251D]">
                        {metrics.vacantBedsAction}
                      </span>
                      <span className="text-[10.5px] font-bold text-[#28513D] truncate">
                        ready to assign
                      </span>
                    </div>
                  </div>
                </div>
                <div className="w-6 h-6 rounded-lg bg-[#F5F1E8] group-hover:bg-[#28513D] group-hover:text-white text-slate-400 flex items-center justify-center transition shrink-0 ml-2">
                  <ArrowRight size={12} />
                </div>
              </div>

              {/* Item 2: Unallocated Residents */}
              <div
                onClick={() => navigate("/residents?status=PENDING")}
                className={`group relative px-3.5 py-2.5 sm:px-4 sm:py-3 bg-white hover:bg-[#F5F1E8]/60 rounded-xl sm:rounded-2xl border ${metrics.unallocatedResidentsAction > 0
                  ? "border-amber-200 hover:border-amber-400/60"
                  : "border-[#EDE8DA] hover:border-slate-300"
                  } transition shadow-[0_1px_2px_rgba(0,0,0,0.02)] hover:shadow-xs cursor-pointer flex items-center justify-between select-none`}
              >
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div
                    className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl ${metrics.unallocatedResidentsAction > 0
                      ? "bg-amber-50 text-amber-700 border border-amber-200"
                      : "bg-[#F5F1E8] text-slate-500 border border-[#EDE8DA]"
                      } flex items-center justify-center font-bold text-sm shrink-0 group-hover:scale-105 transition-transform`}
                  >
                    <Users size={18} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold text-slate-500 block leading-tight truncate">
                      Unallocated Residents
                    </span>
                    <div className="flex items-baseline gap-1.5 mt-0.5">
                      <span
                        className={`text-lg sm:text-xl font-black ${metrics.unallocatedResidentsAction > 0 ? "text-amber-800" : "text-slate-800"
                          }`}
                      >
                        {metrics.unallocatedResidentsAction}
                      </span>
                      <span className="text-[10.5px] font-bold text-slate-400 truncate">
                        {metrics.unallocatedResidentsAction > 0 ? "needs room" : "all allocated"}
                      </span>
                    </div>
                  </div>
                </div>
                <div
                  className={`w-6 h-6 rounded-lg bg-[#F5F1E8] ${metrics.unallocatedResidentsAction > 0
                    ? "group-hover:bg-amber-600"
                    : "group-hover:bg-[#28513D]"
                    } group-hover:text-white text-slate-400 flex items-center justify-center transition shrink-0 ml-2`}
                >
                  <ArrowRight size={12} />
                </div>
              </div>

              {/* Item 3: Overdue Rent Invoices */}
              <div
                onClick={() => navigate("/rents?status=OVERDUE")}
                className={`group relative px-3.5 py-2.5 sm:px-4 sm:py-3 bg-white hover:bg-[#F5F1E8]/60 rounded-xl sm:rounded-2xl border ${metrics.overdueRentInvoicesAction > 0
                  ? "border-rose-200 hover:border-rose-400/60"
                  : "border-[#EDE8DA] hover:border-emerald-300/60"
                  } transition shadow-[0_1px_2px_rgba(0,0,0,0.02)] hover:shadow-xs cursor-pointer flex items-center justify-between select-none`}
              >
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div
                    className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl ${metrics.overdueRentInvoicesAction > 0
                      ? "bg-rose-50 text-rose-700 border border-rose-200"
                      : "bg-emerald-50 text-emerald-700 border border-emerald-200/60"
                      } flex items-center justify-center font-bold text-sm shrink-0 group-hover:scale-105 transition-transform`}
                  >
                    {metrics.overdueRentInvoicesAction > 0 ? (
                      <AlertTriangle size={18} />
                    ) : (
                      <CheckCircle2 size={18} />
                    )}
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold text-slate-500 block leading-tight truncate">
                      Overdue Invoices
                    </span>
                    <div className="flex items-baseline gap-1.5 mt-0.5">
                      <span
                        className={`text-lg sm:text-xl font-black ${metrics.overdueRentInvoicesAction > 0 ? "text-rose-700" : "text-emerald-700"
                          }`}
                      >
                        {metrics.overdueRentInvoicesAction}
                      </span>
                      <span className="text-[10.5px] font-bold text-slate-400 truncate">
                        {metrics.overdueRentInvoicesAction > 0 ? "follow up" : "zero overdue"}
                      </span>
                    </div>
                  </div>
                </div>
                <div
                  className={`w-6 h-6 rounded-lg bg-[#F5F1E8] ${metrics.overdueRentInvoicesAction > 0
                    ? "group-hover:bg-rose-600"
                    : "group-hover:bg-[#28513D]"
                    } group-hover:text-white text-slate-400 flex items-center justify-center transition shrink-0 ml-2`}
                >
                  <ArrowRight size={12} />
                </div>
              </div>

              {/* Item 4: Pending Complaints */}
              <div
                onClick={() => navigate("/enquiries")}
                className={`group relative px-3.5 py-2.5 sm:px-4 sm:py-3 bg-white hover:bg-[#F5F1E8]/60 rounded-xl sm:rounded-2xl border ${metrics.pendingComplaintsAction > 0
                  ? "border-blue-200 hover:border-blue-400/60"
                  : "border-[#EDE8DA] hover:border-emerald-300/60"
                  } transition shadow-[0_1px_2px_rgba(0,0,0,0.02)] hover:shadow-xs cursor-pointer flex items-center justify-between select-none`}
              >
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div
                    className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl ${metrics.pendingComplaintsAction > 0
                      ? "bg-blue-50 text-blue-700 border border-blue-200"
                      : "bg-emerald-50 text-emerald-700 border border-emerald-200/60"
                      } flex items-center justify-center font-bold text-sm shrink-0 group-hover:scale-105 transition-transform`}
                  >
                    {metrics.pendingComplaintsAction > 0 ? (
                      <MessageSquare size={18} />
                    ) : (
                      <Sparkles size={18} />
                    )}
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold text-slate-500 block leading-tight truncate">
                      Pending Complaints
                    </span>
                    <div className="flex items-baseline gap-1.5 mt-0.5">
                      <span
                        className={`text-lg sm:text-xl font-black ${metrics.pendingComplaintsAction > 0 ? "text-blue-700" : "text-emerald-700"
                          }`}
                      >
                        {metrics.pendingComplaintsAction}
                      </span>
                      <span className="text-[10.5px] font-bold text-slate-400 truncate">
                        {metrics.pendingComplaintsAction > 0 ? "open tickets" : "all clear"}
                      </span>
                    </div>
                  </div>
                </div>
                <div
                  className={`w-6 h-6 rounded-lg bg-[#F5F1E8] ${metrics.pendingComplaintsAction > 0
                    ? "group-hover:bg-blue-600"
                    : "group-hover:bg-[#28513D]"
                    } group-hover:text-white text-slate-400 flex items-center justify-center transition shrink-0 ml-2`}
                >
                  <ArrowRight size={12} />
                </div>
              </div>
            </div>
          </div>

          {/* 3. Core Panels (Balanced 2-Column Responsive Layout) */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 lg:gap-5 items-stretch">
            {/* Section A: Property & Occupancy Overview */}
            <div className="bg-white rounded-xl sm:rounded-2xl border border-[#EDE8DA] p-4 sm:p-5 shadow-[0_1px_3px_rgba(0,0,0,0.02)] space-y-3.5 sm:space-y-4 flex flex-col justify-between">
              <div className="space-y-3 sm:space-y-3.5">
                <div className="flex items-center justify-between pb-2.5 border-b border-[#EDE8DA]">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7] flex items-center justify-center font-bold text-xs shrink-0">
                      <BedDouble size={16} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[#17251D] leading-tight">Property & Occupancy</h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">Physical capacity & real-time bed allocation</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/bed-allocation")}
                    className="text-xs font-bold text-[#28513D] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <span>Floor Plan</span>
                    <ArrowUpRight size={13} />
                  </button>
                </div>

                {/* 4 Summary Stat Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 text-center">
                  <div className="p-2.5 sm:p-3 rounded-xl bg-[#F5F1E8] border border-[#EDE8DA]">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                      Properties
                    </span>
                    <span className="text-base sm:text-lg font-black text-[#17251D] mt-0.5 block">
                      {metrics.totalProperties}
                    </span>
                  </div>
                  <div className="p-2.5 sm:p-3 rounded-xl bg-[#F5F1E8] border border-[#EDE8DA]">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                      Total Rooms
                    </span>
                    <span className="text-base sm:text-lg font-black text-[#17251D] mt-0.5 block">
                      {metrics.totalRooms}
                    </span>
                  </div>
                  <div className="p-2.5 sm:p-3 rounded-xl bg-[#F5F1E8] border border-[#EDE8DA]">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                      Total Beds
                    </span>
                    <span className="text-base sm:text-lg font-black text-[#17251D] mt-0.5 block">
                      {metrics.totalBeds}
                    </span>
                  </div>
                  <div className="p-2.5 sm:p-3 rounded-xl bg-[#F5F1E8] border border-[#EDE8DA]">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                      Residents
                    </span>
                    <span className="text-base sm:text-lg font-black text-[#28513D] mt-0.5 block">
                      {metrics.totalResidents}
                    </span>
                  </div>
                </div>

                {/* Occupancy Rate Bar & Distribution */}
                <div className="p-3 sm:p-3.5 rounded-xl bg-[#F5F1E8] border border-[#EDE8DA] space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-700 flex items-center gap-1.5">
                      <TrendingUp size={13} className="text-[#28513D]" />
                      <span>Occupancy Rate</span>
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500 font-semibold text-[11px]">
                        {metrics.occupiedBeds} of {metrics.totalBeds} beds occupied
                      </span>
                      <span className="text-xs sm:text-sm font-black text-[#28513D] px-2 py-0.5 rounded-md bg-white border border-[#C5DCCE]">
                        {formatPercent(metrics.occupancyRate)}
                      </span>
                    </div>
                  </div>

                  {/* Multi-Segmented Progress Bar */}
                  <div className="h-2.5 w-full bg-slate-200/80 rounded-full overflow-hidden flex">
                    {metrics.totalBeds > 0 ? (
                      <>
                        <div
                          style={{
                            width: `${(metrics.occupiedBeds / metrics.totalBeds) * 100}%`,
                          }}
                          className="bg-[#28513D] transition-all duration-300"
                          title={`Occupied: ${metrics.occupiedBeds}`}
                        />
                        <div
                          style={{
                            width: `${(metrics.availableBeds / metrics.totalBeds) * 100}%`,
                          }}
                          className="bg-emerald-400 transition-all duration-300"
                          title={`Available: ${metrics.availableBeds}`}
                        />
                        {metrics.reservedBeds > 0 && (
                          <div
                            style={{
                              width: `${(metrics.reservedBeds / metrics.totalBeds) * 100}%`,
                            }}
                            className="bg-amber-400 transition-all duration-300"
                            title={`Reserved: ${metrics.reservedBeds}`}
                          />
                        )}
                        {metrics.maintenanceBeds > 0 && (
                          <div
                            style={{
                              width: `${(metrics.maintenanceBeds / metrics.totalBeds) * 100}%`,
                            }}
                            className="bg-slate-400 transition-all duration-300"
                            title={`Maintenance: ${metrics.maintenanceBeds}`}
                          />
                        )}
                      </>
                    ) : (
                      <div className="w-full bg-slate-200" />
                    )}
                  </div>

                  {/* Status Breakdown Legend */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] pt-0.5">
                    <div className="flex items-center gap-1.5 font-medium text-slate-700">
                      <span className="w-2 h-2 rounded-full bg-[#28513D] shrink-0" />
                      <span>Occupied: <b>{metrics.occupiedBeds}</b></span>
                    </div>
                    <div className="flex items-center gap-1.5 font-medium text-slate-700">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                      <span>Available: <b>{metrics.availableBeds}</b></span>
                    </div>
                    <div className="flex items-center gap-1.5 font-medium text-slate-700">
                      <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                      <span>Reserved: <b>{metrics.reservedBeds}</b></span>
                    </div>
                    <div className="flex items-center gap-1.5 font-medium text-slate-700">
                      <span className="w-2 h-2 rounded-full bg-slate-400 shrink-0" />
                      <span>Maintenance: <b>{metrics.maintenanceBeds}</b></span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Section B: Rent & Collections Cashflow */}
            <div className="bg-white rounded-xl sm:rounded-2xl border border-[#EDE8DA] p-4 sm:p-5 shadow-[0_1px_3px_rgba(0,0,0,0.02)] space-y-3.5 sm:space-y-4 flex flex-col justify-between">
              <div className="space-y-3 sm:space-y-3.5">
                <div className="flex items-center justify-between pb-2.5 border-b border-[#EDE8DA]">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#EAF4EF] text-[#28513D] border border-[#C5DCCE] flex items-center justify-center font-bold text-xs shrink-0">
                      <CreditCard size={16} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[#17251D] leading-tight">Rent & Collections</h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">Billing realization & cashflow ledger</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/rents")}
                    className="text-xs font-bold text-[#28513D] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <span>Invoices</span>
                    <ArrowUpRight size={13} />
                  </button>
                </div>

                {/* Financial Summary 3 Columns */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                  <div className="p-2.5 sm:p-3 rounded-xl bg-[#F5F1E8] border border-[#EDE8DA]">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                      Expected Rent
                    </span>
                    <span className="text-base sm:text-lg font-black text-slate-900 mt-0.5 block">
                      {formatINR(metrics.expectedRent)}
                    </span>
                  </div>
                  <div className="p-2.5 sm:p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
                    <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">
                      Collected Rent
                    </span>
                    <span className="text-base sm:text-lg font-black text-emerald-800 mt-0.5 block">
                      {formatINR(metrics.collectedRent)}
                    </span>
                  </div>
                  <div className="p-2.5 sm:p-3 rounded-xl bg-amber-50/70 border border-amber-200/80">
                    <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">
                      Pending Rent
                    </span>
                    <span className="text-base sm:text-lg font-black text-amber-900 mt-0.5 block">
                      {formatINR(metrics.pendingRent)}
                    </span>
                  </div>
                </div>

                {/* Collection Realization Progress */}
                <div className="space-y-1.5 p-3 sm:p-3.5 rounded-xl bg-[#F5F1E8] border border-[#EDE8DA]">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-600">Collection Efficiency</span>
                    <span className="text-[#28513D] font-black">{formatPercent(metrics.collectionRate)}</span>
                  </div>
                  <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                    <div
                      style={{
                        width: `${Math.min(100, Math.max(0, metrics.collectionRate))}%`,
                      }}
                      className="h-full bg-[#28513D] transition-all duration-300"
                    />
                  </div>
                </div>

                {/* Invoice Breakdown Strip */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                    Invoice Status Breakdown ({metrics.totalInvoices} Invoices)
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div className="p-1.5 sm:p-2 rounded-lg bg-emerald-50/70 text-emerald-800 border border-emerald-200/60 flex items-center justify-between">
                      <span className="flex items-center gap-1 font-semibold text-[11px]">
                        <CheckCircle2 size={12} className="text-emerald-600" /> Paid
                      </span>
                      <span className="font-bold">{metrics.paidInvoices}</span>
                    </div>
                    <div className="p-1.5 sm:p-2 rounded-lg bg-blue-50/70 text-blue-800 border border-blue-200/60 flex items-center justify-between">
                      <span className="flex items-center gap-1 font-semibold text-[11px]">
                        <Clock size={12} className="text-blue-600" /> Partial
                      </span>
                      <span className="font-bold">{metrics.partiallyPaidInvoices}</span>
                    </div>
                    <div className="p-1.5 sm:p-2 rounded-lg bg-amber-50/70 text-amber-800 border border-amber-200/60 flex items-center justify-between">
                      <span className="flex items-center gap-1 font-semibold text-[11px]">
                        <AlertCircle size={12} className="text-amber-600" /> Pending
                      </span>
                      <span className="font-bold">{metrics.pendingInvoices}</span>
                    </div>
                    <div className="p-1.5 sm:p-2 rounded-lg bg-rose-50/70 text-rose-800 border border-rose-200/60 flex items-center justify-between">
                      <span className="flex items-center gap-1 font-semibold text-[11px]">
                        <AlertTriangle size={12} className="text-rose-600" /> Overdue
                      </span>
                      <span className="font-bold">{metrics.overdueInvoices}</span>
                    </div>
                  </div>

                  {/* Overdue Callout Note (only if overdue exists) */}
                  {metrics.overdueAmount > 0 ? (
                    <div className="p-2 rounded-lg bg-rose-50/70 border border-rose-200 text-rose-800 text-[11px] flex items-center justify-between mt-1.5">
                      <span className="flex items-center gap-1.5 font-medium truncate">
                        <AlertTriangle size={12} className="text-rose-600 shrink-0" />
                        <span className="truncate">
                          Total Overdue: <b>{formatINR(metrics.overdueAmount)}</b>
                          {metrics.overdueResidentsCount > 0 && ` (${metrics.overdueResidentsCount} resident)`}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate("/rents?status=OVERDUE")}
                        className="text-rose-700 font-bold underline hover:text-rose-900 cursor-pointer text-[11px] shrink-0 ml-2"
                      >
                        Inspect
                      </button>
                    </div>
                  ) : (
                    <div className="p-1.5 sm:p-2 rounded-lg bg-[#F5F1E8] border border-[#EDE8DA] text-[11px] text-slate-500 flex items-center gap-1.5">
                      <CheckCircle2 size={12} className="text-emerald-600 shrink-0" />
                      <span>Zero overdue rent accounts for this billing cycle.</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 4. Lower Dashboard Sections (Security Deposits & Service Desk - Balanced 2 Columns) */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 lg:gap-5 items-stretch">
            {/* Section C: Security Deposits (Strictly Isolated Ledger) */}
            <div className="bg-white rounded-xl sm:rounded-2xl border border-[#EDE8DA] p-4 sm:p-5 shadow-[0_1px_3px_rgba(0,0,0,0.02)] space-y-3.5 sm:space-y-4 flex flex-col justify-between">
              <div className="space-y-3 sm:space-y-3.5">
                <div className="flex items-center justify-between pb-2.5 border-b border-[#EDE8DA]">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7] flex items-center justify-center font-bold text-xs shrink-0">
                      <ShieldCheck size={16} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[#17251D] leading-tight">Security Deposits</h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">Caution deposit custody & refund ledger</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/deposits")}
                    className="text-xs font-bold text-[#28513D] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <span>Deposit Ledger</span>
                    <ArrowUpRight size={13} />
                  </button>
                </div>

                {/* 4 Financial Columns for Deposits */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 text-center">
                  <div className="p-2.5 sm:p-3 rounded-xl bg-[#F5F1E8] border border-[#EDE8DA]">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                      Expected
                    </span>
                    <span className="text-sm sm:text-base font-black text-slate-900 mt-0.5 block">
                      {formatINR(metrics.totalExpectedDeposits)}
                    </span>
                  </div>
                  <div className="p-2.5 sm:p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
                    <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">
                      In Custody
                    </span>
                    <span className="text-sm sm:text-base font-black text-emerald-800 mt-0.5 block">
                      {formatINR(metrics.totalCollectedDeposits)}
                    </span>
                  </div>
                  <div className="p-2.5 sm:p-3 rounded-xl bg-amber-50/70 border border-amber-200/80">
                    <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">
                      Pending
                    </span>
                    <span className="text-sm sm:text-base font-black text-amber-800 mt-0.5 block">
                      {formatINR(metrics.totalPendingDeposits)}
                    </span>
                  </div>
                  <div className="p-2.5 sm:p-3 rounded-xl bg-purple-50/70 border border-purple-200/80">
                    <span className="text-[10px] font-bold text-purple-800 uppercase tracking-wider block">
                      Refunded
                    </span>
                    <span className="text-sm sm:text-base font-black text-purple-800 mt-0.5 block">
                      {formatINR(metrics.totalRefundedDeposits)}
                    </span>
                  </div>
                </div>

                {/* Pending Collection Notice */}
                <div className="p-2.5 sm:p-3 rounded-xl bg-[#F5F1E8] border border-[#EDE8DA] flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <RotateCcw size={14} className="text-[#28513D] shrink-0" />
                    <span className="text-slate-700 font-medium">
                      Pending Collections: <b>{metrics.pendingDepositsCount} deposit record(s)</b>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/deposits?status=PENDING")}
                    className="text-[#28513D] font-bold text-xs hover:underline cursor-pointer flex items-center gap-1 shrink-0 ml-2"
                  >
                    <span>Reconcile</span>
                    <ArrowRight size={11} />
                  </button>
                </div>
              </div>
            </div>

            {/* Section D: Complaints & Service Desk */}
            <div className="bg-white rounded-xl sm:rounded-2xl border border-[#EDE8DA] p-4 sm:p-5 shadow-[0_1px_3px_rgba(0,0,0,0.02)] space-y-3.5 sm:space-y-4 flex flex-col justify-between">
              <div className="space-y-3 sm:space-y-3.5">
                <div className="flex items-center justify-between pb-2.5 border-b border-[#EDE8DA]">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 border border-blue-200/60 flex items-center justify-center font-bold text-xs shrink-0">
                      <MessageSquare size={16} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[#17251D] leading-tight">Resident Enquiries & Complaints</h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">Service desk tickets & maintenance requests</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate("/enquiries")}
                    className="text-xs font-bold text-[#28513D] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <span>Service Desk</span>
                    <ArrowUpRight size={13} />
                  </button>
                </div>

                {/* Status Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 text-center">
                  <div className="p-2.5 sm:p-3 rounded-xl bg-[#F5F1E8] border border-[#EDE8DA]">
                    <span className="text-[10px] font-bold uppercase text-slate-500 tracking-wider block">
                      Open
                    </span>
                    <span className="text-base sm:text-lg font-black text-slate-800 mt-0.5 block">
                      {metrics.openComplaints}
                    </span>
                  </div>
                  <div className="p-2.5 sm:p-3 rounded-xl bg-[#F5F1E8] border border-[#EDE8DA]">
                    <span className="text-[10px] font-bold uppercase text-slate-500 tracking-wider block">
                      In Progress
                    </span>
                    <span className="text-base sm:text-lg font-black text-slate-800 mt-0.5 block">
                      {metrics.inProgressComplaints}
                    </span>
                  </div>
                  <div className="p-2.5 sm:p-3 rounded-xl bg-[#F5F1E8] border border-[#EDE8DA]">
                    <span className="text-[10px] font-bold uppercase text-slate-500 tracking-wider block">
                      Resolved
                    </span>
                    <span className="text-base sm:text-lg font-black text-slate-800 mt-0.5 block">
                      {metrics.resolvedComplaints}
                    </span>
                  </div>
                  <div
                    className={`p-2.5 sm:p-3 rounded-xl border ${metrics.urgentComplaints > 0
                      ? "bg-rose-50 text-rose-800 border-rose-200"
                      : "bg-[#F5F1E8] border-[#EDE8DA]"
                      }`}
                  >
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider block ${metrics.urgentComplaints > 0 ? "text-rose-700" : "text-slate-500"
                        }`}
                    >
                      Urgent
                    </span>
                    <span
                      className={`text-base sm:text-lg font-black mt-0.5 block ${metrics.urgentComplaints > 0 ? "text-rose-700" : "text-slate-800"
                        }`}
                    >
                      {metrics.urgentComplaints}
                    </span>
                  </div>
                </div>

                {/* Service Desk Context Banner */}
                <div className="p-2.5 sm:p-3 rounded-xl bg-[#F5F1E8] border border-[#EDE8DA] text-xs text-slate-600 flex items-center justify-between">
                  <span>
                    Total Logged: <b>{metrics.totalComplaints} ticket(s)</b>
                  </span>
                  {metrics.urgentComplaints > 0 ? (
                    <span className="text-rose-700 font-bold flex items-center gap-1">
                      <AlertTriangle size={13} />
                      <span>{metrics.urgentComplaints} urgent attention item(s)</span>
                    </span>
                  ) : (
                    <span className="text-emerald-700 font-semibold flex items-center gap-1">
                      <CheckCircle2 size={13} />
                      <span>All tickets resolved & on schedule</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default DashboardPage;
