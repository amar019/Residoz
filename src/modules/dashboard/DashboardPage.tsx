import React, { useEffect, useMemo, useCallback, useRef, useState } from "react";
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
import { useAppDispatch, useAppSelector } from "../../Redux/store";
import {
  fetchDashboardAnalyticsThunk,
  fetchDashboardPropertiesThunk,
  setSelectedMonth,
  setSelectedPropertyId,
} from "./dashboardSlice";
import { PageLoader } from "../../components/common/PageLoader";
import { useTenantWorkspace } from "../../utils/useTenantWorkspace";
import { useActiveProperty } from "../../utils/useActiveProperty";
import { BedAllocationDonutChart } from "./components/BedAllocationDonutChart";
import { RentRealizationChart } from "./components/RentRealizationChart";
import { PropertyOccupancyComparisonChart } from "./components/PropertyOccupancyComparisonChart";
import { ServiceDeskResolutionGauge } from "./components/ServiceDeskResolutionGauge";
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
        className={`inline-block ${width} ${height} bg-[#F0F2EF] rounded-md animate-pulse align-middle shrink-0 ${center ? "mx-auto" : ""
          }`}
        aria-hidden="true"
      />
    );
  }
  return <>{children}</>;
};

const CACHE_TTL_MS = 60_000;

