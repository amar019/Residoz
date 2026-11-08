import React, { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ShieldCheck,
  Search,
  RefreshCw,
  CreditCard,
  RotateCcw,
  Eye,
  FileCheck2,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { Property } from "../../../types/property.types";
import type {
  DepositRecord,
  DepositStatus,
  DepositSummary,
  DepositPagination,
} from "../../../types/deposit.types";
import { getDepositsAPI, getDepositByIdAPI } from "../depositsAPI";
import { getPropertiesAPI } from "../../properties/propertyAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { DepositPaymentModal } from "../components/DepositPaymentModal";
import { DepositRefundModal } from "../components/DepositRefundModal";
import { DepositDetailsModal } from "../components/DepositDetailsModal";
import { DepositReceiptModal } from "../components/DepositReceiptModal";

const STATUS_TABS: { id: DepositStatus | "ALL"; label: string }[] = [
  { id: "ALL", label: "All Deposits" },
  { id: "PENDING", label: "Pending" },
  { id: "PARTIALLY_PAID", label: "Partially Paid" },
  { id: "PAID", label: "Fully Paid" },
  { id: "REFUNDED", label: "Refunded" },
  { id: "DEDUCTED", label: "Deducted" },
];

export const SecurityDepositsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  // URL state synchronization
  const initialPropertyId = searchParams.get("propertyId") || "";
  const initialUserId = searchParams.get("userId") || "";
  const initialDepositId = searchParams.get("depositId") || "";
  const initialStatus = (searchParams.get("status") as DepositStatus | "ALL") || "ALL";
  const initialSearch = searchParams.get("search") || "";

  // Filter states
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>(initialPropertyId);
  const [statusFilter, setStatusFilter] = useState<DepositStatus | "ALL">(initialStatus);
  const [searchQuery, setSearchQuery] = useState<string>(initialSearch);
  const [page, setPage] = useState<number>(1);
  const [limit] = useState<number>(20);

  // Data states
  const [deposits, setDeposits] = useState<DepositRecord[]>([]);
  const [summary, setSummary] = useState<DepositSummary | null>(null);
  const [pagination, setPagination] = useState<DepositPagination | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Modals state
  const [paymentModalDeposit, setPaymentModalDeposit] = useState<DepositRecord | null>(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState<boolean>(false);

  const [refundModalDeposit, setRefundModalDeposit] = useState<DepositRecord | null>(null);
  const [isRefundModalOpen, setIsRefundModalOpen] = useState<boolean>(false);

  const [detailsModalDeposit, setDetailsModalDeposit] = useState<DepositRecord | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState<boolean>(false);

  const [receiptModalDeposit, setReceiptModalDeposit] = useState<DepositRecord | null>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState<boolean>(false);

  // 1. Load properties catalog for filter dropdown
  useEffect(() => {
    const fetchProperties = async () => {
      try {
        const res = await getPropertiesAPI();
        if (res.success && Array.isArray(res.data)) {
          setProperties(res.data);
        }
      } catch {
        // Continue quietly if properties query fails
      }
    };
    fetchProperties();
  }, []);

  // 2. Fetch deposits from API
  const loadDeposits = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const res = await getDepositsAPI({
        propertyId: selectedPropertyId || undefined,
        userId: initialUserId || undefined,
        status: statusFilter !== "ALL" ? statusFilter : undefined,
        search: searchQuery.trim() || undefined,
        page,
        limit,
      });

      if (res.success && res.data) {
        setDeposits(res.data.deposits || []);
        if (res.data.summary) {
          setSummary(res.data.summary);
        } else {
          // Compute summary fallback if not provided
          const totalCount = res.data.deposits.length;
          const totalDepositAmount = res.data.deposits.reduce((acc, d) => acc + (d.depositAmount || 0), 0);
          const totalPaidAmount = res.data.deposits.reduce((acc, d) => acc + (d.paidAmount || 0), 0);
          const totalPendingAmount = res.data.deposits.reduce((acc, d) => acc + (d.pendingAmount || 0), 0);
          const totalRefundedAmount = res.data.deposits.reduce((acc, d) => acc + (d.refundAmount || 0), 0);
          const pendingCount = res.data.deposits.filter((d) => d.status === "PENDING").length;
          const paidCount = res.data.deposits.filter((d) => d.status === "PAID").length;
          const refundedCount = res.data.deposits.filter((d) => d.status === "REFUNDED").length;

          setSummary({
            totalCount,
            totalDepositAmount,
            totalPaidAmount,
            totalPendingAmount,
            totalRefundedAmount,
            pendingCount,
            paidCount,
            refundedCount,
          });
        }
        if (res.data.pagination) {
          setPagination(res.data.pagination);
        }
      } else {
        setErrorMessage(res.message || "Failed to load security deposits.");
      }
    } catch (err: unknown) {
      setErrorMessage(
        extractApiErrorMessage(err, "Failed to retrieve security deposit records")
      );
    } finally {
      setIsLoading(false);
    }
  }, [selectedPropertyId, initialUserId, statusFilter, searchQuery, page, limit]);

  useEffect(() => {
    loadDeposits();
  }, [loadDeposits]);

  // Listen for cache invalidations from Redux Toolkit Query
  useEffect(() => {
    const handleCacheInvalidated = (e: Event) => {
      const customEvent = e as CustomEvent<{ tags?: string[] }>;
      if (customEvent.detail?.tags?.some((t) => t === "deposits")) {
        loadDeposits();
      }
    };
    window.addEventListener("residoz:cache_invalidated", handleCacheInvalidated);
    return () => {
      window.removeEventListener("residoz:cache_invalidated", handleCacheInvalidated);
    };
  }, [loadDeposits]);

  // Deep-linking: auto-open refund modal when depositId is in query params
  useEffect(() => {
    if (!initialDepositId) return;

    let isMounted = true;
    const fetchDirectDeposit = async () => {
      try {
        const res = await getDepositByIdAPI(initialDepositId);
        if (res.success && res.data && isMounted) {
          setRefundModalDeposit(res.data);
          setIsRefundModalOpen(true);
        }
      } catch (err) {
        console.warn("Could not deep-link to deposit refund:", err);
      }
    };
    fetchDirectDeposit();

    return () => {
      isMounted = false;
    };
  }, [initialDepositId]);

  // Sync state to URL params for deep-linking
  const handleFilterChange = (newPropId: string, newStatus: DepositStatus | "ALL", newSearch: string) => {
    setSelectedPropertyId(newPropId);
    setStatusFilter(newStatus);
    setSearchQuery(newSearch);
    setPage(1);

    const params: Record<string, string> = {};
    if (newPropId) params.propertyId = newPropId;
    if (initialUserId) params.userId = initialUserId;
    if (newStatus !== "ALL") params.status = newStatus;
    if (newSearch) params.search = newSearch;
    setSearchParams(params);
  };

  const getStatusBadge = (status: DepositStatus) => {
    switch (status) {
      case "PAID":
        return "bg-emerald-100 text-emerald-800 border-emerald-200";
      case "PARTIALLY_PAID":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "REFUNDED":
        return "bg-purple-100 text-purple-800 border-purple-200";
      case "DEDUCTED":
        return "bg-orange-100 text-orange-800 border-orange-200";
      case "PENDING":
        return "bg-amber-100 text-amber-800 border-amber-200";
      case "CANCELLED":
        return "bg-rose-100 text-rose-800 border-rose-200";
      default:
        return "bg-slate-100 text-slate-800 border-slate-200";
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-[#17251D]">
              Security Deposit Management
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#28513D]/10 text-[#28513D] border border-[#28513D]/20">
              PG_ADMIN
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Automated lifecycle: Track tenant security deposits, record payment receipts, and settle move-out refunds.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => loadDeposits()}
            disabled={isLoading}
            className="px-3.5 py-2 rounded-xl border border-[#D9DED7] bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-2 transition shadow-2xs cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={14} className={isLoading ? "animate-spin text-[#28513D]" : ""} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* 2. Executive Financial KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Stipulated */}
        <div className="p-4 rounded-2xl bg-white border border-[#D9DED7] shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Total Deposits
            </span>
            <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
              <ShieldCheck size={16} />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-xl font-black text-[#17251D]">
              ₹{(summary?.totalDepositAmount || 0).toLocaleString()}
            </span>
            <span className="text-xs font-semibold text-slate-500">
              {summary?.totalCount || 0} residents
            </span>
          </div>
        </div>

        {/* Collected / Paid */}
        <div className="p-4 rounded-2xl bg-white border border-[#D9DED7] shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              Deposits Collected
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <CheckCircle2 size={16} />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-xl font-black text-emerald-800">
              ₹{(summary?.totalPaidAmount || 0).toLocaleString()}
            </span>
            <span className="text-xs font-semibold text-emerald-700">
              {summary?.paidCount || 0} paid
            </span>
          </div>
        </div>

        {/* Pending Collections */}
        <div className="p-4 rounded-2xl bg-white border border-[#D9DED7] shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
              Pending Collections
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
              <Clock size={16} />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-xl font-black text-amber-800">
              ₹{(summary?.totalPendingAmount || 0).toLocaleString()}
            </span>
            <span className="text-xs font-semibold text-amber-700">
              {summary?.pendingCount || 0} pending
            </span>
          </div>
        </div>

        {/* Refunded & Settled */}
        <div className="p-4 rounded-2xl bg-white border border-[#D9DED7] shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-purple-700">
              Refunds Settled
            </span>
            <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-800 flex items-center justify-center">
              <RotateCcw size={16} />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-xl font-black text-purple-900">
              ₹{(summary?.totalRefundedAmount || 0).toLocaleString()}
            </span>
            <span className="text-xs font-semibold text-purple-700">
              {summary?.refundedCount || 0} settled
            </span>
          </div>
        </div>
      </div>

      {/* 3. Filters & Status Tabs Bar */}
      <div className="bg-white rounded-2xl border border-[#D9DED7] p-4 shadow-2xs space-y-4">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar border-b border-[#D9DED7]">
          {STATUS_TABS.map((tab) => {
            const isActive = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => handleFilterChange(selectedPropertyId, tab.id, searchQuery)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                  isActive
                    ? "bg-[#28513D] text-white shadow-xs"
                    : "text-slate-600 hover:text-[#17251D] hover:bg-[#F5F1E8]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search & Property Selection Controls */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search Input */}
          <div className="md:col-span-6 relative">
            <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleFilterChange(selectedPropertyId, statusFilter, e.target.value)}
              placeholder="Search resident name, mobile, receipt # (DEP-...), or reference..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#D9DED7] bg-[#F5F1E8] text-xs font-medium text-[#17251D] placeholder:text-slate-400 focus:bg-white focus:border-[#28513D] focus:ring-2 focus:ring-[#28513D]/15 outline-none"
            />
          </div>

          {/* Property Dropdown */}
          <div className="md:col-span-4">
            <select
              value={selectedPropertyId}
              onChange={(e) => handleFilterChange(e.target.value, statusFilter, searchQuery)}
              className="w-full px-3 py-2 rounded-xl border border-[#D9DED7] bg-white text-xs font-medium text-[#17251D] focus:border-[#28513D] focus:ring-2 focus:ring-[#28513D]/15 outline-none cursor-pointer"
            >
              <option value="">All Properties</option>
              {properties.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} {p.code ? `(${p.code})` : ""}
                </option>
              ))}
            </select>
          </div>

          {/* Reset Filters */}
          <div className="md:col-span-2 flex items-center">
            <button
              onClick={() => handleFilterChange("", "ALL", "")}
              className="w-full py-2 px-3 rounded-xl border border-[#D9DED7] hover:bg-slate-50 text-xs font-bold text-slate-600 transition cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {/* 4. Deposits Table & Records */}
      <div className="bg-white rounded-2xl border border-[#D9DED7] shadow-2xs overflow-hidden">
        {errorMessage && (
          <div className="p-4 bg-rose-50 border-b border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
            <AlertTriangle size={16} />
            <span>{errorMessage}</span>
          </div>
        )}

        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-400">
            <RefreshCw size={28} className="animate-spin text-[#28513D]" />
            <p className="text-xs font-medium">Loading security deposit records...</p>
          </div>
        ) : deposits.length === 0 ? (
          <div className="py-20 px-4 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-[#F5F1E8] text-[#28513D] flex items-center justify-center mx-auto border border-[#D9DED7]">
              <ShieldCheck size={28} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#17251D]">No Security Deposit Records Found</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                Deposit records are automatically initialized whenever a bed is allocated to a resident with a deposit amount.
              </p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-[#F5F1E8] border-b border-[#D9DED7] text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Resident</th>
                  <th className="py-3 px-4">Room & Bed</th>
                  <th className="py-3 px-4 text-right">Stipulated</th>
                  <th className="py-3 px-4 text-right">Collected</th>
                  <th className="py-3 px-4 text-right">Pending</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Receipt / Ref #</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9DED7]">
                {deposits.map((item) => {
                  const residentName =
                    item.resident?.fullName ||
                    (item.resident?.profile?.firstName
                      ? `${item.resident.profile.firstName} ${item.resident.profile.lastName || ""}`.trim()
                      : item.resident?.mobile || "Resident");

                  const propName =
                    typeof item.property === "object" && item.property?.name
                      ? item.property.name
                      : "Residoz PG";

                  const roomNum =
                    typeof item.room === "object" && item.room?.roomNumber
                      ? item.room.roomNumber
                      : "";

                  const bedNum =
                    typeof item.bed === "object" && item.bed?.bedNumber
                      ? item.bed.bedNumber
                      : "";

                  const isPending = item.status === "PENDING" || item.status === "PARTIALLY_PAID";
                  const canRefund = item.status === "PAID" || item.status === "PARTIALLY_PAID";

                  return (
                    <tr key={item._id} className="hover:bg-[#F5F1E8]/60 transition">
                      {/* Resident Info */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-[#F5F1E8] border border-[#D9DED7] text-[#28513D] font-bold flex items-center justify-center shrink-0 text-xs">
                            {residentName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-bold text-[#17251D]">{residentName}</p>
                            <p className="text-[11px] text-slate-400 font-mono">
                              {item.resident?.mobile || "—"}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Property & Bed */}
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-800">{propName}</p>
                        <p className="text-[11px] text-slate-500">
                          {roomNum ? `Room ${roomNum}` : ""}
                          {bedNum ? ` • ${bedNum}` : ""}
                        </p>
                      </td>

                      {/* Stipulated Amount */}
                      <td className="py-3 px-4 text-right font-bold text-[#17251D]">
                        ₹{item.depositAmount.toLocaleString()}
                      </td>

                      {/* Collected Amount */}
                      <td className="py-3 px-4 text-right font-bold text-emerald-800">
                        ₹{(item.paidAmount || 0).toLocaleString()}
                      </td>

                      {/* Pending Amount */}
                      <td className="py-3 px-4 text-right">
                        {(item.pendingAmount || 0) > 0 ? (
                          <span className="font-bold text-amber-700">
                            ₹{item.pendingAmount.toLocaleString()}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-medium">₹0</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border inline-block ${getStatusBadge(
                            item.status
                          )}`}
                        >
                          {item.status}
                        </span>
                      </td>

                      {/* Receipt / Ref # */}
                      <td className="py-3 px-4">
                        {item.receiptNumber ? (
                          <button
                            type="button"
                            onClick={() => {
                              setReceiptModalDeposit(item);
                              setIsReceiptModalOpen(true);
                            }}
                            className="font-mono text-[11px] font-bold text-[#28513D] hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <FileCheck2 size={13} />
                            <span>{item.receiptNumber}</span>
                          </button>
                        ) : item.referenceNumber ? (
                          <span className="font-mono text-[11px] text-slate-600">
                            {item.referenceNumber}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Collect Payment */}
                          {isPending && (
                            <button
                              onClick={() => {
                                setPaymentModalDeposit(item);
                                setIsPaymentModalOpen(true);
                              }}
                              title="Collect Payment"
                              className="p-1.5 rounded-lg bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200 transition cursor-pointer"
                            >
                              <CreditCard size={14} />
                            </button>
                          )}

                          {/* Process Refund / Settlement */}
                          {canRefund && (
                            <button
                              onClick={() => {
                                setRefundModalDeposit(item);
                                setIsRefundModalOpen(true);
                              }}
                              title="Process Refund & Move-Out Settlement"
                              className="p-1.5 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200 transition cursor-pointer"
                            >
                              <RotateCcw size={14} />
                            </button>
                          )}

                          {/* View Details */}
                          <button
                            onClick={() => {
                              setDetailsModalDeposit(item);
                              setIsDetailsModalOpen(true);
                            }}
                            title="View Full Record"
                            className="p-1.5 rounded-lg border border-[#D9DED7] text-slate-600 hover:bg-[#F5F1E8] transition cursor-pointer"
                          >
                            <Eye size={14} />
                          </button>

                          {/* View Receipt */}
                          {(item.receiptNumber || item.paidAmount > 0) && (
                            <button
                              onClick={() => {
                                setReceiptModalDeposit(item);
                                setIsReceiptModalOpen(true);
                              }}
                              title="Official Receipt"
                              className="p-1.5 rounded-lg border border-[#28513D]/30 text-[#28513D] hover:bg-[#28513D]/10 transition cursor-pointer"
                            >
                              <FileCheck2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        {pagination && pagination.totalPages > 1 && (
          <div className="p-4 border-t border-[#D9DED7] flex items-center justify-between text-xs text-slate-500">
            <span>
              Showing Page {pagination.page} of {pagination.totalPages} ({pagination.total} records)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                disabled={pagination.page <= 1}
                onClick={() => setPage(pagination.page - 1)}
                className="p-1.5 rounded-lg border border-[#D9DED7] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage(pagination.page + 1)}
                className="p-1.5 rounded-lg border border-[#D9DED7] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 5. Modals */}
      <DepositPaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => {
          setIsPaymentModalOpen(false);
          setPaymentModalDeposit(null);
        }}
        deposit={paymentModalDeposit}
        onSuccess={() => {
          loadDeposits();
        }}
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
        onSuccess={() => {
          loadDeposits();
        }}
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

