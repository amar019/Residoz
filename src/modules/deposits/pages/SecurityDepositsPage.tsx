import React, { useState, useEffect, useMemo, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ShieldCheck,
  Search,
  CreditCard,
  RotateCcw,
  Eye,
  FileCheck2,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  X,
} from "lucide-react";
import type {
  DepositRecord,
  DepositStatus,
  DepositSummary,
  DepositPagination,
} from "../../../types/deposit.types";
import {
  useGetDepositsQuery,
  useGetDepositByIdQuery,
} from "../../../Redux/services/residozApi";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";
import { useActiveProperty } from "../../../utils/useActiveProperty";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { DepositPaymentModal } from "../components/DepositPaymentModal";
import { DepositRefundModal } from "../components/DepositRefundModal";
import { DepositDetailsModal } from "../components/DepositDetailsModal";
import { DepositReceiptModal } from "../components/DepositReceiptModal";

const STATUS_TABS: { id: DepositStatus | "ALL"; label: string }[] = [
  { id: "ALL", label: "All" },
  { id: "PENDING", label: "Pending" },
  { id: "PARTIALLY_PAID", label: "Partially Paid" },
  { id: "PAID", label: "Fully Paid" },
  { id: "REFUNDED", label: "Refunded" },
  { id: "DEDUCTED", label: "Deducted" },
];

const formatStatusLabel = (status: DepositStatus): string => {
  switch (status) {
    case "PAID":
      return "Fully Paid";
    case "PARTIALLY_PAID":
      return "Partially Paid";
    case "REFUNDED":
      return "Refunded";
    case "DEDUCTED":
      return "Deducted";
    case "PENDING":
      return "Pending";
    case "CANCELLED":
      return "Cancelled";
    default:
      return status;
  }
};

const getStatusBadge = (status: DepositStatus): string => {
  switch (status) {
    case "PAID":
      return "bg-[#EEF5F0] text-[#1E6042] border-[#CBEAD6]";
    case "PARTIALLY_PAID":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "REFUNDED":
      return "bg-purple-50 text-purple-800 border-purple-200";
    case "DEDUCTED":
      return "bg-orange-50 text-orange-800 border-orange-200";
    case "PENDING":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "CANCELLED":
      return "bg-rose-50 text-rose-700 border-rose-200";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200";
  }
};

const formatINR = (amount?: number | null): string =>
  `₹${(amount || 0).toLocaleString("en-IN")}`;

