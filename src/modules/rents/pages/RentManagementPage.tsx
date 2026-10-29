import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Receipt,
  Plus,
  RefreshCw,
  Search,
  Calendar,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Sliders,
  Eye,
  FileCheck2,
  User,
  Bell,
  CreditCard,
  ShieldCheck,
  BellRing,
} from "lucide-react";
import type { Property } from "../../../types/property.types";
import type { PgResidentUser } from "../../../types/management.types";
import type {
  RentBill,
  RentBillStatus,
  RentBillQueryParams,
} from "../../../types/rent.types";
import { getPropertiesAPI } from "../../properties/propertyAPI";
import { getPgUsersAPI } from "../../pgAdmin/pgAdminAPI";
import { getRentBillsAPI } from "../rentsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";

import { GenerateBillsModal } from "../components/GenerateBillsModal";
import { BillDetailsModal } from "../components/BillDetailsModal";
import { AdjustChargesModal } from "../components/AdjustChargesModal";
import { RentRemindersTab } from "../components/RentRemindersTab";
import { RecordPaymentModal } from "../components/RecordPaymentModal";
import { ReceiptModal } from "../components/ReceiptModal";
import { CancelPaymentModal } from "../components/CancelPaymentModal";

export const RentManagementPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  // Active View Tab: 'bills' or 'reminders'
  const [activeTab, setActiveTab] = useState<"bills" | "reminders">(
    (searchParams.get("tab") as "bills" | "reminders") || "bills"
  );

  // Catalogs
  const [properties, setProperties] = useState<Property[]>([]);
  const [residents, setResidents] = useState<PgResidentUser[]>([]);

  // Bills Data
  const [bills, setBills] = useState<RentBill[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filters
  const currentMonthPeriod = useMemo(() => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    return `${year}-${month}`;
  }, []);

  const [selectedPropertyId, setSelectedPropertyId] = useState<string>(
    searchParams.get("propertyId") || ""
  );
  const [selectedUserId, setSelectedUserId] = useState<string>(
    searchParams.get("userId") || ""
  );
  const [monthPeriod, setMonthPeriod] = useState<string>(
    searchParams.get("monthPeriod") || currentMonthPeriod
  );
  const [statusFilter, setStatusFilter] = useState<RentBillStatus | "ALL">(
    (searchParams.get("status") as RentBillStatus | "ALL") || "ALL"
  );
  const [isOverdueOnly, setIsOverdueOnly] = useState<boolean>(
    searchParams.get("isOverdue") === "true"
  );
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Modals
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState<boolean>(false);
  const [selectedBillForDetails, setSelectedBillForDetails] = useState<RentBill | null>(null);
  const [selectedBillIdForDetails, setSelectedBillIdForDetails] = useState<string | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState<boolean>(false);

  const [selectedBillForAdjust, setSelectedBillForAdjust] = useState<RentBill | null>(null);
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState<boolean>(false);

  const [selectedBillForPayment, setSelectedBillForPayment] = useState<RentBill | null>(null);
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState<boolean>(false);

  const [selectedReceiptIdentifier, setSelectedReceiptIdentifier] = useState<string | null>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState<boolean>(false);

  const [cancelPaymentData, setCancelPaymentData] = useState<{
    paymentId: string;
    amount?: number;
    ref?: string;
    residentName?: string;
  } | null>(null);
  const [isCancelPaymentOpen, setIsCancelPaymentOpen] = useState<boolean>(false);

  // 1. Fetch properties and residents catalog on mount
  useEffect(() => {
    const fetchCatalogs = async () => {
      try {
        const [propsRes, usersRes] = await Promise.all([
          getPropertiesAPI(),
          getPgUsersAPI(),
        ]);
        if (propsRes.success && Array.isArray(propsRes.data)) {
          setProperties(propsRes.data);
        }
        if (usersRes.success && Array.isArray(usersRes.data)) {
          setResidents(usersRes.data);
        }
      } catch (err: unknown) {
        console.error("Failed to load catalog data:", err);
      }
    };
    fetchCatalogs();
  }, []);

  // 2. Load bills based on filters
  const loadBills = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const params: RentBillQueryParams = {
        propertyId: selectedPropertyId || undefined,
        userId: selectedUserId || undefined,
        monthPeriod: monthPeriod || undefined,
        status: statusFilter,
        isOverdue: isOverdueOnly ? true : undefined,
      };

      const res = await getRentBillsAPI(params);
      if (res.success && Array.isArray(res.data)) {
        setBills(res.data);
      } else {
        setBills([]);
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to load rent bills");
      setErrorMessage(msg);
      setBills([]);
    } finally {
      setIsLoading(false);
    }
  }, [selectedPropertyId, selectedUserId, monthPeriod, statusFilter, isOverdueOnly]);

  useEffect(() => {
    if (activeTab === "bills") {
      loadBills();
    }
  }, [loadBills, activeTab]);

  // Synchronize URL search parameters
  const updateUrlParams = (key: string, val: string) => {
    const newParams = new URLSearchParams(searchParams);
    if (val && val !== "ALL") {
      newParams.set(key, val);
    } else {
      newParams.delete(key);
    }
    setSearchParams(newParams, { replace: true });
  };

  // Filter bills client-side by search query (resident name, mobile, billNumber, roomNumber)
  const filteredBills = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return bills;

    return bills.filter((b) => {
      const resName =
        typeof b.userId === "object" && b.userId?.profile
          ? `${b.userId.profile.firstName || ""} ${b.userId.profile.lastName || ""}`.toLowerCase()
          : "";
      const mobile = typeof b.userId === "object" ? b.userId?.mobile?.toLowerCase() || "" : "";
      const billNum = b.billNumber ? b.billNumber.toLowerCase() : "";
      const roomNum = typeof b.roomId === "object" ? b.roomId?.roomNumber?.toLowerCase() || "" : "";
      const bedNum = typeof b.bedId === "object" ? b.bedId?.bedNumber?.toLowerCase() || "" : "";
      const propName = typeof b.propertyId === "object" ? b.propertyId?.name?.toLowerCase() || "" : "";

      return (
        resName.includes(q) ||
        mobile.includes(q) ||
        billNum.includes(q) ||
        roomNum.includes(q) ||
        bedNum.includes(q) ||
        propName.includes(q)
      );
    });
  }, [bills, searchQuery]);

  // Financial KPI Metrics
  const stats = useMemo(() => {
    let totalInvoiced = 0;
    let totalCollected = 0;
    let overdueCount = 0;

    for (const b of bills) {
      totalInvoiced += b.totalAmount || 0;
      totalCollected += b.paidAmount || 0;
      if (b.status === "OVERDUE" || b.isOverdue) {
        overdueCount += 1;
      }
    }

    const totalOutstanding = Math.max(0, totalInvoiced - totalCollected);
    const collectionRate =
      totalInvoiced > 0 ? Math.round((totalCollected / totalInvoiced) * 100) : 0;

    return {
      totalInvoiced,
      totalCollected,
      totalOutstanding,
      overdueCount,
      collectionRate,
      billsCount: bills.length,
    };
  }, [bills]);

  // Helper to compute countdown tag for dueDate
  const getDueDateCountdown = (
    dueDateStr?: string,
    status?: RentBillStatus,
    isOverdue?: boolean,
    overdueDays?: number,
  ) => {
    if (!dueDateStr) return null;
    const due = new Date(dueDateStr);
    if (isNaN(due.getTime())) return null;

    if (status === "PAID") {
      return {
        label: `Due ${due.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`,
        tone: "neutral" as const,
      };
    }

    const now = new Date();
    const dueMidnight = new Date(due.getFullYear(), due.getMonth(), due.getDate()).getTime();
    const nowMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const diffDays = Math.round((dueMidnight - nowMidnight) / (1000 * 60 * 60 * 24));

    if (diffDays < 0 || isOverdue || status === "OVERDUE") {
      const days = overdueDays && overdueDays > 0 ? overdueDays : Math.abs(diffDays) || 1;
      return {
        label: `${days}d overdue`,
        tone: "danger" as const,
      };
    } else if (diffDays === 0) {
      return {
        label: "Due today",
        tone: "warning" as const,
      };
    } else if (diffDays === 1) {
      return {
        label: "Due tomorrow",
        tone: "warning" as const,
      };
    } else {
      return {
        label: `Due in ${diffDays} days`,
        tone: "info" as const,
      };
    }
  };

  // Open Details Modal
  const handleOpenDetails = (bill: RentBill) => {
    setSelectedBillForDetails(bill);
    setSelectedBillIdForDetails(bill._id);
    setIsDetailsModalOpen(true);
  };

  const handleOpenDetailsById = (billId: string) => {
    const found = bills.find((b) => b._id === billId);
    setSelectedBillForDetails(found || null);
    setSelectedBillIdForDetails(billId);
    setIsDetailsModalOpen(true);
  };

  // Open Adjust Modal
  const handleOpenAdjust = (bill: RentBill) => {
    setSelectedBillForAdjust(bill);
    setIsAdjustModalOpen(true);
  };

  // Open Payment Modal
  const handleOpenRecordPayment = (bill: RentBill) => {
    setSelectedBillForPayment(bill);
    setIsRecordPaymentOpen(true);
  };

  // Open Receipt Modal
  const handleOpenReceipt = (identifier: string) => {
    setSelectedReceiptIdentifier(identifier);
    setIsReceiptModalOpen(true);
  };

  // Open Receipt for a given Bill
  const handleOpenReceiptForBill = (bill: RentBill) => {
    const lastPayment =
      bill.paymentHistory?.[bill.paymentHistory.length - 1] ||
      (bill.payments as any)?.[(bill.payments as any)?.length - 1];
    const receiptIdentifier =
      lastPayment?.receiptNumber ||
      lastPayment?.receiptId ||
      lastPayment?.paymentId ||
      lastPayment?._id ||
      bill.billNumber ||
      bill._id;
    handleOpenReceipt(receiptIdentifier);
  };

  // Open Cancel Payment Modal
  const handleOpenCancelPayment = (
    paymentId: string,
    amount?: number,
    ref?: string,
    resName?: string,
  ) => {
    setCancelPaymentData({
      paymentId,
      amount,
      ref,
      residentName: resName,
    });
    setIsCancelPaymentOpen(true);
  };

  // Quick Preset Period Selection
  const handleSetQuickPeriod = (period: string) => {
    setMonthPeriod(period);
    updateUrlParams("monthPeriod", period);
  };

  const getLastMonthPeriod = () => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    return `${year}-${month}`;
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E8E0D8] shadow-sm relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-full bg-gradient-to-l from-[#285F49]/10 to-transparent pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#F7EEE5] text-[#285F49] border border-[#E8E0D8] tracking-wider uppercase">
                Finance & Billing
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
              Rent & Invoices Management
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 max-w-2xl leading-relaxed">
              Track monthly rent bills, collection balances, overdue payments, late fee adjustments, and automated Bed Allocation billing terms.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/deposits"
              className="px-4 py-2.5 rounded-2xl border border-[#E8E0D8] bg-[#FAF7F2] hover:bg-[#F7EEE5] text-slate-700 hover:text-[#285F49] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
            >
              <ShieldCheck size={15} className="text-[#285F49]" />
              <span>Security Deposits</span>
            </a>

            <button
              onClick={() => {
                if (activeTab === "bills") loadBills();
              }}
              disabled={isLoading}
              className="px-4 py-2.5 rounded-2xl border border-[#E8E0D8] bg-white hover:bg-[#F7EEE5] text-slate-700 hover:text-[#285F49] text-xs font-semibold flex items-center gap-2 transition cursor-pointer shadow-2xs"
            >
              <RefreshCw size={15} className={isLoading ? "animate-spin text-[#285F49]" : ""} />
              Refresh
            </button>

            <button
              onClick={() => setIsGenerateModalOpen(true)}
              className="px-5 py-2.5 rounded-2xl bg-[#285F49] hover:bg-[#1e4837] text-white text-xs font-bold shadow-md shadow-[#285F49]/20 flex items-center gap-2 transition cursor-pointer"
            >
              <FileCheck2 size={16} />
              Generate Monthly Bills
            </button>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-2 mt-6 pt-6 border-t border-[#E8E0D8]">
          <button
            onClick={() => {
              setActiveTab("bills");
              updateUrlParams("tab", "bills");
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${activeTab === "bills"
                ? "bg-[#285F49] text-white shadow-sm"
                : "text-slate-600 hover:bg-[#F7EEE5] hover:text-[#285F49]"
              }`}
          >
            <Receipt size={15} />
            <span>Rent Invoices & Bills</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] ${activeTab === "bills" ? "bg-white/20 text-white" : "bg-[#FAF7F2] text-slate-700 border border-[#E8E0D8]"
                }`}
            >
              {bills.length}
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTab("reminders");
              updateUrlParams("tab", "reminders");
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${activeTab === "reminders"
                ? "bg-[#285F49] text-white shadow-sm"
                : "text-slate-600 hover:bg-[#F7EEE5] hover:text-[#285F49]"
              }`}
          >
            <Bell size={15} className={activeTab === "reminders" ? "text-[#F0D8C0]" : "text-[#285F49]"} />
            <span>Overdue Reminders Tracker</span>
            {stats.overdueCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-rose-500 text-white font-bold">
                {stats.overdueCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* KPI Stats Overview Cards (Visible on Bills Tab) */}
      {activeTab === "bills" && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-3xl border border-[#E8E0D8] shadow-sm space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Total Invoiced ({monthPeriod || "All Time"})
            </span>
            <p className="text-2xl font-black text-[#111827] tracking-tight">
              ₹{stats.totalInvoiced.toLocaleString()}
            </p>
            <p className="text-[11px] text-slate-500">{stats.billsCount} bills generated</p>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-[#E8E0D8] shadow-sm space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">
              Total Collected
            </span>
            <p className="text-2xl font-black text-emerald-600 tracking-tight">
              ₹{stats.totalCollected.toLocaleString()}
            </p>
            <p className="text-[11px] text-emerald-700 font-semibold">
              {stats.collectionRate}% collected
            </p>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-[#E8E0D8] shadow-sm space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#285F49]">
              Outstanding Dues
            </span>
            <p className="text-2xl font-black text-[#285F49] tracking-tight">
              ₹{stats.totalOutstanding.toLocaleString()}
            </p>
            <p className="text-[11px] text-slate-500">Pending or partial payments</p>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-[#E8E0D8] shadow-sm space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600">
              Overdue Invoices
            </span>
            <p className="text-2xl font-black text-rose-600 tracking-tight">
              {stats.overdueCount}
            </p>
            <p className="text-[11px] text-rose-700 font-semibold">
              {stats.overdueCount > 0 ? "Requires reminder dispatch" : "All cleared on time"}
            </p>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      {activeTab === "reminders" ? (
        <RentRemindersTab
          onOpenDetails={handleOpenDetailsById}
          onOpenAdjust={handleOpenAdjust}
        />
      ) : (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white p-5 rounded-3xl border border-[#E8E0D8] shadow-sm space-y-4">
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
              {/* Search Field */}
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-3 text-slate-400" size={16} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by resident name, mobile, bill #, room..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-[#E8E0D8] text-xs focus:outline-none focus:ring-2 focus:ring-[#285F49]/20 focus:border-[#285F49] bg-[#FAF7F2]"
                />
              </div>

              {/* Filters Flex */}
              <div className="flex flex-wrap items-center gap-2.5">
                {/* Property Filter */}
                <select
                  value={selectedPropertyId}
                  onChange={(e) => {
                    setSelectedPropertyId(e.target.value);
                    updateUrlParams("propertyId", e.target.value);
                  }}
                  className="px-3 py-2.5 rounded-2xl border border-[#E8E0D8] text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#285F49]/20 focus:border-[#285F49]"
                >
                  <option value="">All Properties</option>
                  {properties.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name}
                    </option>
                  ))}
                </select>

                {/* Resident Filter */}
                <select
                  value={selectedUserId}
                  onChange={(e) => {
                    setSelectedUserId(e.target.value);
                    updateUrlParams("userId", e.target.value);
                  }}
                  className="px-3 py-2.5 rounded-2xl border border-[#E8E0D8] text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#285F49]/20 focus:border-[#285F49]"
                >
                  <option value="">All Residents</option>
                  {residents.map((r) => {
                    const fullName = r.profile
                      ? `${r.profile.firstName} ${r.profile.lastName}`.trim()
                      : r.mobile;
                    return (
                      <option key={r._id} value={r._id}>
                        {fullName}
                      </option>
                    );
                  })}
                </select>

                {/* Status Filter */}
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    const val = e.target.value as RentBillStatus | "ALL";
                    setStatusFilter(val);
                    updateUrlParams("status", val);
                  }}
                  className="px-3 py-2.5 rounded-2xl border border-[#E8E0D8] text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#285F49]/20 focus:border-[#285F49]"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="PENDING">Pending</option>
                  <option value="PAID">Paid</option>
                  <option value="PARTIAL">Partial</option>
                  <option value="OVERDUE">Overdue</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>

                {/* Overdue Checkbox Toggle */}
                <label className="flex items-center gap-2 px-3 py-2.5 rounded-2xl border border-[#E8E0D8] bg-white text-xs font-semibold text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={isOverdueOnly}
                    onChange={(e) => {
                      setIsOverdueOnly(e.target.checked);
                      updateUrlParams("isOverdue", e.target.checked ? "true" : "");
                    }}
                    className="accent-[#285F49] rounded cursor-pointer"
                  />
                  <span>Overdue Only</span>
                </label>
              </div>
            </div>

            {/* Quick Period Selector Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E8E0D8] text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-500 uppercase tracking-wider text-[10px]">
                  Billing Period:
                </span>
                <input
                  type="month"
                  value={monthPeriod}
                  onChange={(e) => {
                    setMonthPeriod(e.target.value);
                    updateUrlParams("monthPeriod", e.target.value);
                  }}
                  className="px-2.5 py-1 rounded-xl border border-[#E8E0D8] text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-[#285F49]/20 focus:border-[#285F49]"
                />
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => handleSetQuickPeriod(currentMonthPeriod)}
                  className={`px-2.5 py-1 rounded-xl font-semibold transition cursor-pointer text-xs ${monthPeriod === currentMonthPeriod
                      ? "bg-[#285F49] text-white shadow-sm"
                      : "bg-[#FAF7F2] text-slate-700 hover:bg-[#F7EEE5] hover:text-[#285F49] border border-[#E8E0D8]"
                    }`}
                >
                  Current Month ({currentMonthPeriod})
                </button>
                <button
                  onClick={() => handleSetQuickPeriod(getLastMonthPeriod())}
                  className={`px-2.5 py-1 rounded-xl font-semibold transition cursor-pointer text-xs ${monthPeriod === getLastMonthPeriod()
                      ? "bg-[#285F49] text-white shadow-sm"
                      : "bg-[#FAF7F2] text-slate-700 hover:bg-[#F7EEE5] hover:text-[#285F49] border border-[#E8E0D8]"
                    }`}
                >
                  Last Month
                </button>
                <button
                  onClick={() => handleSetQuickPeriod("")}
                  className={`px-2.5 py-1 rounded-xl font-semibold transition cursor-pointer text-xs ${monthPeriod === ""
                      ? "bg-[#285F49] text-white shadow-sm"
                      : "bg-[#FAF7F2] text-slate-700 hover:bg-[#F7EEE5] hover:text-[#285F49] border border-[#E8E0D8]"
                    }`}
                >
                  All Months
                </button>
              </div>
            </div>
          </div>

          {errorMessage && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs flex items-center gap-2">
              <AlertTriangle size={18} className="text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Bills Data Table */}
          <div className="bg-white rounded-3xl border border-[#E8E0D8] shadow-sm overflow-hidden">
            {isLoading ? (
              <div className="py-20 text-center text-slate-400 space-y-3">
                <div className="w-8 h-8 border-3 border-[#285F49] border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-xs font-semibold">Fetching rent bills from server...</p>
              </div>
            ) : filteredBills.length === 0 ? (
              <div className="py-20 text-center p-8 space-y-4">
                <div className="w-16 h-16 rounded-full bg-[#F7EEE5] text-[#285F49] mx-auto flex items-center justify-center border border-[#E8E0D8]">
                  <Receipt size={30} />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[#111827]">No Rent Bills Found</h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    No rent bills match the selected period or filters. You can batch generate invoices for all occupied beds now.
                  </p>
                </div>
                <button
                  onClick={() => setIsGenerateModalOpen(true)}
                  className="px-5 py-2.5 rounded-xl bg-[#285F49] hover:bg-[#1e4837] text-white text-xs font-bold shadow-md shadow-[#285F49]/20 inline-flex items-center gap-2 cursor-pointer transition"
                >
                  <Plus size={16} /> Generate Monthly Rent Bills
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#FAF7F2] text-slate-500 font-bold uppercase tracking-wider border-b border-[#E8E0D8]">
                    <tr>
                      <th className="px-5 py-3.5">Bill / Period</th>
                      <th className="px-5 py-3.5">Resident</th>
                      <th className="px-5 py-3.5">Room & Bed</th>
                      <th className="px-5 py-3.5 text-right">Rent + Maint</th>
                      <th className="px-5 py-3.5 text-right">Adjustments</th>
                      <th className="px-5 py-3.5 text-right">Total (₹)</th>
                      <th className="px-5 py-3.5 text-right">Balance Due</th>
                      <th className="px-5 py-3.5 text-center">Status</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8E0D8] text-slate-700">
                    {filteredBills.map((b) => {
                      const residentFullName =
                        b.residentFullName ||
                        b.residentName ||
                        (typeof b.userId === "object" && b.userId?.fullName ? b.userId.fullName : null) ||
                        (typeof b.userId === "object" && b.userId?.name ? b.userId.name : null) ||
                        (typeof b.userId === "object" && b.userId?.profile
                          ? `${b.userId.profile.firstName || ""} ${b.userId.profile.lastName || ""}`.trim()
                          : "Resident");

                      const residentMobile =
                        typeof b.userId === "object" ? b.userId?.mobile : "—";

                      const profilePhoto =
                        typeof b.userId === "object" ? b.userId?.profile?.profilePhoto : undefined;

                      const rawJoiningDate =
                        typeof b.userId === "object" ? b.userId?.profile?.joiningDate : undefined;

                      const formattedJoiningDate = rawJoiningDate
                        ? new Date(rawJoiningDate).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                        : null;

                      const residentInitials =
                        residentFullName
                          .split(" ")
                          .map((part) => part[0])
                          .filter(Boolean)
                          .slice(0, 2)
                          .join("")
                          .toUpperCase() || "R";

                      const propertyName =
                        typeof b.propertyId === "object" ? b.propertyId?.name : "PG";
                      const roomNumber =
                        typeof b.roomId === "object" ? b.roomId?.roomNumber : "—";
                      const bedNumber =
                        typeof b.bedId === "object" ? b.bedId?.bedNumber : "—";

                      const netAdjustments =
                        (b.additionalCharges || 0) +
                        (b.lateFee || 0) -
                        (b.discountAmount || 0);

                      const balance =
                        b.balanceAmount ?? Math.max(0, b.totalAmount - (b.paidAmount || 0));

                      const dueDateCountdown = getDueDateCountdown(
                        b.dueDate,
                        b.status,
                        b.isOverdue,
                        b.overdueDays,
                      );

                      return (
                        <tr
                          key={b._id}
                          className="hover:bg-[#FAF7F2]/70 transition-colors group"
                        >
                          {/* Bill / Period + Due Date Countdown */}
                          <td className="px-5 py-4">
                            <span className="font-mono font-bold text-[#111827] block">
                              #{b.billNumber || b._id.slice(-6)}
                            </span>
                            <span className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                              <Calendar size={11} /> {b.monthPeriod}
                            </span>
                            {dueDateCountdown && (
                              <div className="mt-1">
                                <span
                                  className={`inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-md border ${dueDateCountdown.tone === "danger"
                                      ? "bg-rose-50 text-rose-700 border-rose-200"
                                      : dueDateCountdown.tone === "warning"
                                        ? "bg-amber-50 text-amber-800 border-amber-200"
                                        : dueDateCountdown.tone === "info"
                                          ? "bg-blue-50 text-blue-700 border-blue-200"
                                          : "bg-slate-50 text-slate-600 border-slate-200"
                                    }`}
                                >
                                  <Clock size={10} />
                                  {dueDateCountdown.label}
                                </span>
                              </div>
                            )}
                          </td>

                          {/* Resident with Avatar, Initials & Joining Date */}
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-[#F7EEE5] border border-[#E8E0D8] text-[#285F49] font-bold text-xs flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
                                {profilePhoto ? (
                                  <img
                                    src={profilePhoto}
                                    alt={residentFullName}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <span>{residentInitials}</span>
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="font-bold text-[#111827] truncate">
                                  {residentFullName}
                                </div>
                                <span className="text-[11px] text-slate-500 font-mono block">
                                  {residentMobile}
                                </span>
                                {formattedJoiningDate && (
                                  <span className="text-[10px] text-slate-400 block mt-0.5">
                                    Joined: {formattedJoiningDate}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Room & Bed */}
                          <td className="px-5 py-4">
                            <span className="font-semibold text-slate-800 block">
                              {propertyName}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              Rm {roomNumber} • Bed {bedNumber}
                            </span>
                          </td>

                          {/* Rent + Maint */}
                          <td className="px-5 py-4 text-right">
                            <span className="font-semibold text-[#111827]">
                              ₹{(b.baseRent + (b.maintenanceAmount || b.maintenanceFee || 0)).toLocaleString()}
                            </span>
                            <span className="block text-[10px] text-slate-400">
                              Base: ₹{b.baseRent.toLocaleString()}
                            </span>
                          </td>

                          {/* Adjustments */}
                          <td className="px-5 py-4 text-right">
                            {netAdjustments !== 0 ? (
                              <span
                                className={`font-semibold ${netAdjustments > 0 ? "text-amber-700" : "text-emerald-700"
                                  }`}
                              >
                                {netAdjustments > 0 ? "+" : ""}
                                ₹{netAdjustments.toLocaleString()}
                              </span>
                            ) : (
                              <span className="text-slate-400 font-mono">—</span>
                            )}
                            {(b.lateFee || 0) > 0 && (
                              <span className="block text-[10px] text-rose-600 font-semibold">
                                Late fee: +₹{b.lateFee}
                              </span>
                            )}
                          </td>

                          {/* Total Amount */}
                          <td className="px-5 py-4 text-right">
                            <span className="font-black text-[#111827] text-sm">
                              ₹{b.totalAmount.toLocaleString()}
                            </span>
                            <span className="block text-[10px] text-slate-400">
                              Paid: ₹{(b.paidAmount || 0).toLocaleString()}
                            </span>
                          </td>

                          {/* Balance Due (in RED if > 0) */}
                          <td className="px-5 py-4 text-right">
                            <span
                              className={`font-black text-sm ${balance > 0 ? "text-rose-600" : "text-emerald-700"
                                }`}
                            >
                              ₹{balance.toLocaleString()}
                            </span>
                            {balance > 0 ? (
                              <span className="block text-[10px] text-rose-600 font-bold">
                                Due
                              </span>
                            ) : (
                              <span className="block text-[10px] text-emerald-600 font-bold">
                                Settled
                              </span>
                            )}
                          </td>

                          {/* Status + Overdue Notified Indicator */}
                          <td className="px-5 py-4 text-center">
                            {b.status === "PAID" ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                                <CheckCircle2 size={11} /> PAID
                              </span>
                            ) : b.status === "OVERDUE" || b.isOverdue ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800">
                                <AlertTriangle size={11} /> OVERDUE
                              </span>
                            ) : b.status === "PARTIAL" ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800">
                                <Clock size={11} /> PARTIAL
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#F7EEE5] text-[#285F49] border border-[#E8E0D8]">
                                <Clock size={11} /> PENDING
                              </span>
                            )}

                            {/* Overdue Notified / OverdueNotifiedAt Indicator */}
                            {b.overdueNotified && (
                              <div
                                className="inline-flex items-center gap-1 mt-1 text-[10px] font-semibold text-purple-700 bg-purple-50 border border-purple-200 px-1.5 py-0.5 rounded-md"
                                title={
                                  b.overdueNotifiedAt
                                    ? `Overdue reminder sent: ${new Date(b.overdueNotifiedAt).toLocaleString()}`
                                    : "Overdue reminder sent"
                                }
                              >
                                <BellRing size={10} className="text-purple-600 shrink-0" />
                                <span>
                                  Notified
                                  {b.overdueNotifiedAt
                                    ? ` ${new Date(b.overdueNotifiedAt).toLocaleDateString("en-IN", {
                                      day: "numeric",
                                      month: "short",
                                    })}`
                                    : ""}
                                </span>
                              </div>
                            )}
                          </td>

                          {/* Actions */}
                          <td className="px-5 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {balance > 0 && (
                                <button
                                  onClick={() => handleOpenRecordPayment(b)}
                                  className="p-1.5 rounded-lg hover:bg-[#F7EEE5] text-slate-600 hover:text-[#285F49] transition cursor-pointer"
                                  title="Record Payment"
                                >
                                  <CreditCard size={16} />
                                </button>
                              )}
                              {(b.paidAmount > 0 || b.status === "PAID") && (
                                <button
                                  onClick={() => handleOpenReceiptForBill(b)}
                                  className="p-1.5 rounded-lg hover:bg-[#F7EEE5] text-[#285F49] transition cursor-pointer"
                                  title="View & Download Payment Receipt"
                                >
                                  <FileCheck2 size={16} />
                                </button>
                              )}
                              <button
                                onClick={() => handleOpenDetails(b)}
                                className="p-1.5 rounded-lg hover:bg-[#F7EEE5] text-slate-600 hover:text-[#285F49] transition cursor-pointer"
                                title="View Bill Record"
                              >
                                <Eye size={16} />
                              </button>
                              <button
                                onClick={() => handleOpenAdjust(b)}
                                className="p-1.5 rounded-lg hover:bg-[#F7EEE5] text-slate-600 hover:text-[#285F49] transition cursor-pointer"
                                title="Adjust Charges & Late Fees"
                              >
                                <Sliders size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modals */}
      <GenerateBillsModal
        isOpen={isGenerateModalOpen}
        onClose={() => setIsGenerateModalOpen(false)}
        onSuccess={loadBills}
        properties={properties}
        residents={residents}
        defaultMonthPeriod={monthPeriod || currentMonthPeriod}
      />

      <BillDetailsModal
        isOpen={isDetailsModalOpen}
        onClose={() => {
          setIsDetailsModalOpen(false);
          setSelectedBillForDetails(null);
          setSelectedBillIdForDetails(null);
        }}
        billId={selectedBillIdForDetails}
        initialBill={selectedBillForDetails}
        onOpenAdjustModal={(bill: RentBill) => {
          setIsDetailsModalOpen(false);
          handleOpenAdjust(bill);
        }}
        onOpenRecordPayment={(bill: RentBill) => {
          setIsDetailsModalOpen(false);
          handleOpenRecordPayment(bill);
        }}
        onOpenReceiptModal={(identifier: string) => {
          handleOpenReceipt(identifier);
        }}
        onOpenCancelPayment={(paymentId: string, amount: number, ref?: string) => {
          handleOpenCancelPayment(paymentId, amount, ref);
        }}
      />

      <AdjustChargesModal
        isOpen={isAdjustModalOpen}
        onClose={() => {
          setIsAdjustModalOpen(false);
          setSelectedBillForAdjust(null);
        }}
        onSuccess={(_updatedBill) => {
          loadBills();
        }}
        bill={selectedBillForAdjust}
      />

      <RecordPaymentModal
        isOpen={isRecordPaymentOpen}
        onClose={() => {
          setIsRecordPaymentOpen(false);
          setSelectedBillForPayment(null);
        }}
        onSuccess={() => {
          loadBills();
        }}
        bill={selectedBillForPayment}
        onViewReceipt={(identifier) => {
          handleOpenReceipt(identifier);
        }}
      />

      <ReceiptModal
        isOpen={isReceiptModalOpen}
        onClose={() => {
          setIsReceiptModalOpen(false);
          setSelectedReceiptIdentifier(null);
        }}
        identifier={selectedReceiptIdentifier}
        onOpenCancelModal={(paymentId, amount, ref) => {
          handleOpenCancelPayment(paymentId, amount, ref);
        }}
      />

      <CancelPaymentModal
        isOpen={isCancelPaymentOpen}
        onClose={() => {
          setIsCancelPaymentOpen(false);
          setCancelPaymentData(null);
        }}
        onSuccess={() => {
          loadBills();
        }}
        paymentId={cancelPaymentData?.paymentId || null}
        amount={cancelPaymentData?.amount}
        referenceNumber={cancelPaymentData?.ref}
        residentName={cancelPaymentData?.residentName}
      />
    </div>
  );
};

export default RentManagementPage;
