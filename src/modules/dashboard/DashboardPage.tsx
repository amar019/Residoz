import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  BedDouble,
  Users,
  ShieldCheck,
  MessageSquare,
  AlertTriangle,
  AlertCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ArrowRight,
  RotateCcw,
  Calendar,
} from "lucide-react";
import type { Property } from "../../types/property.types";
import type { DashboardAnalyticsData } from "../../types/analytics.types";
import { getDashboardAnalyticsAPI } from "./dashboardAPI";
import { getPropertiesAPI } from "../properties/propertyAPI";
import { extractApiErrorMessage } from "../../utils/apiErrorHandler";
import { PageLoader } from "../../components/common/PageLoader";
import { useTenantWorkspace } from "../../utils/useTenantWorkspace";
import { BedAllocationDonutChart } from "./components/BedAllocationDonutChart";
import { RentRealizationChart } from "./components/RentRealizationChart";
import { PropertyOccupancyComparisonChart } from "./components/PropertyOccupancyComparisonChart";
import { ServiceDeskResolutionGauge } from "./components/ServiceDeskResolutionGauge";
import { HeroArchitecturalIllustration } from "./components/HeroArchitecturalIllustration";
import { QuickActionCard } from "./components/QuickActionCard";
import cardBedImg from "../../assets/cards/card-bed.png";
import cardResidentsImg from "../../assets/cards/card-residents.png";
import cardInvoicesImg from "../../assets/cards/card-invoices.png";
import cardComplaintsImg from "../../assets/cards/card-complaints.png";

/**
 * Format numeric currency to INR standard (e.g. ₹13,000)
 */