export const SecurityDepositsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const initialPropertyId = searchParams.get("propertyId") || "";
  const initialUserId = searchParams.get("userId") || "";
  const initialDepositId = searchParams.get("depositId") || "";
  const initialStatus =
    (searchParams.get("status") as DepositStatus | "ALL") || "ALL";
  const initialSearch = searchParams.get("search") || "";

  const {
    activePropertyId: selectedPropertyId,
    setActivePropertyId: setGlobalActivePropertyId,
  } = useActiveProperty();
  const [statusFilter, setStatusFilter] = useState<DepositStatus | "ALL">(
    initialStatus,
  );
  const [searchQuery, setSearchQuery] = useState<string>(initialSearch);
  const [page, setPage] = useState<number>(1);
  const [limit] = useState<number>(20);

  // Sync deep-link ?propertyId=... into global active property once
  useEffect(() => {
    if (initialPropertyId && initialPropertyId !== selectedPropertyId) {
      setGlobalActivePropertyId(initialPropertyId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPropertyId]);

  const {
    data: depositsRes,
    isLoading,
    error: queryError,
  } = useGetDepositsQuery({
    propertyId: selectedPropertyId || undefined,
    userId: initialUserId || undefined,
    status: statusFilter !== "ALL" ? statusFilter : undefined,
    search: searchQuery.trim() || undefined,
    page,
    limit,
  });

  const deposits: DepositRecord[] = useMemo(
    () =>
      depositsRes?.success && depositsRes.data?.deposits
        ? depositsRes.data.deposits
        : [],
    [depositsRes],
  );

  const summary: DepositSummary | null = useMemo(() => {
    if (!depositsRes?.success || !depositsRes.data) return null;
    if (depositsRes.data.summary) return depositsRes.data.summary;
    const list = depositsRes.data.deposits || [];
    return {
      totalCount: list.length,
      totalDepositAmount: list.reduce(
        (acc, d) => acc + (d.depositAmount || 0),
        0,
      ),
      totalPaidAmount: list.reduce((acc, d) => acc + (d.paidAmount || 0), 0),
      totalPendingAmount: list.reduce(
        (acc, d) => acc + (d.pendingAmount || 0),
        0,
      ),
      totalRefundedAmount: list.reduce(
        (acc, d) => acc + (d.refundAmount || 0),
        0,
      ),
      pendingCount: list.filter((d) => d.status === "PENDING").length,
      paidCount: list.filter((d) => d.status === "PAID").length,
      refundedCount: list.filter((d) => d.status === "REFUNDED").length,
    };
  }, [depositsRes]);

  const pagination: DepositPagination | null =
    depositsRes?.success && depositsRes.data?.pagination
      ? depositsRes.data.pagination
      : null;

  const errorMessage = useMemo(() => {
    if (queryError) {
      return extractApiErrorMessage(
        queryError,
        "Failed to retrieve security deposit records",
      );
    }
    if (depositsRes && !depositsRes.success) {
      return depositsRes.message || "Failed to load security deposits.";
    }
    return null;
  }, [queryError, depositsRes]);

  // Single active row ⋮ menu
  const [openMenuKey, setOpenMenuKey] = useState<string | null>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openMenuKey) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setOpenMenuKey(null);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenuKey(null);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [openMenuKey]);

  // Modals state (unchanged)
  const [paymentModalDeposit, setPaymentModalDeposit] =
    useState<DepositRecord | null>(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);

  const [refundModalDeposit, setRefundModalDeposit] =
    useState<DepositRecord | null>(null);
  const [isRefundModalOpen, setIsRefundModalOpen] = useState(false);

  const [detailsModalDeposit, setDetailsModalDeposit] =
    useState<DepositRecord | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

  const [receiptModalDeposit, setReceiptModalDeposit] =
    useState<DepositRecord | null>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);

  // Deep-linking: auto-open refund modal when depositId is in query params
  const handledDeepLinkRef = useRef<string | null>(null);
  const { data: deepLinkDepositRes } = useGetDepositByIdQuery(initialDepositId, {
    skip: !initialDepositId,
  });

  useEffect(() => {
    if (
      initialDepositId &&
      handledDeepLinkRef.current !== initialDepositId &&
      deepLinkDepositRes?.success &&
      deepLinkDepositRes.data
    ) {
      handledDeepLinkRef.current = initialDepositId;
      setRefundModalDeposit(deepLinkDepositRes.data);
      setIsRefundModalOpen(true);
    }
  }, [initialDepositId, deepLinkDepositRes]);

  // Keep local filter changes decoupled from global PG switcher
  const applyLocalFilters = (
    newStatus: DepositStatus | "ALL",
    newSearch: string,
  ) => {
    setStatusFilter(newStatus);
    setSearchQuery(newSearch);
    setPage(1);

    const params: Record<string, string> = {};
    if (initialUserId) params.userId = initialUserId;
    if (selectedPropertyId) params.propertyId = selectedPropertyId;
    if (newStatus !== "ALL") params.status = newStatus;
    if (newSearch) params.search = newSearch;
    setSearchParams(params, { replace: true });
  };

  const handleKpiClick = (targetStatus: DepositStatus | "ALL") => {
    if (targetStatus === "ALL") {
      applyLocalFilters("ALL", searchQuery);
      return;
    }
    applyLocalFilters(
      statusFilter === targetStatus ? "ALL" : targetStatus,
      searchQuery,
    );
  };

  const hasLocalFilters = Boolean(
    statusFilter !== "ALL" || searchQuery.trim().length > 0,
  );

  const getDepositMeta = (item: DepositRecord) => {
    const residentName =
      item.resident?.fullName ||
      (item.resident?.profile?.firstName
        ? `${item.resident.profile.firstName} ${item.resident.profile.lastName || ""}`.trim()
        : formatPhoneDisplay(item.resident?.mobile) || "Resident");

    const propName =
      typeof item.property === "object" && item.property?.name
        ? item.property.name
        : "";
    const roomNum =
      typeof item.room === "object" && item.room?.roomNumber
        ? item.room.roomNumber
        : "";
    const bedNum =
      typeof item.bed === "object" && item.bed?.bedNumber
        ? item.bed.bedNumber
        : "";

    const isPending =
      item.status === "PENDING" || item.status === "PARTIALLY_PAID";
    const isFullyPaid = item.status === "PAID";
    const canRefundInMenu = item.status === "PARTIALLY_PAID";
    const hasReceipt = Boolean(item.receiptNumber || (item.paidAmount || 0) > 0);

    return {
      residentName,
      propName,
      roomNum,
      bedNum,
      isPending,
      isFullyPaid,
      canRefundInMenu,
      hasReceipt,
    };
  };

  const renderRowMenu = (
    item: DepositRecord,
    meta: ReturnType<typeof getDepositMeta>,
    openUpward: boolean,
  ) => (
    <div
      role="menu"
      className={`absolute right-0 z-30 w-44 rounded-xl bg-white border border-[#DCE5DF] shadow-lg shadow-[#17251D]/10 py-1 text-xs text-left ${
        openUpward ? "bottom-full mb-1" : "top-full mt-1"
      }`}
    >
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          setOpenMenuKey(null);
          setDetailsModalDeposit(item);
          setIsDetailsModalOpen(true);
        }}
        className="w-full px-3 py-2 font-medium text-[#17251D] hover:bg-[#F4F7F5] flex items-center gap-2 transition cursor-pointer"
      >
        <Eye size={13} className="text-[#5C6B62]" />
        <span>View Details</span>
      </button>

      {meta.hasReceipt && (
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            setOpenMenuKey(null);
            setReceiptModalDeposit(item);
            setIsReceiptModalOpen(true);
          }}
          className="w-full px-3 py-2 font-medium text-[#164E35] hover:bg-[#EEF5F0] flex items-center gap-2 transition cursor-pointer"
        >
          <FileCheck2 size={13} />
          <span>Receipt</span>
        </button>
      )}

      {meta.canRefundInMenu && (
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            setOpenMenuKey(null);
            setRefundModalDeposit(item);
            setIsRefundModalOpen(true);
          }}
          className="w-full px-3 py-2 font-medium text-amber-800 hover:bg-amber-50 flex items-center gap-2 transition cursor-pointer"
        >
          <RotateCcw size={13} />
          <span>Refund</span>
        </button>
      )}
    </div>
  );

  const renderRefundSummary = (item: DepositRecord) => {
    if (item.status !== "REFUNDED") return null;
    return (
      <div className="mt-1 space-y-0.5 text-[10.5px] leading-tight">
        <p className="text-purple-800 font-semibold tabular-nums">
          Refund {formatINR(item.refundAmount)}
          {(item.deductionAmount || 0) > 0 && (
            <span className="text-amber-700">
              {" "}
              · Ded. {formatINR(item.deductionAmount)}
            </span>
          )}
        </p>
        {(item.refundPaymentMethod || item.refundDate) && (
          <p className="text-[#6B7A71]">
            {item.refundPaymentMethod || ""}
            {item.refundPaymentMethod && item.refundDate ? " · " : ""}
            {item.refundDate
              ? new Date(item.refundDate).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })
              : ""}
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto space-y-4">
      {/* 1. Compact Borderless Header */}
      <header className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#164E35] text-white flex items-center justify-center shrink-0 shadow-xs">
          <ShieldCheck size={20} />
        </div>
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-[#17251D] tracking-tight leading-tight">
            Security Deposits
          </h1>
          <p className="text-xs text-[#5C6B62]">
            Track resident deposits, record receipts, and settle move-out refunds
          </p>
        </div>
      </header>

      {/* 2. Four Clickable KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => handleKpiClick("ALL")}
          aria-pressed={statusFilter === "ALL"}
          className={`text-left p-4 rounded-2xl border transition cursor-pointer shadow-[0_1px_2px_rgba(23,37,29,0.03)] space-y-2 ${
            statusFilter === "ALL"
              ? "bg-[#F4F7F5] border-[#164E35] ring-1 ring-[#164E35]/20"
              : "bg-white border-[#DCE5DF] hover:border-[#28513D]/40"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#5C6B62]">
              Total Deposits
            </span>
            <div className="w-8 h-8 rounded-lg bg-[#EEF5F0] text-[#164E35] border border-[#D8E7DD] flex items-center justify-center shrink-0">
              <ShieldCheck size={15} />
            </div>
          </div>
          <div className="flex items-baseline justify-between gap-2 flex-wrap">
            <span className="text-xl font-black text-[#17251D] tabular-nums">
              {formatINR(summary?.totalDepositAmount)}
            </span>
            <span className="text-[11px] font-medium text-[#6B7A71] tabular-nums">
              {summary?.totalCount || 0} residents
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleKpiClick("PAID")}
          aria-pressed={statusFilter === "PAID"}
          className={`text-left p-4 rounded-2xl border transition cursor-pointer shadow-[0_1px_2px_rgba(23,37,29,0.03)] space-y-2 ${
            statusFilter === "PAID"
              ? "bg-[#E9F8EE] border-[#164E35] ring-1 ring-[#164E35]/20"
              : "bg-[#F2FBF5] border-[#CBEAD6] hover:border-[#164E35]/40"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#1E6042]">
              Collected
            </span>
            <div className="w-8 h-8 rounded-lg bg-[#DAF3E3] text-[#164E35] border border-[#BCE5CC] flex items-center justify-center shrink-0">
              <CheckCircle2 size={15} />
            </div>
          </div>
          <div className="flex items-baseline justify-between gap-2 flex-wrap">
            <span className="text-xl font-black text-[#164E35] tabular-nums">
              {formatINR(summary?.totalPaidAmount)}
            </span>
            <span className="text-[11px] font-medium text-[#2F6A4A] tabular-nums">
              {summary?.paidCount || 0} paid
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleKpiClick("PENDING")}
          aria-pressed={statusFilter === "PENDING"}
          className={`text-left p-4 rounded-2xl border transition cursor-pointer shadow-[0_1px_2px_rgba(23,37,29,0.03)] space-y-2 ${
            statusFilter === "PENDING"
              ? "bg-amber-50 border-amber-400 ring-1 ring-amber-400/30"
              : "bg-white border-[#DCE5DF] hover:border-amber-300"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-amber-800">
              Pending
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center shrink-0">
              <Clock size={15} />
            </div>
          </div>
          <div className="flex items-baseline justify-between gap-2 flex-wrap">
            <span className="text-xl font-black text-amber-900 tabular-nums">
              {formatINR(summary?.totalPendingAmount)}
            </span>
            <span className="text-[11px] font-medium text-amber-700 tabular-nums">
              {summary?.pendingCount || 0} pending
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleKpiClick("REFUNDED")}
          aria-pressed={statusFilter === "REFUNDED"}
          className={`text-left p-4 rounded-2xl border transition cursor-pointer shadow-[0_1px_2px_rgba(23,37,29,0.03)] space-y-2 ${
            statusFilter === "REFUNDED"
              ? "bg-purple-50 border-purple-400 ring-1 ring-purple-400/30"
              : "bg-white border-[#DCE5DF] hover:border-purple-300"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-purple-800">
              Refunds Settled
            </span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-700 border border-purple-200 flex items-center justify-center shrink-0">
              <RotateCcw size={15} />
            </div>
          </div>
          <div className="flex items-baseline justify-between gap-2 flex-wrap">
            <span className="text-xl font-black text-purple-900 tabular-nums">
              {formatINR(summary?.totalRefundedAmount)}
            </span>
            <span className="text-[11px] font-medium text-purple-700 tabular-nums">
              {summary?.refundedCount || 0} settled
            </span>
          </div>
        </button>
      </div>

      {/* 3. Compact Toolbar: Status Pills + Search + Conditional Reset */}
      <div className="bg-white rounded-2xl border border-[#DCE5DF] p-3 shadow-[0_1px_2px_rgba(23,37,29,0.03)] space-y-2.5">
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          {STATUS_TABS.map((tab) => {
            const isActive = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => applyLocalFilters(tab.id, searchQuery)}
                className={`h-8 px-3 rounded-lg text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                  isActive
                    ? "bg-[#164E35] text-white shadow-2xs"
                    : "text-[#5C6B62] hover:text-[#17251D] hover:bg-[#F4F7F5]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 pt-2 border-t border-[#EDF1EE]">
          <div className="relative flex-1 min-w-0">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7C8A81] pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => applyLocalFilters(statusFilter, e.target.value)}
              placeholder="Search resident name, mobile, receipt # (DEP-...), or reference..."
              className="w-full h-9 pl-8.5 pr-8 rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] focus:bg-white text-xs text-[#17251D] placeholder:text-[#7C8A81] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => applyLocalFilters(statusFilter, "")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {hasLocalFilters && (
            <button
              type="button"
              onClick={() => applyLocalFilters("ALL", "")}
              className="h-9 px-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer transition shrink-0"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* 4. Deposits Table (Desktop) & Cards (Mobile) */}
      <div
        ref={menuContainerRef}
        className="bg-white rounded-2xl border border-[#DCE5DF] shadow-[0_1px_2px_rgba(23,37,29,0.03)]"
      >
        {errorMessage && (
          <div className="p-3.5 bg-rose-50 border-b border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2 rounded-t-2xl">
            <AlertTriangle size={15} className="shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {isLoading ? (
          <div className="divide-y divide-[#EDF1EE] p-4 space-y-3">
            {[0, 1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="flex items-center justify-between gap-4 pt-2 first:pt-0"
              >
                <div className="flex items-center gap-2.5 flex-1">
                  <div className="w-8 h-8 rounded-lg bg-[#F0F2EF] animate-pulse shrink-0" />
                  <div className="space-y-1.5 flex-1">
                    <div className="h-3.5 w-32 bg-[#F0F2EF] rounded animate-pulse" />
                    <div className="h-3 w-24 bg-[#F0F2EF] rounded animate-pulse" />
                  </div>
                </div>
                <div className="hidden sm:block h-4 w-20 bg-[#F0F2EF] rounded animate-pulse" />
                <div className="hidden md:block h-5 w-20 bg-[#F0F2EF] rounded-md animate-pulse" />
                <div className="h-8 w-24 bg-[#F0F2EF] rounded-lg animate-pulse shrink-0" />
              </div>
            ))}
          </div>
        ) : deposits.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#EEF5F0] text-[#164E35] flex items-center justify-center mx-auto">
              <ShieldCheck size={24} />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-[#17251D]">
                {hasLocalFilters
                  ? "No matching deposit records"
                  : "No security deposit records yet"}
              </h3>
              <p className="text-xs text-[#5C6B62] max-w-md mx-auto">
                {hasLocalFilters
                  ? "Try clearing your search or status filter."
                  : "Deposit records are automatically created whenever a bed is allocated with a deposit amount."}
              </p>
            </div>
            {hasLocalFilters && (
              <button
                type="button"
                onClick={() => applyLocalFilters("ALL", "")}
                className="h-9 px-4 rounded-xl border border-[#DCE5DF] text-[#17251D] text-xs font-semibold hover:bg-[#F4F7F5] transition cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Mobile Responsive Cards View */}
            <div className="md:hidden divide-y divide-[#EDF1EE]">
              {deposits.map((item, idx) => {
                const meta = getDepositMeta(item);
                const menuKey = `mobile-${item._id}`;
                const isMenuOpen = openMenuKey === menuKey;
                const openUpward =
                  deposits.length > 1 && idx >= deposits.length - 1;

                return (
                  <div key={item._id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-[#EEF5F0] border border-[#D8E7DD] text-[#164E35] font-bold flex items-center justify-center shrink-0 text-xs">
                          {meta.residentName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-sm text-[#17251D] truncate">
                            {meta.residentName}
                          </p>
                          <p className="text-[11px] text-[#5C6B62] font-mono">
                            {formatPhoneDisplay(item.resident?.mobile) || "—"}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold border inline-block ${getStatusBadge(
                            item.status,
                          )}`}
                        >
                          {formatStatusLabel(item.status)}
                        </span>
                      </div>
                    </div>

                    {(meta.roomNum ||
                      meta.bedNum ||
                      (!selectedPropertyId && meta.propName) ||
                      item.status === "REFUNDED") && (
                      <div className="text-[11px] text-[#5C6B62]">
                        {(meta.roomNum ||
                          meta.bedNum ||
                          (!selectedPropertyId && meta.propName)) && (
                          <p className="font-medium">
                            {!selectedPropertyId && meta.propName
                              ? `${meta.propName}${meta.roomNum || meta.bedNum ? " · " : ""}`
                              : ""}
                            {meta.roomNum ? `Room ${meta.roomNum}` : ""}
                            {meta.roomNum && meta.bedNum ? " · " : ""}
                            {meta.bedNum ? `Bed ${meta.bedNum}` : ""}
                          </p>
                        )}
                        {renderRefundSummary(item)}
                      </div>
                    )}

                    <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-[#F8FAF8] border border-[#E5ECE7] text-center text-xs">
                      <div>
                        <span className="text-[10px] font-semibold uppercase text-[#6B7A71] block">
                          Stipulated
                        </span>
                        <span className="font-bold text-[#17251D] mt-0.5 block tabular-nums">
                          {formatINR(item.depositAmount)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-semibold uppercase text-[#6B7A71] block">
                          Collected
                        </span>
                        <span className="font-bold text-[#164E35] mt-0.5 block tabular-nums">
                          {formatINR(item.paidAmount)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-semibold uppercase text-[#6B7A71] block">
                          Pending
                        </span>
                        <span
                          className={`font-black mt-0.5 block tabular-nums ${
                            (item.pendingAmount || 0) > 0
                              ? "text-amber-800"
                              : "text-[#6B7A71]"
                          }`}
                        >
                          {formatINR(item.pendingAmount)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {meta.isPending ? (
                        <button
                          type="button"
                          onClick={() => {
                            setPaymentModalDeposit(item);
                            setIsPaymentModalOpen(true);
                          }}
                          className="flex-1 h-9 rounded-xl bg-[#164E35] hover:bg-[#103A27] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
                        >
                          <CreditCard size={13} />
                          <span>Collect</span>
                        </button>
                      ) : meta.isFullyPaid ? (
                        <button
                          type="button"
                          onClick={() => {
                            setRefundModalDeposit(item);
                            setIsRefundModalOpen(true);
                          }}
                          className="flex-1 h-9 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
                        >
                          <RotateCcw size={13} />
                          <span>Refund</span>
                        </button>
                      ) : (
                        <div className="flex-1 text-[11px] font-mono text-[#5C6B62] truncate">
                          {item.receiptNumber || item.referenceNumber || ""}
                        </div>
                      )}

                      <div className="relative">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuKey(isMenuOpen ? null : menuKey)
                          }
                          aria-haspopup="menu"
                          aria-expanded={isMenuOpen}
                          aria-label={`More actions for ${meta.residentName}`}
                          className={`w-9 h-9 rounded-xl border flex items-center justify-center transition cursor-pointer ${
                            isMenuOpen
                              ? "bg-[#EEF5F0] border-[#CFE1D6] text-[#164E35]"
                              : "border-[#DCE5DF] text-[#6B7A71]"
                          }`}
                        >
                          <MoreVertical size={15} />
                        </button>
                        {isMenuOpen && renderRowMenu(item, meta, openUpward)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto lg:overflow-visible">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-[#F4F7F5] border-b border-[#DCE5DF] text-[10.5px] font-bold text-[#5C6B62] uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4 rounded-tl-2xl">Resident</th>
                    <th className="py-3 px-3">Room &amp; Bed</th>
                    <th className="py-3 px-3 text-right">Stipulated</th>
                    <th className="py-3 px-3 text-right">Collected</th>
                    <th className="py-3 px-3 text-right">Pending</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Receipt / Ref #</th>
                    <th className="py-3 px-4 text-right rounded-tr-2xl">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF1EE] text-[#17251D]">
                  {deposits.map((item, idx) => {
                    const meta = getDepositMeta(item);
                    const menuKey = `desktop-${item._id}`;
                    const isMenuOpen = openMenuKey === menuKey;
                    const openUpward =
                      deposits.length > 1 && idx >= deposits.length - 2;

                    return (
                      <tr
                        key={item._id}
                        className="hover:bg-[#F8FAF8] transition-colors"
                      >
                        {/* Resident */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-[#EEF5F0] border border-[#D8E7DD] text-[#164E35] font-bold flex items-center justify-center shrink-0 text-xs">
                              {meta.residentName.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-[#17251D] truncate max-w-[170px]">
                                {meta.residentName}
                              </p>
                              <p className="text-[11px] text-[#5C6B62] font-mono">
                                {formatPhoneDisplay(item.resident?.mobile) || "—"}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Room & Bed (property shown only when All Properties selected, no fake fallback) */}
                        <td className="py-3 px-3">
                          {!selectedPropertyId && meta.propName && (
                            <p className="font-semibold text-[#17251D]">
                              {meta.propName}
                            </p>
                          )}
                          <p
                            className={
                              !selectedPropertyId && meta.propName
                                ? "text-[11px] text-[#5C6B62]"
                                : "font-medium text-[#17251D]"
                            }
                          >
                            {meta.roomNum ? `Room ${meta.roomNum}` : ""}
                            {meta.roomNum && meta.bedNum ? " · " : ""}
                            {meta.bedNum ? meta.bedNum : ""}
                            {!meta.roomNum && !meta.bedNum ? "—" : ""}
                          </p>
                        </td>

                        {/* Stipulated */}
                        <td className="py-3 px-3 text-right font-bold text-[#17251D] tabular-nums whitespace-nowrap">
                          {formatINR(item.depositAmount)}
                        </td>

                        {/* Collected */}
                        <td className="py-3 px-3 text-right font-bold text-[#164E35] tabular-nums whitespace-nowrap">
                          {formatINR(item.paidAmount)}
                        </td>

                        {/* Pending */}
                        <td className="py-3 px-3 text-right tabular-nums whitespace-nowrap">
                          {(item.pendingAmount || 0) > 0 ? (
                            <span className="font-bold text-amber-800">
                              {formatINR(item.pendingAmount)}
                            </span>
                          ) : (
                            <span className="text-[#7C8A81] font-medium">
                              ₹0
                            </span>
                          )}
                        </td>

                        {/* Status + preserved REFUNDED breakdown */}
                        <td className="py-3 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold border inline-block ${getStatusBadge(
                              item.status,
                            )}`}
                          >
                            {formatStatusLabel(item.status)}
                          </span>
                          {renderRefundSummary(item)}
                        </td>

                        {/* Receipt / Ref # */}
                        <td className="py-3 px-3 whitespace-nowrap">
                          {item.receiptNumber ? (
                            <button
                              type="button"
                              onClick={() => {
                                setReceiptModalDeposit(item);
                                setIsReceiptModalOpen(true);
                              }}
                              className="font-mono text-[11px] font-bold text-[#164E35] hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <FileCheck2 size={13} />
                              <span>{item.receiptNumber}</span>
                            </button>
                          ) : item.referenceNumber ? (
                            <span className="font-mono text-[11px] text-[#5C6B62]">
                              {item.referenceNumber}
                            </span>
                          ) : (
                            <span className="text-[#8A968F]">—</span>
                          )}
                        </td>

                        {/* Actions: Collect / Refund + ⋮ Menu */}
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {meta.isPending && (
                              <button
                                type="button"
                                onClick={() => {
                                  setPaymentModalDeposit(item);
                                  setIsPaymentModalOpen(true);
                                }}
                                className="h-8 px-2.5 rounded-lg bg-[#164E35] hover:bg-[#103A27] text-white text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
                              >
                                <CreditCard size={12} />
                                <span>Collect</span>
                              </button>
                            )}

                            {meta.isFullyPaid && (
                              <button
                                type="button"
                                onClick={() => {
                                  setRefundModalDeposit(item);
                                  setIsRefundModalOpen(true);
                                }}
                                className="h-8 px-2.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
                              >
                                <RotateCcw size={12} />
                                <span>Refund</span>
                              </button>
                            )}

                            <div className="relative">
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenMenuKey(isMenuOpen ? null : menuKey)
                                }
                                aria-haspopup="menu"
                                aria-expanded={isMenuOpen}
                                aria-label={`More actions for ${meta.residentName}`}
                                className={`w-8 h-8 rounded-lg flex items-center justify-center border transition cursor-pointer ${
                                  isMenuOpen
                                    ? "bg-[#EEF5F0] border-[#CFE1D6] text-[#164E35]"
                                    : "border-[#DCE5DF] text-[#6B7A71] hover:text-[#17251D] hover:bg-[#F4F7F5]"
                                }`}
                              >
                                <MoreVertical size={14} />
                              </button>
                              {isMenuOpen &&
                                renderRowMenu(item, meta, openUpward)}
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Pagination Bar */}
        {pagination && pagination.totalPages > 1 && (
          <div className="p-4 border-t border-[#EDF1EE] flex items-center justify-between text-xs text-[#5C6B62]">
            <span className="tabular-nums">
              Page {pagination.page} of {pagination.totalPages} (
              {pagination.total} records)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => setPage(pagination.page - 1)}
                className="p-1.5 rounded-lg border border-[#DCE5DF] hover:bg-[#F4F7F5] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage(pagination.page + 1)}
                className="p-1.5 rounded-lg border border-[#DCE5DF] hover:bg-[#F4F7F5] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 5. Existing Modals (untouched) */}
      <DepositPaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => {
          setIsPaymentModalOpen(false);
          setPaymentModalDeposit(null);
        }}
        deposit={paymentModalDeposit}
        onSuccess={() => {}}
        onViewReceipt={() => {
          if (paymentModalDeposit) {
            setReceiptModalDeposit(paymentModalDeposit);
            setIsReceiptModalOpen(true);
          }
        }}
      />

      <DepositRefundModal
        isOpen={isRefundModalOpen}
        onClose={() => {
          setIsRefundModalOpen(false);
          setRefundModalDeposit(null);
        }}
        deposit={refundModalDeposit}
        onSuccess={() => {}}
      />

      <DepositDetailsModal
        isOpen={isDetailsModalOpen}
        onClose={() => {
          setIsDetailsModalOpen(false);
          setDetailsModalDeposit(null);
        }}
        depositId={detailsModalDeposit?._id || null}
        initialDeposit={detailsModalDeposit}
        onRecordPayment={(deposit) => {
          setPaymentModalDeposit(deposit);
          setIsPaymentModalOpen(true);
        }}
        onRefundSettlement={(deposit) => {
          setRefundModalDeposit(deposit);
          setIsRefundModalOpen(true);
        }}
        onViewReceipt={(deposit) => {
          setReceiptModalDeposit(deposit);
          setIsReceiptModalOpen(true);
        }}
      />

      <DepositReceiptModal
        isOpen={isReceiptModalOpen}
        onClose={() => {
          setIsReceiptModalOpen(false);
          setReceiptModalDeposit(null);
        }}
        deposit={receiptModalDeposit}
      />
    </div>
  );
};

export default SecurityDepositsPage;