export const DashboardPage: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const monthInputRef = useRef<HTMLInputElement>(null);
  const { tenantName } = useTenantWorkspace();

  const {
    analyticsData,
    properties,
    propertiesLoaded,
    isPropertiesLoading,
    propertiesLastFetchedAt,
    selectedMonth,
    selectedPropertyId,
    isInitialLoadDone,
    isLoading,
    isRefreshing,
    errorMessage,
    loadedParams,
    lastFetchedAt,
  } = useAppSelector((state) => state.dashboard);

  const { activePropertyId: globalActivePropertyId, setActivePropertyId: setGlobalActivePropertyId } =
    useActiveProperty();

  // Delay branded center loader slightly so ultra-fast responses never flash a modal
  const isInitialLoading = isLoading && !isInitialLoadDone && !errorMessage;
  const [loaderDelayElapsed, setLoaderDelayElapsed] = useState(false);

  useEffect(() => {
    if (!isInitialLoading) return;
    const timer = window.setTimeout(() => {
      setLoaderDelayElapsed(true);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [isInitialLoading]);

  const showBrandedOverlay = isInitialLoading && loaderDelayElapsed;

  // Sync global top-navbar PG selection into dashboard analytics slice
  useEffect(() => {
    const target = globalActivePropertyId || "ALL";
    if (selectedPropertyId !== target) {
      dispatch(setSelectedPropertyId(target));
    }
  }, [globalActivePropertyId, selectedPropertyId, dispatch]);

  // Active Selected Property (or null for "ALL")
  const selectedProperty = useMemo(() => {
    if (selectedPropertyId === "ALL") return null;
    return properties.find((p: Property) => p._id === selectedPropertyId) || null;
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

  // 1. Fetch available properties for filter dropdown (cached in Redux)
  useEffect(() => {
    const isFresh =
      propertiesLoaded &&
      propertiesLastFetchedAt !== null &&
      Date.now() - propertiesLastFetchedAt < CACHE_TTL_MS;
    if (!isFresh && !isPropertiesLoading) {
      dispatch(fetchDashboardPropertiesThunk());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  // 2. Initial / Cached Dashboard Load
  const loadInitialData = useCallback(() => {
    dispatch(fetchDashboardAnalyticsThunk({ isInitial: true }));
  }, [dispatch]);

  const refreshAnalytics = useCallback(
    (customParams?: { propertyId?: string; month?: string }) => {
      const propId = customParams?.propertyId !== undefined ? customParams.propertyId : selectedPropertyId;
      const monthVal = customParams?.month !== undefined ? customParams.month : selectedMonth;
      dispatch(
        fetchDashboardAnalyticsThunk({
          propertyId: propId,
          month: monthVal,
        }),
      );
    },
    [dispatch, selectedPropertyId, selectedMonth],
  );

  // Trigger initial load or silent background refresh only when cache is missing/stale
  useEffect(() => {
    if (!isInitialLoadDone || !analyticsData) {
      if (!isLoading) {
        loadInitialData();
      }
      return;
    }

    const paramsMatch =
      loadedParams?.propertyId === selectedPropertyId &&
      loadedParams?.month === selectedMonth;
    const isFresh =
      paramsMatch &&
      lastFetchedAt !== null &&
      Date.now() - lastFetchedAt < CACHE_TTL_MS;

    if (!isFresh && !isRefreshing) {
      refreshAnalytics({ propertyId: selectedPropertyId, month: selectedMonth });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  // Watch filter state changes AFTER initial load (avoids duplicate initial calls)
  useEffect(() => {
    if (!isInitialLoadDone) return;

    if (
      loadedParams?.propertyId === selectedPropertyId &&
      loadedParams?.month === selectedMonth
    ) {
      return;
    }

    refreshAnalytics({ propertyId: selectedPropertyId, month: selectedMonth });
  }, [
    selectedPropertyId,
    selectedMonth,
    isInitialLoadDone,
    loadedParams?.propertyId,
    loadedParams?.month,
    refreshAnalytics,
  ]);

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
      dispatch(setSelectedMonth(nextMonthStr));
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
  // - Full layout skeleton behind the overlay (zero duplicate spinners)
  // - Single centered branded Residoz loader card (delayed 120ms to avoid flash)
  // - Consistent Residoz palette: #164E35, #F5F1E8, #F0F2EF, #DCE5DF
  // =========================================================================
  if (isInitialLoading) {
    return (
      <div
        className="max-w-7xl mx-auto w-full space-y-4 relative select-none"
        aria-busy="true"
        aria-label="Loading dashboard"
      >
        {/* Single Centered Branded Loader Card */}
        {showBrandedOverlay && (
          <div className="fixed inset-0 z-40 flex items-center justify-center p-4 pointer-events-none">
            <div className="bg-white rounded-2xl border border-[#DCE5DF] shadow-[0_16px_44px_rgba(22,78,53,0.14)] px-7 py-7 flex flex-col items-center justify-center text-center pointer-events-auto w-full max-w-[320px] h-fit select-none animate-in fade-in zoom-in-95 duration-200">
              <PageLoader
                size="md"
                minHeight="min-h-0"
                className="!p-0"
                message="Loading Dashboard"
                subMessage="Syncing properties, occupancy & invoices..."
              />
            </div>
          </div>
        )}

        {/* 1. Hero Banner Skeleton */}
        <div className="relative overflow-hidden bg-[#164E35]/90 rounded-2xl border border-[#164E35]/40 p-5 sm:p-6 min-h-[165px] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="max-w-xl space-y-3">
            <div className="w-32 h-6 bg-[#F5F1E8]/20 rounded-full animate-pulse" />
            <div className="w-64 max-w-full h-8 bg-[#F5F1E8]/25 rounded-xl animate-pulse" />
            <div className="w-80 max-w-full h-4 bg-[#F5F1E8]/15 rounded-lg animate-pulse" />
            <div className="w-32 h-8 bg-[#F5F1E8]/25 rounded-full animate-pulse mt-2" />
          </div>
          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0">
            <div className="w-full sm:w-44 lg:w-48 xl:w-52 h-9 bg-[#F5F1E8]/20 rounded-full animate-pulse" />
          </div>
        </div>

        {/* 2. 4 Quick-Action KPI Cards Skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-[78px] bg-white rounded-2xl border border-[#DCE5DF] p-3.5 flex items-center justify-between shadow-[0_1px_2px_rgba(23,37,29,0.03)]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-[#F0F2EF] animate-pulse shrink-0" />
                <div className="space-y-1.5">
                  <div className="w-20 h-3 bg-[#F0F2EF] rounded animate-pulse" />
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-5 bg-[#F0F2EF] rounded animate-pulse" />
                    <div className="w-16 h-4 bg-[#F5F1E8] rounded-full animate-pulse" />
                  </div>
                </div>
              </div>
              <div className="w-11 h-9 bg-[#F0F2EF] rounded-lg animate-pulse shrink-0" />
            </div>
          ))}
        </div>

        {/* 3. Primary Analytics Section Skeleton (calm donut & bar silhouettes — NO spinner) */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 lg:gap-5 items-stretch">
          <div className="h-72 bg-white rounded-2xl border border-[#DCE5DF] p-5 flex flex-col justify-between shadow-[0_1px_2px_rgba(23,37,29,0.03)]">
            <div className="flex items-center justify-between">
              <div className="space-y-1.5">
                <div className="w-36 h-4 bg-[#F0F2EF] rounded animate-pulse" />
                <div className="w-48 h-3 bg-[#F0F2EF] rounded animate-pulse" />
              </div>
              <div className="w-20 h-5 bg-[#F5F1E8] rounded-full animate-pulse" />
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-6 my-2">
              <div className="w-32 h-32 rounded-full border-[14px] border-[#F0F2EF] bg-white animate-pulse shrink-0" />
              <div className="space-y-2.5 w-full max-w-[180px]">
                <div className="h-3.5 w-full bg-[#F0F2EF] rounded animate-pulse" />
                <div className="h-3.5 w-5/6 bg-[#F0F2EF] rounded animate-pulse" />
                <div className="h-3.5 w-4/6 bg-[#F0F2EF] rounded animate-pulse" />
              </div>
            </div>
            <div className="w-full h-7 bg-[#F5F1E8]/80 rounded-xl animate-pulse" />
          </div>

          <div className="h-72 bg-white rounded-2xl border border-[#DCE5DF] p-5 flex flex-col justify-between shadow-[0_1px_2px_rgba(23,37,29,0.03)]">
            <div className="flex items-center justify-between">
              <div className="space-y-1.5">
                <div className="w-36 h-4 bg-[#F0F2EF] rounded animate-pulse" />
                <div className="w-48 h-3 bg-[#F0F2EF] rounded animate-pulse" />
              </div>
              <div className="w-20 h-5 bg-[#F5F1E8] rounded-full animate-pulse" />
            </div>
            <div className="grid grid-cols-3 gap-3 my-2">
              <div className="h-16 bg-[#F5F1E8]/80 rounded-xl animate-pulse" />
              <div className="h-16 bg-[#F0F2EF] rounded-xl animate-pulse" />
              <div className="h-16 bg-[#F0F2EF] rounded-xl animate-pulse" />
            </div>
            <div className="space-y-2.5">
              <div className="w-full h-3.5 bg-[#F0F2EF] rounded-full animate-pulse" />
              <div className="w-5/6 h-3.5 bg-[#F0F2EF] rounded-full animate-pulse" />
              <div className="w-full h-8 bg-[#F5F1E8]/70 rounded-xl animate-pulse" />
            </div>
          </div>
        </div>

        {/* 4. Secondary Charts Skeleton */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 lg:gap-5 items-stretch">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="h-64 bg-white rounded-2xl border border-[#DCE5DF] p-5 flex flex-col justify-between shadow-[0_1px_2px_rgba(23,37,29,0.03)]"
            >
              <div className="flex items-center justify-between">
                <div className="space-y-1.5">
                  <div className="w-40 h-4 bg-[#F0F2EF] rounded animate-pulse" />
                  <div className="w-52 h-3 bg-[#F0F2EF] rounded animate-pulse" />
                </div>
                <div className="w-16 h-5 bg-[#F5F1E8] rounded-full animate-pulse" />
              </div>
              <div className="flex-1 my-4 bg-[#F0F2EF]/80 rounded-xl animate-pulse" />
              <div className="grid grid-cols-4 gap-2">
                <div className="h-8 bg-[#F5F1E8]/70 rounded-lg animate-pulse" />
                <div className="h-8 bg-[#F0F2EF] rounded-lg animate-pulse" />
                <div className="h-8 bg-[#F0F2EF] rounded-lg animate-pulse" />
                <div className="h-8 bg-[#F0F2EF] rounded-lg animate-pulse" />
              </div>
            </div>
          ))}
        </div>

        {/* 5. Security Deposits Ledger Skeleton */}
        <div className="bg-white rounded-2xl border border-[#DCE5DF] p-5 space-y-4 shadow-[0_1px_2px_rgba(23,37,29,0.03)]">
          <div className="flex items-center justify-between pb-3.5 border-b border-[#DCE5DF]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#F0F2EF] animate-pulse shrink-0" />
              <div className="space-y-1.5">
                <div className="w-40 h-4 bg-[#F0F2EF] rounded animate-pulse" />
                <div className="w-56 h-3 bg-[#F0F2EF] rounded animate-pulse" />
              </div>
            </div>
            <div className="w-28 h-8 bg-[#F5F1E8] rounded-xl animate-pulse" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-16 bg-[#F0F2EF]/80 rounded-xl border border-[#DCE5DF]/60 animate-pulse"
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Initial Load Error State: Gracefully handles failures without infinite spinner
  if (!isInitialLoadDone && errorMessage && !analyticsData) {
    return (
      <div className="max-w-7xl mx-auto w-full min-h-[calc(100vh-140px)] sm:min-h-[calc(100vh-130px)] flex items-center justify-center bg-white rounded-2xl border border-[#DCE5DF] p-6 sm:p-8 shadow-[0_1px_2px_rgba(23,37,29,0.03)]">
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
    <div className="max-w-7xl mx-auto w-full space-y-4 animate-in fade-in duration-200">
      {/* 1. Header & Control Bar - Premium Dark Green Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#19382A] via-[#24543F] to-[#164E35] rounded-2xl border border-[#19382A] p-5 sm:p-6 shadow-[0_6px_24px_rgba(25,56,42,0.16)] min-h-[140px]">
        {/* Subtle localized top progress line indicator during background refresh */}
        {isRefreshing && (
          <div className="absolute top-0 inset-x-0 h-0.5 bg-white/15 overflow-hidden z-20">
            <div className="h-full bg-[#A8E8BE] w-full animate-pulse" />
          </div>
        )}

        {/* Subtle ambient radial highlights */}
        <div className="absolute -top-16 -left-16 w-64 h-64 rounded-full bg-emerald-400/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 right-12 w-72 h-72 rounded-full bg-[#A8E8BE]/10 blur-3xl pointer-events-none" />

        {/* Hero Content & Responsive Control Toolbar */}
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          {/* Left Title & Context */}
          <div className="max-w-xl">
            {/* PG Name Pill Tag */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 backdrop-blur-xs text-[#E8F5ED] font-bold text-xs border border-white/20 shadow-2xs mb-2.5 select-none">
              <Building2 size={13} className="text-[#A8E8BE]" />
              <span className="truncate max-w-[200px] sm:max-w-[300px]">{workspaceDisplayName}</span>
              {selectedProperty && (
                <span className="inline-flex items-center gap-1 ml-1 pl-1.5 border-l border-white/25 text-[11px] font-semibold text-[#D5F5DF]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#A8E8BE]" />
                  {selectedProperty.name}
                </span>
              )}
            </div>

            {/* Dashboard Overview Title */}
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight">
              Dashboard Overview
            </h1>

            {/* Subtitle */}
            <p className="text-xs sm:text-[13px] text-emerald-100/85 mt-1.5 font-medium leading-relaxed">
              {contextSubtitle}
            </p>
          </div>

          {/* Right Control Toolbar - Month selector, Refresh (PG selected globally in top navbar) */}
          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0 relative z-20">
            {/* Billing Month Navigator */}
            <div className="flex items-center justify-between bg-white/95 hover:bg-white border border-white/30 rounded-full h-9 px-2 shadow-sm transition w-full sm:w-auto lg:w-48 xl:w-52">
              <button
                type="button"
                onClick={() => handleShiftMonth(-1)}
                disabled={isRefreshing}
                className="p-1 text-slate-500 hover:text-[#24543F] hover:bg-[#E8F5ED]/60 rounded-full transition cursor-pointer disabled:opacity-40"
                title="Previous Month"
              >
                <ChevronLeft size={15} />
              </button>

              <button
                type="button"
                onClick={handleOpenMonthPicker}
                disabled={isRefreshing}
                className="flex items-center gap-1 px-1 text-xs font-bold text-[#17251D] hover:text-[#24543F] transition cursor-pointer select-none disabled:opacity-70"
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
                  if (e.target.value) dispatch(setSelectedMonth(e.target.value));
                }}
                disabled={isRefreshing}
                className="sr-only"
                aria-label="Filter by Billing Month"
              />

              <button
                type="button"
                onClick={() => handleShiftMonth(1)}
                disabled={isRefreshing}
                className="p-1 text-slate-500 hover:text-[#24543F] hover:bg-[#E8F5ED]/60 rounded-full transition cursor-pointer disabled:opacity-40"
                title="Next Month"
              >
                <ChevronRight size={15} />
              </button>
            </div>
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
          onClick={() => navigate("/rooms-beds?bedStatus=AVAILABLE")}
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
          onClick={() => navigate("/residents?allocation=UNALLOCATED")}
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
          onNavigate={() => navigate("/rooms-beds")}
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
          onSelectProperty={(id) => {
            dispatch(setSelectedPropertyId(id));
            setGlobalActivePropertyId(id === "ALL" ? "" : id);
          }}
          onNavigateProperties={() => navigate("/properties")}
        />

        {/* Visualization 4: Service Desk Resolution Progress Gauge */}
        <ServiceDeskResolutionGauge
          totalComplaints={metrics.totalComplaints}
          openComplaints={metrics.openComplaints}
          inProgressComplaints={metrics.inProgressComplaints}
          resolvedComplaints={metrics.resolvedComplaints}
          urgentComplaints={metrics.urgentComplaints}
          selectedPropertyId={selectedPropertyId}
          selectedMonth={selectedMonth}
          isLoading={isRefreshing}
          onNavigateEnquiries={(status) => navigate(status ? `/enquiries?status=${status}` : "/enquiries")}
        />
      </div>

      {/* 5. Security Deposits Custody Ledger (Strictly Isolated Custody Ledger) */}
      <div className="bg-white rounded-2xl border border-[#DCE5DF] p-5 shadow-[0_1px_2px_rgba(23,37,29,0.03)] space-y-4">
        <div className="flex items-center justify-between pb-3.5 border-b border-[#EDF1EE]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#EEF5F0] text-[#164E35] border border-[#D8E7DD] flex items-center justify-center shrink-0">
              <ShieldCheck size={16} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-[#17251D] leading-tight">Security Deposits Ledger</h3>
                {isRefreshing && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#164E35] animate-pulse" title="Updating..." />
                )}
              </div>
              <p className="text-[11px] text-[#5C6B62] mt-0.5">Caution deposit custody, liability & refund reconciliation</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate("/deposits")}
            className="text-xs font-bold text-[#164E35] hover:bg-[#EEF5F0] bg-[#F8FAF8] px-3 py-1.5 rounded-xl border border-[#DCE5DF] flex items-center gap-1.5 cursor-pointer select-none transition"
          >
            <span>Deposit Ledger</span>
            <ArrowRight size={12} className="text-[#164E35]" />
          </button>
        </div>

        {/* 4 Financial Columns for Deposits */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="p-3 rounded-xl bg-[#F8FAF8] border border-[#DCE5DF]">
            <span className="text-[10px] font-bold text-[#5C6B62] uppercase tracking-wider block">
              Expected
            </span>
            <span className="text-base sm:text-lg font-black text-[#17251D] mt-1 block tabular-nums">
              <MetricSkeleton isLoading={isRefreshing} width="w-14 sm:w-16" height="h-5 sm:h-6" center>
                {formatINR(metrics.totalExpectedDeposits)}
              </MetricSkeleton>
            </span>
          </div>
          <div className="p-3 rounded-xl bg-[#F2FBF5] border border-[#CBEAD6]">
            <span className="text-[10px] font-bold text-[#1E6042] uppercase tracking-wider block">
              In Custody
            </span>
            <span className="text-base sm:text-lg font-black text-[#164E35] mt-1 block tabular-nums">
              <MetricSkeleton isLoading={isRefreshing} width="w-14 sm:w-16" height="h-5 sm:h-6" center>
                {formatINR(metrics.totalCollectedDeposits)}
              </MetricSkeleton>
            </span>
          </div>
          <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200">
            <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">
              Pending
            </span>
            <span className="text-base sm:text-lg font-black text-amber-900 mt-1 block tabular-nums">
              <MetricSkeleton isLoading={isRefreshing} width="w-14 sm:w-16" height="h-5 sm:h-6" center>
                {formatINR(metrics.totalPendingDeposits)}
              </MetricSkeleton>
            </span>
          </div>
          <div className="p-3 rounded-xl bg-purple-50/70 border border-purple-200">
            <span className="text-[10px] font-bold text-purple-800 uppercase tracking-wider block">
              Refunded
            </span>
            <span className="text-base sm:text-lg font-black text-purple-900 mt-1 block tabular-nums">
              <MetricSkeleton isLoading={isRefreshing} width="w-14 sm:w-16" height="h-5 sm:h-6" center>
                {formatINR(metrics.totalRefundedDeposits)}
              </MetricSkeleton>
            </span>
          </div>
        </div>

        {/* Pending Collection Notice */}
        <div className="p-3 rounded-xl bg-[#F8FAF8] border border-[#DCE5DF] flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <RotateCcw size={14} className="text-[#164E35] shrink-0" />
            <span className="text-[#5C6B62] font-medium">
              Pending Collections:{" "}
              <b className="text-[#17251D]">
                {isRefreshing ? (
                  <span className="inline-block h-3.5 w-24 bg-[#F0F2EF] rounded animate-pulse align-middle" />
                ) : (
                  `${metrics.pendingDepositsCount} deposit record(s)`
                )}
              </b>
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigate("/deposits?status=PENDING")}
            className="text-[#164E35] hover:underline font-bold text-xs cursor-pointer flex items-center gap-1 shrink-0 ml-2"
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