const formatINR = (val?: number | null): string => {
  const num = typeof val === "number" && !isNaN(val) ? val : 0;
  return `₹${num.toLocaleString("en-IN")}`;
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

/**
 * Subtle skeleton placeholder component that preserves container dimensions without layout shift
 */
const MetricSkeleton: React.FC<{
  isLoading: boolean;
  children: React.ReactNode;
  width?: string;
  height?: string;
  center?: boolean;
}> = ({ isLoading, children, width = "w-10", height = "h-6", center = false }) => {
  if (isLoading) {
    return (
      <span
        className={`inline-block ${width} ${height} bg-slate-200/80 rounded-md animate-pulse align-middle shrink-0 ${center ? "mx-auto" : ""
          }`}
        aria-hidden="true"
      />
    );
  }
  return <>{children}</>;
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

  // Track active request and loaded parameters to prevent race conditions and duplicate calls
  const requestIdRef = useRef<number>(0);
  const loadedParamsRef = useRef<{ propertyId?: string; month?: string }>({});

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

  // 1. Fetch available properties for filter dropdown (non-blocking)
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

  // 2. Initial Dashboard Load: Essential data fetch on first open
  const loadInitialData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    const thisReqId = ++requestIdRef.current;

    try {
      const res = await getDashboardAnalyticsAPI();

      if (thisReqId !== requestIdRef.current) return;

      if (res.success && res.data) {
        setAnalyticsData(res.data);
        // Sync selected month from API response if provided on initial load
        const responseMonth =
          res.data.filter?.month || res.data.rent?.month || res.data.month;
        const activeMonth = responseMonth || getCurrentMonthString();
        setSelectedMonth(activeMonth);
        loadedParamsRef.current = {
          propertyId: "ALL",
          month: activeMonth,
        };
        setIsInitialLoadDone(true);
      } else {
        setErrorMessage(res.message || "Unable to load dashboard analytics.");
      }
    } catch (err: unknown) {
      if (thisReqId !== requestIdRef.current) return;
      setErrorMessage(extractApiErrorMessage(err, "Failed to load dashboard metrics"));
    } finally {
      if (thisReqId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  // Trigger initial load on mount
  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // 3. Subsequent Refresh / Filter Change: localized update preserving existing content
  const refreshAnalytics = useCallback(async (customParams?: { propertyId?: string; month?: string }) => {
    const propId = customParams?.propertyId !== undefined ? customParams.propertyId : selectedPropertyId;
    const monthVal = customParams?.month !== undefined ? customParams.month : selectedMonth;

    const queryParams = {
      propertyId: propId !== "ALL" ? propId : undefined,
      month: monthVal.trim() || undefined,
    };

    setIsRefreshing(true);
    setErrorMessage(null);
    const thisReqId = ++requestIdRef.current;

    try {
      const res = await getDashboardAnalyticsAPI(queryParams);

      if (thisReqId !== requestIdRef.current) return;

      if (res.success && res.data) {
        setAnalyticsData(res.data);
        loadedParamsRef.current = {
          propertyId: propId,
          month: monthVal,
        };
      } else {
        setErrorMessage(res.message || "Unable to refresh dashboard analytics.");
      }
    } catch (err: unknown) {
      if (thisReqId !== requestIdRef.current) return;
      setErrorMessage(extractApiErrorMessage(err, "Failed to refresh dashboard metrics"));
    } finally {
      if (thisReqId === requestIdRef.current) {
        setIsRefreshing(false);
      }
    }
  }, [selectedPropertyId, selectedMonth]);

  // Watch filter state changes AFTER initial load (avoids duplicate initial calls)
  useEffect(() => {
    if (!isInitialLoadDone) return;

    // Check if the current filter values differ from what was last loaded
    const lastLoaded = loadedParamsRef.current;
    if (
      lastLoaded.propertyId === selectedPropertyId &&
      lastLoaded.month === selectedMonth
    ) {
      return; // Already loaded, avoid duplicate call
    }

    refreshAnalytics({ propertyId: selectedPropertyId, month: selectedMonth });
  }, [selectedPropertyId, selectedMonth, isInitialLoadDone, refreshAnalytics]);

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

  // =========================================================================
  // EXPERIENCE 1: Initial Dashboard Loading Screen
  // - High-fidelity layout skeleton screen (Hero, 4 Quick-Action cards, 2 Analytics charts)
  // - Central floating frosted-glass loader card with precision branded spinner
  // - Clean typography & smooth indeterminate progress line
  // - Zero jarring blank white boxes or blurry smudges
  // =========================================================================
  if (isLoading && !isInitialLoadDone && !errorMessage) {
    return (
      <div
        className="w-full space-y-4 sm:space-y-5 relative select-none animate-in fade-in duration-150"
        aria-busy="true"
        aria-label="Loading dashboard"
      >
        {/* Floating Center Glass Loader Card */}
        <div className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none p-4">
          <div className="bg-white/95 backdrop-blur-md rounded-2xl border border-[#E5EAE5] shadow-[0_16px_40px_rgba(36,84,63,0.12)] p-6 sm:p-7 flex flex-col items-center text-center pointer-events-auto max-w-xs w-full select-none animate-in fade-in zoom-in-95 duration-200">
            <PageLoader
              size="md"
              minHeight="min-h-0"
              message="Loading Dashboard"
              subMessage="Syncing properties, occupancy & invoices..."
            />
          </div>
        </div>

        {/* 1. Hero Banner Skeleton */}
        <div className="relative overflow-hidden bg-gradient-to-r from-[#EDF7F1]/80 via-[#F4FAF6]/80 to-[#EDF7F1]/80 rounded-2xl border border-[#CDE5D7] p-5 sm:p-6 min-h-[165px] flex flex-col lg:flex-row lg:items-center justify-between gap-5 opacity-75">
          <div className="max-w-xl space-y-3">
            <div className="w-28 h-6 bg-white/80 rounded-full animate-pulse border border-[#CDE5D7]/50" />
            <div className="w-64 h-8 bg-slate-200/60 rounded-xl animate-pulse" />
            <div className="w-80 max-w-full h-4 bg-slate-200/40 rounded-lg animate-pulse" />
            <div className="w-32 h-8 bg-[#24543F]/15 rounded-full animate-pulse mt-2" />
          </div>
          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0">
            <div className="w-full sm:w-44 lg:w-48 xl:w-52 h-9 bg-white/80 rounded-full animate-pulse border border-[#CDE5D7]/50" />
            <div className="w-full sm:w-44 lg:w-48 xl:w-52 h-9 bg-white/80 rounded-full animate-pulse border border-[#CDE5D7]/50" />
            <div className="w-full sm:w-44 lg:w-48 xl:w-52 h-9 bg-white/80 rounded-full animate-pulse border border-[#CDE5D7]/50" />
          </div>
        </div>

        {/* 2. 4 Quick-Action Cards Skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 opacity-75">
          {[
            { border: "border-[#E5EFE7]", bg: "bg-white" },
            { border: "border-[#FDEBD8]", bg: "bg-white" },
            { border: "border-[#FCE2E5]", bg: "bg-white" },
            { border: "border-[#E1EFFF]", bg: "bg-white" },
          ].map((theme, i) => (
            <div
              key={i}
              className={`h-[78px] ${theme.bg} rounded-2xl border ${theme.border} p-3.5 flex items-center justify-between shadow-2xs`}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-100 animate-pulse shrink-0" />
                <div className="space-y-1.5">
                  <div className="w-20 h-3 bg-slate-100 rounded animate-pulse" />
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-5 bg-slate-100 rounded animate-pulse" />
                    <div className="w-16 h-4 bg-slate-100 rounded-full animate-pulse" />
                  </div>
                </div>
              </div>
              <div className="w-12 h-10 bg-slate-50 rounded-lg animate-pulse" />
            </div>
          ))}
        </div>

        {/* 3. Primary Core Analytics Section Skeleton */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 lg:gap-5 items-stretch opacity-70">
          <div className="h-72 bg-white rounded-2xl border border-[#E5EAE5] p-6 flex flex-col justify-between shadow-2xs">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="w-32 h-4 bg-slate-100 rounded animate-pulse" />
                <div className="w-48 h-3 bg-slate-100 rounded animate-pulse" />
              </div>
              <div className="w-20 h-6 bg-slate-100 rounded-full animate-pulse" />
            </div>
            <div className="flex items-center justify-center my-4">
              <div className="w-36 h-36 rounded-full border-8 border-slate-100 border-t-[#24543F]/20 animate-spin flex items-center justify-center">
                <div className="w-16 h-6 bg-slate-100 rounded animate-pulse" />
              </div>
            </div>
            <div className="w-full h-8 bg-slate-50 rounded-xl animate-pulse" />
          </div>

          <div className="h-72 bg-white rounded-2xl border border-[#E5EAE5] p-6 flex flex-col justify-between shadow-2xs">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="w-32 h-4 bg-slate-100 rounded animate-pulse" />
                <div className="w-48 h-3 bg-slate-100 rounded animate-pulse" />
              </div>
              <div className="w-20 h-6 bg-slate-100 rounded-full animate-pulse" />
            </div>
            <div className="grid grid-cols-3 gap-3 my-3">
              <div className="h-16 bg-slate-50 rounded-xl animate-pulse" />
              <div className="h-16 bg-slate-50 rounded-xl animate-pulse" />
              <div className="h-16 bg-slate-50 rounded-xl animate-pulse" />
            </div>
            <div className="space-y-2">
              <div className="w-full h-3 bg-slate-100 rounded-full animate-pulse" />
              <div className="w-full h-3 bg-slate-100 rounded-full animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Initial Load Error State: Gracefully handles failures without infinite spinner
  if (!isInitialLoadDone && errorMessage && !analyticsData) {
    return (
      <div className="w-full min-h-[calc(100vh-140px)] sm:min-h-[calc(100vh-130px)] flex items-center justify-center bg-white rounded-2xl sm:rounded-3xl border border-[#EDE8DA] p-6 sm:p-8 shadow-[0_1px_3px_rgba(0,0,0,0.02)] animate-in fade-in duration-150">
        <div className="max-w-md w-full text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 mx-auto flex items-center justify-center shadow-2xs">
            <AlertCircle size={24} />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Unable to Load Dashboard</h2>
            <p className="text-xs text-slate-500 mt-1">{errorMessage}</p>
          </div>
          <button
            type="button"
            onClick={() => loadInitialData()}
            className="px-4 py-2 bg-[#28513D] hover:bg-[#1f3f30] text-white text-xs font-bold rounded-xl transition shadow-xs cursor-pointer inline-flex items-center gap-1.5"
          >
            <RefreshCw size={13} />
            <span>Retry Loading Dashboard</span>
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // EXPERIENCE 2: Dashboard Content with Rich SVG Visualizations
  // - Keeps header, filters, and existing content visible
  // - 4 Main Visualizations in a balanced 2x2 responsive grid:
  //   1. Bed Allocation Donut Chart
  //   2. Rent Realization & Segmented Invoice Status Bar
  //   3. Property Occupancy Ranking / Allocation Breakdown
  //   4. Service Desk Resolution Progress Gauge
  // - Preserved Security Deposits Ledger & Compact Operational Triage
  // =========================================================================
  return (
    <div className="w-full space-y-4 sm:space-y-5 animate-in fade-in duration-200">
      {/* 1. Header & Control Bar - Premium Modern Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#EDF7F1] via-[#F4FAF6] to-[#EDF7F1] rounded-2xl border border-[#CDE5D7] p-5 sm:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.02)] min-h-[165px]">
        {/* Subtle localized top progress line indicator during background refresh */}
        {isRefreshing && (
          <div className="absolute top-0 inset-x-0 h-0.5 bg-[#CDE5D7] overflow-hidden z-20">
            <div className="h-full bg-[#24543F] w-full animate-pulse" />
          </div>
        )}

        {/* Premium Architectural PG Building Background Illustration (pg-modern-building.png with Soft Mint Fade) */}
        <HeroArchitecturalIllustration />

        {/* Hero Content & Responsive Control Toolbar */}
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          {/* Left Title & Context */}
          <div className="max-w-xl">
            {/* PG Name Pill Tag */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 text-[#24543F] font-bold text-xs border border-[#CDE5D7] shadow-2xs mb-2.5 select-none">
              <Building2 size={13} className="text-[#24543F]" />
              <span className="truncate max-w-[200px] sm:max-w-[300px]">{workspaceDisplayName}</span>
              {selectedProperty && (
                <span className="inline-flex items-center gap-1 ml-1 pl-1.5 border-l border-[#CDE5D7] text-[11px] font-semibold text-[#24543F]/80">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#24543F]" />
                  {selectedProperty.name}
                </span>
              )}
            </div>

            {/* Dashboard Overview Title */}
            <h1 className="text-2xl sm:text-3xl font-black text-[#111827] tracking-tight leading-tight">
              Dashboard Overview
            </h1>

            {/* Subtitle */}
            <p className="text-xs sm:text-[13px] text-slate-600 mt-1.5 font-medium leading-relaxed">
              {contextSubtitle}
            </p>

            {/* View Details Action Button */}
            <div className="mt-3.5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const target = document.getElementById("analytics-grid");
                  target?.scrollIntoView({ behavior: "smooth" });
                }}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#24543F] hover:bg-[#1a3d2e] text-white text-xs font-bold transition-all shadow-xs hover:shadow-sm cursor-pointer select-none"
              >
                <span>View Details</span>
                <ArrowRight size={13} />
              </button>
            </div>
          </div>

          {/* Right Control Toolbar - Property filter, Month selector, Refresh */}
          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0 relative z-20">
            {/* Property Filter Dropdown */}
            <div className="relative w-full sm:w-auto lg:w-48 xl:w-52">
              <div className="absolute inset-y-0 left-3.5 flex items-center pointer-events-none text-[#24543F]">
                <Building2 size={14} />
              </div>
              <select
                value={selectedPropertyId}
                onChange={(e) => setSelectedPropertyId(e.target.value)}
                disabled={isRefreshing}
                aria-label="Filter by Property"
                className="w-full h-9 pl-9 pr-7 rounded-full bg-white hover:bg-white border border-[#CDE5D7] text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#24543F]/20 cursor-pointer shadow-2xs transition disabled:opacity-70"
              >
                <option value="ALL">All Properties ({properties.length || "All"})</option>
                {properties.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Billing Month Navigator */}
            <div className="flex items-center justify-between bg-white border border-[#CDE5D7] rounded-full h-9 px-2 shadow-2xs transition hover:border-[#24543F]/40 w-full sm:w-auto lg:w-48 xl:w-52">
              <button
                type="button"
                onClick={() => handleShiftMonth(-1)}
                disabled={isRefreshing}
                className="p-1 text-slate-500 hover:text-[#24543F] hover:bg-[#E8F5ED]/50 rounded-full transition cursor-pointer disabled:opacity-40"
                title="Previous Month"
              >
                <ChevronLeft size={15} />
              </button>

              <button
                type="button"
                onClick={handleOpenMonthPicker}
                disabled={isRefreshing}
                className="flex items-center gap-1 px-1 text-xs font-bold text-slate-800 hover:text-[#24543F] transition cursor-pointer select-none disabled:opacity-70"
                title="Click to select billing month"
              >
                <Calendar size={13} className="text-[#24543F]" />
                <span className="whitespace-nowrap">{formatMonthDisplay(selectedMonth)}</span>
                <ChevronDown size={12} className="text-slate-400" />
              </button>

              {/* Native invisible month picker */}
              <input
                ref={monthInputRef}
                type="month"
                value={selectedMonth}
                onChange={(e) => {
                  if (e.target.value) setSelectedMonth(e.target.value);
                }}
                disabled={isRefreshing}
                className="sr-only"
                aria-label="Filter by Billing Month"
              />

              <button
                type="button"
                onClick={() => handleShiftMonth(1)}
                disabled={isRefreshing}
                className="p-1 text-slate-500 hover:text-[#24543F] hover:bg-[#E8F5ED]/50 rounded-full transition cursor-pointer disabled:opacity-40"
                title="Next Month"
              >
                <ChevronRight size={15} />
              </button>
            </div>

            {/* Refresh Button */}
            <button
              type="button"
              onClick={() => refreshAnalytics()}
              disabled={isRefreshing}
              className="h-9 px-4 rounded-full bg-white hover:bg-[#E8F5ED]/50 text-[#24543F] border border-[#CDE5D7] text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer shadow-2xs disabled:opacity-60 w-full sm:w-auto lg:w-48 xl:w-52 shrink-0"
              title="Refresh Analytics"
            >
              <RefreshCw
                size={13}
                className={`text-[#24543F] ${isRefreshing ? "animate-spin" : ""}`}
              />
              <span>Refresh</span>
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
            onClick={() => refreshAnalytics()}
            className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shrink-0 cursor-pointer shadow-xs transition"
          >
            Retry Sync
          </button>
        </div>
      )}

      {/* 2. Operational Quick-Action Cards (4 in one row on desktop) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {/* Card 1: Vacant Beds (Green Theme) */}
        <QuickActionCard
          title="Vacant Beds"
          value={metrics.vacantBedsAction}
          statusText="Ready to assign"
          icon={BedDouble}
          theme="green"
          assetSrc={cardBedImg}
          assetAlt="Vacant Beds"
          isLoading={isRefreshing}
          onClick={() => navigate("/bed-allocation")}
        />

        {/* Card 2: Unallocated Residents (Amber Theme) */}
        <QuickActionCard
          title="Unallocated Residents"
          value={metrics.unallocatedResidentsAction}
          statusText={metrics.unallocatedResidentsAction > 0 ? "Needs room" : "All allocated"}
          icon={Users}
          theme="amber"
          assetSrc={cardResidentsImg}
          assetAlt="Unallocated Residents"
          isLoading={isRefreshing}
          onClick={() => navigate("/residents?status=PENDING")}
        />

        {/* Card 3: Overdue Invoices (Red Theme) */}
        <QuickActionCard
          title="Overdue Invoices"
          value={metrics.overdueRentInvoicesAction}
          statusText={metrics.overdueRentInvoicesAction > 0 ? "Follow up" : "Zero overdue"}
          icon={AlertTriangle}
          theme="rose"
          assetSrc={cardInvoicesImg}
          assetAlt="Overdue Invoices"
          isLoading={isRefreshing}
          onClick={() => navigate("/rents?status=OVERDUE")}
        />

        {/* Card 4: Pending Complaints (Blue Theme) */}
        <QuickActionCard
          title="Pending Complaints"
          value={metrics.pendingComplaintsAction}
          statusText={metrics.pendingComplaintsAction > 0 ? "Open tickets" : "All clear"}
          icon={MessageSquare}
          theme="blue"
          assetSrc={cardComplaintsImg}
          assetAlt="Pending Complaints"
          isLoading={isRefreshing}
          onClick={() => navigate("/enquiries")}
        />
      </div>

      {/* 3. Primary Core Analytics Section (Balanced 2-Column Responsive Grid) */}
      <div id="analytics-grid" className="grid grid-cols-1 xl:grid-cols-2 gap-4 lg:gap-5 items-stretch">
        {/* Visualization 1: Bed Allocation Donut Chart */}
        <BedAllocationDonutChart
          totalBeds={metrics.totalBeds}
          occupiedBeds={metrics.occupiedBeds}
          availableBeds={metrics.availableBeds}
          reservedBeds={metrics.reservedBeds}
          maintenanceBeds={metrics.maintenanceBeds}
          occupancyRate={metrics.occupancyRate}
          isLoading={isRefreshing}
          onNavigate={() => navigate("/bed-allocation")}
        />

        {/* Visualization 2: Rent Realization & Segmented Invoice Status Bar */}
        <RentRealizationChart
          expectedRent={metrics.expectedRent}
          collectedRent={metrics.collectedRent}
          pendingRent={metrics.pendingRent}
          collectionRate={metrics.collectionRate}
          totalInvoices={metrics.totalInvoices}
          paidInvoices={metrics.paidInvoices}
          partiallyPaidInvoices={metrics.partiallyPaidInvoices}
          pendingInvoices={metrics.pendingInvoices}
          overdueInvoices={metrics.overdueInvoices}
          overdueAmount={metrics.overdueAmount}
          monthLabel={metrics.monthLabel}
          isLoading={isRefreshing}
          onNavigateInvoices={(status) => navigate(status ? `/rents?status=${status}` : "/rents")}
        />
      </div>

      {/* 4. Secondary Operational Grid (Property Occupancy & Service Desk Resolution) */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 lg:gap-5 items-stretch">
        {/* Visualization 3: Property Occupancy Ranking / Allocation Breakdown */}
        <PropertyOccupancyComparisonChart
          properties={properties}
          selectedPropertyId={selectedPropertyId}
          currentPropertyOverview={{
            totalBeds: metrics.totalBeds,
            occupiedBeds: metrics.occupiedBeds,
            availableBeds: metrics.availableBeds,
            reservedBeds: metrics.reservedBeds,
            maintenanceBeds: metrics.maintenanceBeds,
            occupancyRate: metrics.occupancyRate,
          }}
          isLoading={isRefreshing}
          onSelectProperty={(id) => setSelectedPropertyId(id)}
          onNavigateProperties={() => navigate("/properties")}
        />

        {/* Visualization 4: Service Desk Resolution Progress Gauge */}
        <ServiceDeskResolutionGauge
          totalComplaints={metrics.totalComplaints}
          openComplaints={metrics.openComplaints}
          inProgressComplaints={metrics.inProgressComplaints}
          resolvedComplaints={metrics.resolvedComplaints}
          urgentComplaints={metrics.urgentComplaints}
          isLoading={isRefreshing}
          onNavigateEnquiries={(status) => navigate(status ? `/enquiries?status=${status}` : "/enquiries")}
        />
      </div>

      {/* 5. Security Deposits Custody Ledger (Strictly Isolated Custody Ledger) */}
      <div className="bg-white rounded-2xl border border-[#E5EAE5] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.02)] space-y-4">
        <div className="flex items-center justify-between pb-3.5 border-b border-[#E5EAE5]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#E8F5ED] text-[#24543F] border border-[#CDE5D7] flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
              <ShieldCheck size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-[#111827] leading-tight">Security Deposits Ledger</h3>
                {isRefreshing && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#24543F] animate-ping" title="Updating..." />
                )}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">Caution deposit custody, liability & refund reconciliation</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate("/deposits")}
            className="text-xs font-bold text-[#24543F] hover:text-[#1a3d2e] bg-[#E8F5ED]/60 hover:bg-[#E8F5ED] px-3 py-1.5 rounded-xl border border-[#CDE5D7]/80 flex items-center gap-1.5 cursor-pointer select-none transition-all shadow-2xs"
          >
            <span>Deposit Ledger</span>
            <ArrowRight size={12} className="text-[#24543F]" />
          </button>
        </div>

        {/* 4 Financial Columns for Deposits */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="p-3 rounded-xl bg-[#F4FAF6] border border-[#D8ECE0]">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
              Expected
            </span>
            <span className="text-base sm:text-lg font-black text-[#111827] mt-1 block">
              <MetricSkeleton isLoading={isRefreshing} width="w-14 sm:w-16" height="h-5 sm:h-6" center>
                {formatINR(metrics.totalExpectedDeposits)}
              </MetricSkeleton>
            </span>
          </div>
          <div className="p-3 rounded-xl bg-[#E8F5ED] border border-[#C2E2CE]">
            <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">
              In Custody
            </span>
            <span className="text-base sm:text-lg font-black text-emerald-800 mt-1 block">
              <MetricSkeleton isLoading={isRefreshing} width="w-14 sm:w-16" height="h-5 sm:h-6" center>
                {formatINR(metrics.totalCollectedDeposits)}
              </MetricSkeleton>
            </span>
          </div>
          <div className="p-3 rounded-xl bg-[#FEF8EC] border border-[#FCE6BD]">
            <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">
              Pending
            </span>
            <span className="text-base sm:text-lg font-black text-amber-900 mt-1 block">
              <MetricSkeleton isLoading={isRefreshing} width="w-14 sm:w-16" height="h-5 sm:h-6" center>
                {formatINR(metrics.totalPendingDeposits)}
              </MetricSkeleton>
            </span>
          </div>
          <div className="p-3 rounded-xl bg-purple-50/80 border border-purple-200/80">
            <span className="text-[10px] font-bold text-purple-800 uppercase tracking-wider block">
              Refunded
            </span>
            <span className="text-base sm:text-lg font-black text-purple-900 mt-1 block">
              <MetricSkeleton isLoading={isRefreshing} width="w-14 sm:w-16" height="h-5 sm:h-6" center>
                {formatINR(metrics.totalRefundedDeposits)}
              </MetricSkeleton>
            </span>
          </div>
        </div>

        {/* Pending Collection Notice */}
        <div className="p-3 rounded-xl bg-[#F8F9F8] border border-[#E8ECE8] flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <RotateCcw size={14} className="text-[#24543F] shrink-0" />
            <span className="text-slate-700 font-medium">
              Pending Collections:{" "}
              <b className="text-[#111827]">
                {isRefreshing ? (
                  <span className="inline-block h-3.5 w-24 bg-slate-200 rounded animate-pulse align-middle" />
                ) : (
                  `${metrics.pendingDepositsCount} deposit record(s)`
                )}
              </b>
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigate("/deposits?status=PENDING")}
            className="text-[#24543F] hover:text-[#1a3d2e] font-bold text-xs hover:underline cursor-pointer flex items-center gap-1 shrink-0 ml-2"
          >
            <span>Reconcile</span>
            <ArrowRight size={11} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
