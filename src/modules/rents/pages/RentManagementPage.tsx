import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Receipt,
  Plus,
  Search,
  Calendar,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Sliders,
  Eye,
  FileCheck2,
  Bell,
  CreditCard,
  BellRing,
  X,
  ChevronDown,
  ChevronUp,
  Filter,
  Loader2,
  Users,
  History,
  MoreVertical,
} from "lucide-react";
import type { Property } from "../../../types/property.types";
import type { PgResidentUser } from "../../../types/management.types";
import type {
  RentBill,
  RentBillStatus,
  RentBillQueryParams,
  RentReceipt,
  ResidentGroupedDues,
} from "../../../types/rent.types";
import { useActiveProperty } from "../../../utils/useActiveProperty";
import { getPropertiesAPI } from "../../properties/propertyAPI";
import { getPgUsersAPI } from "../../pgAdmin/pgAdminAPI";
import { getRentBillsAPI, getRentRemindersAPI } from "../rentsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showErrorAlert } from "../../../lib/sweetalert";
import { formatDueDate } from "../../../utils/dateUtils";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";
import {
  getDueDateCountdown,
  getLastMonthPeriod,
  resolveBillReceiptInfo,
} from "../utils/rentHelpers";

import { GenerateBillsModal } from "../components/GenerateBillsModal";
import { BillDetailsModal } from "../components/BillDetailsModal";
import { AdjustChargesModal } from "../components/AdjustChargesModal";
import { RentRemindersTab } from "../components/RentRemindersTab";
import { RecordPaymentModal } from "../components/RecordPaymentModal";
import { ReceiptModal } from "../components/ReceiptModal";
import { CancelPaymentModal } from "../components/CancelPaymentModal";
import { ResidentDuesTab } from "../components/ResidentDuesTab";
import { PaymentHistoryTab } from "../components/PaymentHistoryTab";
import { ResidentPayModal } from "../components/ResidentPayModal";
import {
  RentBillStatusBadge,
  formatMonthPeriodLabel,
  getRentBillSortRank,
} from "../components/RentBillStatusBadge";

type RentTab = "bills" | "by-resident" | "payments" | "reminders";

export const RentManagementPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const rawTab = searchParams.get("tab") as RentTab | null;
  const [activeTab, setActiveTab] = useState<RentTab>(
    rawTab && ["bills", "by-resident", "payments", "reminders"].includes(rawTab)
      ? rawTab
      : "bills",
  );
  const [refreshTick, setRefreshTick] = useState<number>(0);
  const [overdueRemindersList, setOverdueRemindersList] = useState<
    Array<{ property?: { _id?: string } }>
  >([]);

  const [properties, setProperties] = useState<Property[]>([]);
  const [residents, setResidents] = useState<PgResidentUser[]>([]);

  const [bills, setBills] = useState<RentBill[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const currentMonthPeriod = useMemo(() => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    return `${year}-${month}`;
  }, []);

  const {
    activePropertyId: selectedPropertyId,
    setActivePropertyId: setSelectedPropertyId,
  } = useActiveProperty();

  const initialUrlPropertyId = searchParams.get("propertyId") || "";
  useEffect(() => {
    if (initialUrlPropertyId && initialUrlPropertyId !== selectedPropertyId) {
      setSelectedPropertyId(initialUrlPropertyId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialUrlPropertyId]);

  const [selectedUserId, setSelectedUserId] = useState<string>(
    searchParams.get("userId") || "",
  );
  const isRecordPaymentAction =
    searchParams.get("action") === "record-payment" ||
    searchParams.get("recordPayment") === "true";
  const [monthPeriod, setMonthPeriod] = useState<string>(
    searchParams.get("monthPeriod") ??
      (isRecordPaymentAction ? "" : currentMonthPeriod),
  );
  const [statusFilter, setStatusFilter] = useState<RentBillStatus | "ALL">(
    (searchParams.get("status") as RentBillStatus | "ALL") || "ALL",
  );
  const [isOverdueOnly, setIsOverdueOnly] = useState<boolean>(
    searchParams.get("isOverdue") === "true",
  );
  const [unpaidOnly, setUnpaidOnly] = useState<boolean>(
    searchParams.get("unpaidOnly") === "true",
  );
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showMoreFilters, setShowMoreFilters] = useState<boolean>(false);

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

  // Modals
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [selectedResidentForPay, setSelectedResidentForPay] =
    useState<ResidentGroupedDues | null>(null);
  const [isResidentPayOpen, setIsResidentPayOpen] = useState(false);
  const [selectedBillForDetails, setSelectedBillForDetails] =
    useState<RentBill | null>(null);
  const [selectedBillIdForDetails, setSelectedBillIdForDetails] = useState<
    string | null
  >(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);

  const [selectedBillForAdjust, setSelectedBillForAdjust] =
    useState<RentBill | null>(null);
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);

  const [selectedBillForPayment, setSelectedBillForPayment] =
    useState<RentBill | null>(null);
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState(false);

  const [selectedReceiptIdentifier, setSelectedReceiptIdentifier] = useState<
    string | null
  >(null);
  const [selectedInitialReceipt, setSelectedInitialReceipt] =
    useState<RentReceipt | null>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);

  const [loadingReceiptBillId, setLoadingReceiptBillId] = useState<
    string | null
  >(null);
  const autoOpenedPaymentRef = useRef<string | null>(null);

  const [cancelPaymentData, setCancelPaymentData] = useState<{
    paymentId: string;
    amount?: number;
    ref?: string;
    residentName?: string;
  } | null>(null);
  const [isCancelPaymentOpen, setIsCancelPaymentOpen] = useState(false);

  // Fetch catalogs once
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
        unpaidOnly: unpaidOnly ? true : undefined,
      };
      const res = await getRentBillsAPI(params);
      if (res.success && Array.isArray(res.data)) {
        setBills(res.data);
      } else {
        setBills([]);
      }
    } catch (err: unknown) {
      setErrorMessage(
        extractApiErrorMessage(err, "Failed to load rent bills"),
      );
      setBills([]);
    } finally {
      setIsLoading(false);
    }
  }, [
    selectedPropertyId,
    selectedUserId,
    monthPeriod,
    statusFilter,
    isOverdueOnly,
    unpaidOnly,
  ]);

  useEffect(() => {
    if (activeTab === "bills") {
      loadBills();
    }
  }, [loadBills, activeTab]);

  // True overdue count independent of Bills filters
  useEffect(() => {
    let isMounted = true;
    const fetchOverdueCount = async () => {
      try {
        const res = await getRentRemindersAPI();
        if (isMounted && res.success && Array.isArray(res.data)) {
          setOverdueRemindersList(res.data);
        }
      } catch {
        // Non-blocking badge fetch
      }
    };
    fetchOverdueCount();
    return () => {
      isMounted = false;
    };
  }, [refreshTick]);

  const realOverdueCount = useMemo(() => {
    if (!selectedPropertyId) return overdueRemindersList.length;
    return overdueRemindersList.filter((item) => {
      const propId = item.property?._id;
      return !propId || propId === selectedPropertyId;
    }).length;
  }, [overdueRemindersList, selectedPropertyId]);

  // Auto-open Record Payment modal on URL redirect
  useEffect(() => {
    const action = searchParams.get("action");
    const isRecordAction =
      action === "record-payment" ||
      searchParams.get("recordPayment") === "true";
    const currentTargetUser = searchParams.get("userId") || "any";

    if (
      isRecordAction &&
      bills.length > 0 &&
      autoOpenedPaymentRef.current !== currentTargetUser
    ) {
      const billToPay =
        bills.find((b) => {
          const bal =
            b.balanceAmount ??
            b.outstandingAmount ??
            Math.max(0, b.totalAmount - (b.paidAmount || 0));
          return bal > 0;
        }) || bills[0];

      if (billToPay) {
        autoOpenedPaymentRef.current = currentTargetUser;
        setSelectedBillForPayment(billToPay);
        setIsRecordPaymentOpen(true);
      }
    }
  }, [bills, searchParams]);

  const updateUrlParams = (key: string, val: string) => {
    const newParams = new URLSearchParams(searchParams);
    if (val && val !== "ALL") {
      newParams.set(key, val);
    } else {
      newParams.delete(key);
    }
    setSearchParams(newParams, { replace: true });
  };

  const filteredBills = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const list = !q
      ? [...bills]
      : bills.filter((b) => {
          const resName =
            typeof b.userId === "object" && b.userId?.profile
              ? `${b.userId.profile.firstName || ""} ${b.userId.profile.lastName || ""}`.toLowerCase()
              : (b.residentFullName || b.residentName || "").toLowerCase();
          const mobile =
            typeof b.userId === "object"
              ? b.userId?.mobile?.toLowerCase() || ""
              : "";
          const billNum = b.billNumber ? b.billNumber.toLowerCase() : "";
          const roomNum =
            typeof b.roomId === "object"
              ? b.roomId?.roomNumber?.toLowerCase() || ""
              : "";
          const bedNum =
            typeof b.bedId === "object"
              ? b.bedId?.bedNumber?.toLowerCase() || ""
              : "";
          const propName =
            typeof b.propertyId === "object"
              ? b.propertyId?.name?.toLowerCase() || ""
              : "";

          return (
            resName.includes(q) ||
            mobile.includes(q) ||
            billNum.includes(q) ||
            roomNum.includes(q) ||
            bedNum.includes(q) ||
            propName.includes(q)
          );
        });

    return list.sort((a, b) => {
      const balA =
        a.balanceAmount ??
        a.outstandingAmount ??
        Math.max(0, (a.totalAmount || 0) - (a.paidAmount || 0));
      const balB =
        b.balanceAmount ??
        b.outstandingAmount ??
        Math.max(0, (b.totalAmount || 0) - (b.paidAmount || 0));
      const rankDiff =
        getRentBillSortRank(a.status, a.isOverdue, balA) -
        getRentBillSortRank(b.status, b.isOverdue, balB);
      if (rankDiff !== 0) return rankDiff;
      return balB - balA;
    });
  }, [bills, searchQuery]);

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
      totalInvoiced > 0
        ? Math.round((totalCollected / totalInvoiced) * 100)
        : 0;

    return {
      totalInvoiced,
      totalCollected,
      totalOutstanding,
      overdueCount,
      collectionRate,
      billsCount: bills.length,
    };
  }, [bills]);

  const hasActiveLocalFilters = Boolean(
    searchQuery.trim() ||
      selectedUserId ||
      statusFilter !== "ALL" ||
      isOverdueOnly ||
      unpaidOnly ||
      monthPeriod !== currentMonthPeriod,
  );

  // Never clears global PG Switcher (selectedPropertyId)
  const handleResetFilters = () => {
    setSelectedUserId("");
    setStatusFilter("ALL");
    setIsOverdueOnly(false);
    setUnpaidOnly(false);
    setSearchQuery("");
    setMonthPeriod(currentMonthPeriod);
    const nextParams = new URLSearchParams({
      tab: activeTab,
      monthPeriod: currentMonthPeriod,
    });
    if (selectedPropertyId) {
      nextParams.set("propertyId", selectedPropertyId);
    }
    setSearchParams(nextParams, { replace: true });
  };

  const handleOpenDetails = (bill: RentBill) => {
    setSelectedBillForDetails(bill);
    setSelectedBillIdForDetails(bill._id);
    setIsDetailsModalOpen(true);
  };

  const handleOpenDetailsById = (billId: string, fallbackBill?: RentBill) => {
    const found =
      (billId ? bills.find((b) => b._id === billId) : null) ||
      fallbackBill ||
      null;
    setSelectedBillForDetails(found);
    setSelectedBillIdForDetails(billId || found?._id || null);
    setIsDetailsModalOpen(true);
  };

  const handleOpenAdjust = (bill: RentBill) => {
    setSelectedBillForAdjust(bill);
    setIsAdjustModalOpen(true);
  };

  const handleOpenRecordPayment = (bill: RentBill) => {
    setSelectedBillForPayment(bill);
    setIsRecordPaymentOpen(true);
  };

  const handleOpenReceipt = (
    identifier: string,
    initialReceipt?: RentReceipt | null,
  ) => {
    setSelectedReceiptIdentifier(identifier);
    setSelectedInitialReceipt(initialReceipt || null);
    setIsReceiptModalOpen(true);
  };

  const handleOpenReceiptForBill = async (bill: RentBill) => {
    setLoadingReceiptBillId(bill._id);
    try {
      const resolved = await resolveBillReceiptInfo(bill);
      if (!resolved || !resolved.identifier) {
        showErrorAlert(
          "No Receipt Found",
          "No payment transactions have been recorded for this invoice yet. A receipt is generated once a payment is collected via 'Collect'.",
        );
        return;
      }
      handleOpenReceipt(resolved.identifier, resolved.receipt);
    } catch (err: unknown) {
      showErrorAlert(
        "Failed to Load Receipt",
        extractApiErrorMessage(err, "Unable to load payment receipt."),
      );
    } finally {
      setLoadingReceiptBillId(null);
    }
  };

  const handleOpenCancelPayment = (
    paymentId: string,
    amount?: number,
    ref?: string,
    resName?: string,
  ) => {
    setCancelPaymentData({ paymentId, amount, ref, residentName: resName });
    setIsCancelPaymentOpen(true);
  };

  const handleSetQuickPeriod = (period: string) => {
    setMonthPeriod(period);
    updateUrlParams("monthPeriod", period);
  };

  const lastMonthPeriod = useMemo(() => getLastMonthPeriod(), []);

  const renderBillRowMenu = (
    bill: RentBill,
    openUpward: boolean,
  ) => {
    const hasPaid = (bill.paidAmount || 0) > 0;
    return (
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
            handleOpenDetails(bill);
          }}
          className="w-full px-3 py-2 font-medium text-[#17251D] hover:bg-[#F4F7F5] flex items-center gap-2 transition cursor-pointer"
        >
          <Eye size={13} className="text-[#5C6B62]" />
          <span>View Details</span>
        </button>

        {hasPaid && (
          <button
            type="button"
            role="menuitem"
            disabled={loadingReceiptBillId === bill._id}
            onClick={() => {
              setOpenMenuKey(null);
              handleOpenReceiptForBill(bill);
            }}
            className="w-full px-3 py-2 font-medium text-[#164E35] hover:bg-[#EEF5F0] disabled:opacity-50 flex items-center gap-2 transition cursor-pointer"
          >
            {loadingReceiptBillId === bill._id ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <FileCheck2 size={13} />
            )}
            <span>Receipt</span>
          </button>
        )}

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            setOpenMenuKey(null);
            handleOpenAdjust(bill);
          }}
          className="w-full px-3 py-2 font-medium text-[#17251D] hover:bg-[#F4F7F5] flex items-center gap-2 transition cursor-pointer"
        >
          <Sliders size={13} className="text-[#5C6B62]" />
          <span>Adjust Charges</span>
        </button>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto space-y-4">
      {/* 1. Compact Borderless Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#164E35] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Receipt size={20} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-extrabold text-[#17251D] tracking-tight leading-tight">
                Rent &amp; Collections
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-[#EEF5F0] text-[#164E35] border border-[#CBEAD6]">
                {monthPeriod
                  ? formatMonthPeriodLabel(monthPeriod)
                  : "All Months"}
              </span>
            </div>
            <p className="text-xs text-[#5C6B62] truncate">
              Track dues, collect payments, and share receipts
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsGenerateModalOpen(true)}
          title="Monthly bills auto-generate on each bed's due day. Use this to generate any missing bills."
          className="h-10 px-4 rounded-xl bg-[#164E35] hover:bg-[#103A27] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm shadow-[#164E35]/20 transition cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <Plus size={15} />
          <span>Generate Missing Bills</span>
        </button>
      </header>

      {/* 2. Clean Navigation Tabs */}
      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white border border-[#DCE5DF] shadow-[0_1px_2px_rgba(23,37,29,0.03)] overflow-x-auto max-w-full">
        <button
          type="button"
          onClick={() => {
            setActiveTab("bills");
            updateUrlParams("tab", "bills");
          }}
          className={`h-9 px-3 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
            activeTab === "bills"
              ? "bg-[#164E35] text-white shadow-2xs"
              : "text-[#5C6B62] hover:text-[#17251D] hover:bg-[#F4F7F5]"
          }`}
        >
          <Receipt size={13} />
          <span>Monthly Bills</span>
          <span
            className={`px-1.5 py-px rounded-full text-[10px] tabular-nums ${
              activeTab === "bills"
                ? "bg-white/20 text-white"
                : "bg-[#F4F7F5] text-[#5C6B62] border border-[#DCE5DF]"
            }`}
          >
            {bills.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("by-resident");
            updateUrlParams("tab", "by-resident");
          }}
          className={`h-9 px-3 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
            activeTab === "by-resident"
              ? "bg-[#164E35] text-white shadow-2xs"
              : "text-[#5C6B62] hover:text-[#17251D] hover:bg-[#F4F7F5]"
          }`}
        >
          <Users size={13} />
          <span>Total Dues</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("payments");
            updateUrlParams("tab", "payments");
          }}
          className={`h-9 px-3 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
            activeTab === "payments"
              ? "bg-[#164E35] text-white shadow-2xs"
              : "text-[#5C6B62] hover:text-[#17251D] hover:bg-[#F4F7F5]"
          }`}
        >
          <History size={13} />
          <span>Payments &amp; Receipts</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("reminders");
            updateUrlParams("tab", "reminders");
          }}
          className={`h-9 px-3 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
            activeTab === "reminders"
              ? "bg-[#164E35] text-white shadow-2xs"
              : "text-[#5C6B62] hover:text-[#17251D] hover:bg-[#F4F7F5]"
          }`}
        >
          <Bell size={13} />
          <span>Overdue Follow-up</span>
          {realOverdueCount > 0 && (
            <span className="px-1.5 py-px rounded-full text-[10px] bg-rose-600 text-white font-bold tabular-nums">
              {realOverdueCount}
            </span>
          )}
        </button>
      </div>

      {/* 3. Tab Content */}
      {activeTab === "reminders" ? (
        <RentRemindersTab
          onOpenDetails={handleOpenDetailsById}
          onOpenAdjust={handleOpenAdjust}
          onOpenRecordPayment={handleOpenRecordPayment}
          selectedPropertyId={selectedPropertyId}
          refreshTrigger={refreshTick}
        />
      ) : activeTab === "by-resident" ? (
        <ResidentDuesTab
          selectedPropertyId={selectedPropertyId}
          onOpenResidentPay={(residentDues) => {
            setSelectedResidentForPay(residentDues);
            setIsResidentPayOpen(true);
          }}
          onOpenBillDetails={handleOpenDetails}
          onOpenBillAdjust={handleOpenAdjust}
          onOpenBillPay={handleOpenRecordPayment}
          refreshTrigger={refreshTick}
        />
      ) : activeTab === "payments" ? (
        <PaymentHistoryTab
          residents={residents}
          selectedPropertyId={selectedPropertyId}
          onViewReceipt={(identifier) => handleOpenReceipt(identifier)}
          onReversePayment={(paymentId, amount, ref, residentName) =>
            handleOpenCancelPayment(paymentId, amount, ref, residentName)
          }
          refreshTrigger={refreshTick}
        />
      ) : (
        <div className="space-y-4">
          {/* Collection Progress Strip + 4 Clickable KPI Cards */}
          <div className="space-y-3">
            {stats.totalInvoiced > 0 && (
              <div className="bg-white rounded-2xl border border-[#DCE5DF] px-4 py-3 shadow-[0_1px_2px_rgba(23,37,29,0.03)]">
                <div className="flex items-center justify-between gap-2 text-xs mb-2 flex-wrap">
                  <span className="font-bold text-[#17251D] tabular-nums">
                    ₹{stats.totalCollected.toLocaleString("en-IN")}{" "}
                    <span className="font-medium text-[#5C6B62]">
                      collected of ₹
                      {stats.totalInvoiced.toLocaleString("en-IN")}
                    </span>
                  </span>
                  <span className="font-bold text-[#164E35] tabular-nums">
                    {stats.collectionRate}% collected
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#E3EAE5] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#164E35] transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.max(0, stats.collectionRate))}%`,
                    }}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <button
                type="button"
                onClick={() => {
                  setStatusFilter("ALL");
                  setIsOverdueOnly(false);
                  setUnpaidOnly(false);
                  updateUrlParams("status", "ALL");
                  updateUrlParams("isOverdue", "");
                  updateUrlParams("unpaidOnly", "");
                }}
                className={`text-left p-4 rounded-2xl border transition cursor-pointer shadow-[0_1px_2px_rgba(23,37,29,0.03)] ${
                  statusFilter === "ALL" && !isOverdueOnly && !unpaidOnly
                    ? "bg-[#F4F7F5] border-[#164E35] ring-1 ring-[#164E35]/20"
                    : "bg-white border-[#DCE5DF] hover:border-[#28513D]/40"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#5C6B62]">
                    Total Billed
                  </span>
                  <Receipt size={14} className="text-[#6B7A71]" />
                </div>
                <p className="text-xl font-black text-[#17251D] tracking-tight mt-1 tabular-nums">
                  ₹{stats.totalInvoiced.toLocaleString("en-IN")}
                </p>
                <p className="text-[11px] text-[#6B7A71] mt-0.5 tabular-nums">
                  {stats.billsCount} bill(s)
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setStatusFilter("PAID");
                  setIsOverdueOnly(false);
                  setUnpaidOnly(false);
                  updateUrlParams("status", "PAID");
                  updateUrlParams("isOverdue", "");
                  updateUrlParams("unpaidOnly", "");
                }}
                className={`text-left p-4 rounded-2xl border transition cursor-pointer shadow-[0_1px_2px_rgba(23,37,29,0.03)] ${
                  statusFilter === "PAID"
                    ? "bg-[#E9F8EE] border-[#164E35] ring-1 ring-[#164E35]/20"
                    : "bg-[#F2FBF5] border-[#CBEAD6] hover:border-[#164E35]/40"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#1E6042]">
                    Collected
                  </span>
                  <CheckCircle2 size={14} className="text-[#164E35]" />
                </div>
                <p className="text-xl font-black text-[#164E35] tracking-tight mt-1 tabular-nums">
                  ₹{stats.totalCollected.toLocaleString("en-IN")}
                </p>
                <p className="text-[11px] text-[#2F6A4A] font-medium mt-0.5 tabular-nums">
                  {stats.collectionRate}% collected
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setStatusFilter("ALL");
                  setIsOverdueOnly(false);
                  setUnpaidOnly(true);
                  updateUrlParams("status", "ALL");
                  updateUrlParams("isOverdue", "");
                  updateUrlParams("unpaidOnly", "true");
                }}
                className={`text-left p-4 rounded-2xl border transition cursor-pointer shadow-[0_1px_2px_rgba(23,37,29,0.03)] ${
                  unpaidOnly && !isOverdueOnly
                    ? "bg-amber-50 border-amber-400 ring-1 ring-amber-400/30"
                    : "bg-white border-[#DCE5DF] hover:border-amber-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-semibold uppercase tracking-wider text-amber-800">
                    Unpaid Dues
                  </span>
                  <Clock size={14} className="text-amber-600" />
                </div>
                <p className="text-xl font-black text-amber-900 tracking-tight mt-1 tabular-nums">
                  ₹{stats.totalOutstanding.toLocaleString("en-IN")}
                </p>
                <p className="text-[11px] text-amber-700 font-medium mt-0.5">
                  Pending, partial &amp; overdue
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsOverdueOnly(true);
                  setStatusFilter("OVERDUE");
                  setUnpaidOnly(false);
                  updateUrlParams("isOverdue", "true");
                  updateUrlParams("status", "OVERDUE");
                  updateUrlParams("unpaidOnly", "");
                }}
                className={`text-left p-4 rounded-2xl border transition cursor-pointer shadow-[0_1px_2px_rgba(23,37,29,0.03)] ${
                  isOverdueOnly || statusFilter === "OVERDUE"
                    ? "bg-rose-50 border-rose-400 ring-1 ring-rose-400/30"
                    : "bg-white border-[#DCE5DF] hover:border-rose-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-[10.5px] font-semibold uppercase tracking-wider ${
                      stats.overdueCount > 0
                        ? "text-rose-700"
                        : "text-[#1E6042]"
                    }`}
                  >
                    Overdue Bills
                  </span>
                  <AlertTriangle
                    size={14}
                    className={
                      stats.overdueCount > 0
                        ? "text-rose-600"
                        : "text-[#164E35]"
                    }
                  />
                </div>
                <p
                  className={`text-xl font-black tracking-tight mt-1 tabular-nums ${
                    stats.overdueCount > 0 ? "text-rose-700" : "text-[#17251D]"
                  }`}
                >
                  {stats.overdueCount}
                </p>
                <p
                  className={`text-[11px] font-medium mt-0.5 ${
                    stats.overdueCount > 0 ? "text-rose-700" : "text-[#2F6A4A]"
                  }`}
                >
                  {stats.overdueCount > 0
                    ? "Needs follow-up"
                    : "All clear on schedule"}
                </p>
              </button>
            </div>
          </div>

          {/* Unified Compact Toolbar with Visible Period Shortcuts */}
          <div className="bg-white p-3 rounded-2xl border border-[#DCE5DF] shadow-[0_1px_2px_rgba(23,37,29,0.03)] space-y-2.5">
            <div className="flex flex-col xl:flex-row xl:items-center gap-2.5">
              {/* Search */}
              <div className="relative flex-1 min-w-0">
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7C8A81] pointer-events-none"
                  size={14}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search resident, mobile, invoice #, room..."
                  className="w-full h-9 pl-8.5 pr-8 rounded-xl border border-[#DCE5DF] text-xs font-medium text-[#17251D] bg-[#F8FAF8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] transition"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              {/* Status Select + Month Controls + Resident Filter Toggle */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {/* Status Dropdown (custom chevron) */}
                <div className="relative w-32">
                  <select
                    aria-label="Filter by Bill Status"
                    value={statusFilter}
                    onChange={(e) => {
                      const val = e.target.value as RentBillStatus | "ALL";
                      setStatusFilter(val);
                      if (val === "OVERDUE") {
                        setIsOverdueOnly(true);
                        updateUrlParams("isOverdue", "true");
                      } else {
                        setIsOverdueOnly(false);
                        updateUrlParams("isOverdue", "");
                      }
                      updateUrlParams("status", val);
                    }}
                    className="w-full h-9 appearance-none pl-3 pr-8 rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] hover:bg-white text-xs font-semibold text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] cursor-pointer transition"
                  >
                    <option value="ALL">All Status</option>
                    <option value="PENDING">Pending</option>
                    <option value="PARTIAL">Partial</option>
                    <option value="PAID">Paid</option>
                    <option value="OVERDUE">Overdue</option>
                  </select>
                  <ChevronDown
                    size={14}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7A71] pointer-events-none"
                  />
                </div>

                {/* Visible Period Shortcuts */}
                <div className="flex items-center gap-0.5 bg-[#F4F7F5] p-0.5 rounded-xl border border-[#DCE5DF] h-9">
                  {[
                    { value: currentMonthPeriod, label: "Current" },
                    { value: lastMonthPeriod, label: "Last" },
                    { value: "", label: "All" },
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => handleSetQuickPeriod(item.value)}
                      className={`h-full px-2.5 rounded-lg text-[11px] font-bold transition cursor-pointer whitespace-nowrap ${
                        monthPeriod === item.value
                          ? "bg-white text-[#164E35] border border-[#DCE5DF] shadow-2xs"
                          : "text-[#5C6B62] hover:text-[#17251D]"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                {/* Month Input */}
                <div className="flex items-center bg-[#F8FAF8] border border-[#DCE5DF] rounded-xl h-9 px-2.5 gap-1.5">
                  <Calendar size={13} className="text-[#164E35] shrink-0" />
                  <input
                    type="month"
                    value={monthPeriod}
                    onChange={(e) => {
                      setMonthPeriod(e.target.value);
                      updateUrlParams("monthPeriod", e.target.value);
                    }}
                    className="bg-transparent text-xs font-semibold text-[#17251D] focus:outline-none cursor-pointer"
                    aria-label="Filter by Billing Month"
                  />
                </div>

                {/* Resident Filter Toggle (no duplicate Property filter) */}
                <button
                  type="button"
                  onClick={() => setShowMoreFilters((prev) => !prev)}
                  className={`h-9 px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                    showMoreFilters || selectedUserId || unpaidOnly
                      ? "bg-[#EEF5F0] text-[#164E35] border-[#CBEAD6]"
                      : "bg-white text-[#5C6B62] hover:bg-[#F4F7F5] border-[#DCE5DF]"
                  }`}
                >
                  <Filter size={13} />
                  <span>More</span>
                  {showMoreFilters ? (
                    <ChevronUp size={13} />
                  ) : (
                    <ChevronDown size={13} />
                  )}
                </button>

                {hasActiveLocalFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="h-9 px-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer transition"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            {showMoreFilters && (
              <div className="pt-2.5 border-t border-[#EDF1EE] flex flex-wrap items-center gap-3">
                <div className="relative w-64">
                  <select
                    aria-label="Filter by Resident"
                    value={selectedUserId}
                    onChange={(e) => {
                      setSelectedUserId(e.target.value);
                      updateUrlParams("userId", e.target.value);
                    }}
                    className="w-full h-9 appearance-none pl-3 pr-8 rounded-xl border border-[#DCE5DF] text-xs font-semibold text-[#17251D] bg-[#F8FAF8] hover:bg-white focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] cursor-pointer transition"
                  >
                    <option value="">All Residents ({residents.length})</option>
                    {residents.map((r) => {
                      const fullName = r.profile
                        ? `${r.profile.firstName} ${r.profile.lastName}`.trim()
                        : formatPhoneDisplay(r.mobile);
                      return (
                        <option key={r._id} value={r._id}>
                          {fullName}
                        </option>
                      );
                    })}
                  </select>
                  <ChevronDown
                    size={14}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7A71] pointer-events-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const next = !unpaidOnly;
                    setUnpaidOnly(next);
                    updateUrlParams("unpaidOnly", next ? "true" : "");
                  }}
                  className={`h-9 px-3 rounded-xl border text-xs font-bold transition cursor-pointer ${
                    unpaidOnly
                      ? "bg-[#EEF5F0] text-[#164E35] border-[#CBEAD6]"
                      : "bg-white text-[#5C6B62] hover:bg-[#F4F7F5] border-[#DCE5DF]"
                  }`}
                >
                  {unpaidOnly ? "Unpaid Only ✓" : "Unpaid Only"}
                </button>
              </div>
            )}
          </div>

          {errorMessage && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs flex items-center gap-2">
              <AlertTriangle size={15} className="text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Bills Table / Mobile Cards */}
          <div
            ref={menuContainerRef}
            className="bg-white rounded-2xl border border-[#DCE5DF] shadow-[0_1px_2px_rgba(23,37,29,0.03)]"
          >
            {isLoading ? (
              <div className="divide-y divide-[#EDF1EE] p-4 space-y-3">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between gap-4 pt-2 first:pt-0"
                  >
                    <div className="space-y-1.5 w-28 shrink-0">
                      <div className="h-3.5 w-24 bg-[#F0F2EF] rounded animate-pulse" />
                      <div className="h-3 w-16 bg-[#F0F2EF] rounded animate-pulse" />
                    </div>
                    <div className="flex items-center gap-2.5 flex-1">
                      <div className="w-8 h-8 rounded-lg bg-[#F0F2EF] animate-pulse shrink-0" />
                      <div className="space-y-1.5 flex-1">
                        <div className="h-3.5 w-32 bg-[#F0F2EF] rounded animate-pulse" />
                        <div className="h-3 w-44 bg-[#F0F2EF] rounded animate-pulse" />
                      </div>
                    </div>
                    <div className="hidden sm:block h-5 w-16 bg-[#F0F2EF] rounded animate-pulse" />
                    <div className="hidden md:block h-5 w-16 bg-[#F0F2EF] rounded-md animate-pulse" />
                    <div className="h-8 w-24 bg-[#F0F2EF] rounded-lg animate-pulse shrink-0" />
                  </div>
                ))}
              </div>
            ) : filteredBills.length === 0 ? (
              <div className="py-12 text-center p-6 space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#EEF5F0] text-[#164E35] mx-auto flex items-center justify-center">
                  <Receipt size={22} />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[#17251D]">
                    No Rent Invoices Found
                  </h3>
                  <p className="text-xs text-[#5C6B62] max-w-sm mx-auto">
                    {hasActiveLocalFilters
                      ? "No invoices match the selected period or filters."
                      : "Generate invoices for active residents to start tracking collections."}
                  </p>
                </div>
                <div className="flex items-center justify-center gap-2 pt-1">
                  {hasActiveLocalFilters && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="h-9 px-4 rounded-xl border border-[#DCE5DF] bg-white hover:bg-[#F4F7F5] text-[#17251D] text-xs font-semibold cursor-pointer transition"
                    >
                      Reset Filters
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsGenerateModalOpen(true)}
                    className="h-9 px-4 rounded-xl bg-[#164E35] hover:bg-[#103A27] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <Plus size={14} />
                    <span>Generate Missing Bills</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="hidden lg:block overflow-x-auto lg:overflow-visible">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="bg-[#F4F7F5] text-[#5C6B62] font-bold uppercase tracking-wider text-[10.5px] border-b border-[#DCE5DF]">
                      <tr>
                        <th className="px-4 py-3 rounded-tl-2xl">
                          Invoice &amp; Cycle
                        </th>
                        <th className="px-4 py-3">Resident</th>
                        <th className="px-4 py-3">Due Date</th>
                        <th className="px-4 py-3 text-right">Total</th>
                        <th className="px-4 py-3 text-right">Paid</th>
                        <th className="px-4 py-3 text-right">Balance</th>
                        <th className="px-4 py-3 text-center">Status</th>
                        <th className="px-4 py-3 text-right rounded-tr-2xl">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDF1EE] text-[#17251D]">
                      {filteredBills.map((b, bIdx) => {
                        const residentFullName =
                          b.residentFullName ||
                          b.residentName ||
                          (typeof b.userId === "object" && b.userId?.fullName
                            ? b.userId.fullName
                            : null) ||
                          (typeof b.userId === "object" && b.userId?.name
                            ? b.userId.name
                            : null) ||
                          (typeof b.userId === "object" && b.userId?.profile
                            ? `${b.userId.profile.firstName || ""} ${b.userId.profile.lastName || ""}`.trim()
                            : "Resident");

                        const residentMobile =
                          typeof b.userId === "object"
                            ? formatPhoneDisplay(b.userId?.mobile) || "—"
                            : "—";

                        const profilePhoto =
                          typeof b.userId === "object"
                            ? b.userId?.profile?.profilePhoto
                            : undefined;

                        const residentInitials =
                          residentFullName
                            .split(" ")
                            .map((part) => part[0])
                            .filter(Boolean)
                            .slice(0, 2)
                            .join("")
                            .toUpperCase() || "R";

                        const roomNumber =
                          typeof b.roomId === "object"
                            ? b.roomId?.roomNumber
                            : "—";
                        const bedNumber =
                          typeof b.bedId === "object"
                            ? b.bedId?.bedNumber
                            : "—";

                        const balance =
                          b.balanceAmount ??
                          b.outstandingAmount ??
                          Math.max(0, b.totalAmount - (b.paidAmount || 0));

                        const dueDateCountdown = getDueDateCountdown(
                          b.dueDate,
                          b.status,
                          b.isOverdue,
                          b.overdueDays,
                        );

                        const menuKey = `desktop-${b._id || bIdx}`;
                        const isMenuOpen = openMenuKey === menuKey;
                        const openUpward =
                          filteredBills.length > 1 &&
                          bIdx >= filteredBills.length - 2;

                        return (
                          <tr
                            key={b._id || b.billNumber || `bill-row-${bIdx}`}
                            className="hover:bg-[#F8FAF8] transition-colors"
                          >
                            <td className="px-4 py-3">
                              <span className="font-mono font-bold text-[#17251D] block">
                                #{b.billNumber || b._id.slice(-6)}
                              </span>
                              <span className="text-[11px] text-[#5C6B62] flex items-center gap-1 mt-0.5">
                                <Calendar size={11} /> {b.monthPeriod}
                              </span>
                            </td>

                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2.5">
                                <div className="w-7 h-7 rounded-lg bg-[#EEF5F0] border border-[#D8E7DD] text-[#164E35] font-bold text-[10.5px] flex items-center justify-center shrink-0 overflow-hidden">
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
                                  <div className="font-bold text-[#17251D] truncate max-w-[150px]">
                                    {residentFullName}
                                  </div>
                                  <div className="text-[10.5px] text-[#5C6B62] flex items-center gap-1 truncate max-w-[175px]">
                                    <span className="font-mono">
                                      {residentMobile}
                                    </span>
                                    <span>·</span>
                                    <span className="truncate">
                                      Rm {roomNumber} ({bedNumber})
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </td>

                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className="font-semibold text-[#17251D] block">
                                {formatDueDate(b.dueDate)}
                              </span>
                              {dueDateCountdown && (
                                <span
                                  className={`inline-flex items-center gap-0.5 text-[9.5px] font-bold px-1.5 py-px rounded border mt-0.5 ${
                                    dueDateCountdown.tone === "danger"
                                      ? "bg-rose-50 text-rose-700 border-rose-200"
                                      : dueDateCountdown.tone === "warning"
                                        ? "bg-amber-50 text-amber-800 border-amber-200"
                                        : "bg-blue-50 text-blue-700 border-blue-200"
                                  }`}
                                >
                                  <Clock size={9} />
                                  {dueDateCountdown.label}
                                </span>
                              )}
                            </td>

                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              <span className="font-bold text-[#17251D] tabular-nums block">
                                ₹{(b.totalAmount || 0).toLocaleString("en-IN")}
                              </span>
                              <span className="text-[10px] text-[#6B7A71] tabular-nums">
                                Base: ₹
                                {(b.baseRent || 0).toLocaleString("en-IN")}
                              </span>
                            </td>

                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              <span className="font-semibold text-[#5C6B62] tabular-nums">
                                ₹{(b.paidAmount || 0).toLocaleString("en-IN")}
                              </span>
                            </td>

                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              <span
                                className={`font-black tabular-nums block ${
                                  balance > 0
                                    ? "text-rose-700"
                                    : "text-[#164E35]"
                                }`}
                              >
                                ₹{balance.toLocaleString("en-IN")}
                              </span>
                              <span
                                className={`text-[10px] font-semibold ${
                                  balance > 0
                                    ? "text-rose-600"
                                    : "text-[#1E6042]"
                                }`}
                              >
                                {balance > 0 ? "Due" : "Settled"}
                              </span>
                            </td>

                            <td className="px-4 py-3 text-center whitespace-nowrap">
                              <div className="inline-flex flex-col items-center gap-0.5">
                                <RentBillStatusBadge
                                  status={b.status}
                                  isOverdue={b.isOverdue}
                                  size="xs"
                                />
                                {b.overdueNotified &&
                                  b.status !== "PAID" &&
                                  b.status !== "CANCELLED" &&
                                  balance > 0 && (
                                    <span
                                      className="inline-flex items-center gap-0.5 text-[9px] font-semibold text-purple-700 bg-purple-50 border border-purple-200 px-1 py-px rounded"
                                      title={
                                        b.overdueNotifiedAt
                                          ? `Reminder sent: ${new Date(b.overdueNotifiedAt).toLocaleDateString("en-IN")}`
                                          : "Reminder sent"
                                      }
                                    >
                                      <BellRing size={8} />
                                      Notified
                                    </span>
                                  )}
                              </div>
                            </td>

                            {/* Clean Row Actions: Collect (or Receipt if settled) + ⋮ Menu */}
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                {balance > 0 ? (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenRecordPayment(b)}
                                    className="h-8 px-2.5 rounded-lg bg-[#164E35] hover:bg-[#103A27] text-white text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
                                    title="Collect payment"
                                  >
                                    <CreditCard size={12} />
                                    <span>Collect</span>
                                  </button>
                                ) : (b.paidAmount || 0) > 0 ? (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenReceiptForBill(b)}
                                    disabled={loadingReceiptBillId === b._id}
                                    className="h-8 px-2.5 rounded-lg bg-[#EEF5F0] hover:bg-[#DFEEE4] text-[#164E35] border border-[#CBEAD6] text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer disabled:opacity-60"
                                    title="View or share receipt"
                                  >
                                    {loadingReceiptBillId === b._id ? (
                                      <Loader2
                                        size={12}
                                        className="animate-spin"
                                      />
                                    ) : (
                                      <FileCheck2 size={12} />
                                    )}
                                    <span>Receipt</span>
                                  </button>
                                ) : null}

                                <div className="relative">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setOpenMenuKey(
                                        isMenuOpen ? null : menuKey,
                                      )
                                    }
                                    aria-haspopup="menu"
                                    aria-expanded={isMenuOpen}
                                    aria-label={`More actions for ${b.billNumber || b._id}`}
                                    className={`w-8 h-8 rounded-lg flex items-center justify-center border transition cursor-pointer ${
                                      isMenuOpen
                                        ? "bg-[#EEF5F0] border-[#CFE1D6] text-[#164E35]"
                                        : "border-[#DCE5DF] text-[#6B7A71] hover:text-[#17251D] hover:bg-[#F4F7F5]"
                                    }`}
                                  >
                                    <MoreVertical size={14} />
                                  </button>
                                  {isMenuOpen &&
                                    renderBillRowMenu(b, openUpward)}
                                </div>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile / Tablet Responsive Cards */}
                <div className="block lg:hidden divide-y divide-[#EDF1EE]">
                  {filteredBills.map((b, bIdx) => {
                    const residentFullName =
                      b.residentFullName ||
                      b.residentName ||
                      (typeof b.userId === "object" && b.userId?.fullName
                        ? b.userId.fullName
                        : null) ||
                      (typeof b.userId === "object" && b.userId?.profile
                        ? `${b.userId.profile.firstName || ""} ${b.userId.profile.lastName || ""}`.trim()
                        : "Resident");

                    const residentMobile =
                      typeof b.userId === "object"
                        ? formatPhoneDisplay(b.userId?.mobile) || "—"
                        : "—";
                    const propertyName =
                      typeof b.propertyId === "object"
                        ? b.propertyId?.name
                        : "";
                    const roomNumber =
                      typeof b.roomId === "object" ? b.roomId?.roomNumber : "—";
                    const bedNumber =
                      typeof b.bedId === "object" ? b.bedId?.bedNumber : "—";
                    const balance =
                      b.balanceAmount ??
                      b.outstandingAmount ??
                      Math.max(0, b.totalAmount - (b.paidAmount || 0));

                    const dueDateCountdown = getDueDateCountdown(
                      b.dueDate,
                      b.status,
                      b.isOverdue,
                      b.overdueDays,
                    );

                    const menuKey = `mobile-${b._id || bIdx}`;
                    const isMenuOpen = openMenuKey === menuKey;
                    const openUpward =
                      filteredBills.length > 1 &&
                      bIdx >= filteredBills.length - 1;

                    return (
                      <div
                        key={b._id || b.billNumber || `bill-card-${bIdx}`}
                        className="p-4 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="font-mono font-bold text-xs text-[#17251D]">
                              #{b.billNumber || b._id.slice(-6)}
                            </span>
                            <span className="text-[11px] text-[#5C6B62] ml-1.5">
                              {formatMonthPeriodLabel(b.monthPeriod)}
                            </span>
                            {b.dueDate && (
                              <span className="text-[11px] text-[#6B7A71] block mt-0.5">
                                Due {formatDueDate(b.dueDate)}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {dueDateCountdown && (
                              <span
                                className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded border ${
                                  dueDateCountdown.tone === "danger"
                                    ? "bg-rose-50 text-rose-700 border-rose-200"
                                    : dueDateCountdown.tone === "warning"
                                      ? "bg-amber-50 text-amber-800 border-amber-200"
                                      : "bg-blue-50 text-blue-700 border-blue-200"
                                }`}
                              >
                                {dueDateCountdown.label}
                              </span>
                            )}
                            <RentBillStatusBadge
                              status={b.status}
                              isOverdue={b.isOverdue}
                              size="xs"
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <p className="font-bold text-[#17251D] truncate">
                              {residentFullName}
                            </p>
                            <p className="text-[11px] text-[#5C6B62] font-mono">
                              {residentMobile}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-semibold text-[#17251D]">
                              Rm {roomNumber} · Bed {bedNumber}
                            </p>
                            {!selectedPropertyId && propertyName && (
                              <p className="text-[11px] text-[#6B7A71]">
                                {propertyName}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-[#F8FAF8] border border-[#E5ECE7] text-center text-xs">
                          <div>
                            <span className="text-[10px] font-semibold uppercase text-[#6B7A71] block">
                              Total
                            </span>
                            <span className="font-bold text-[#17251D] mt-0.5 block tabular-nums">
                              ₹{(b.totalAmount || 0).toLocaleString("en-IN")}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] font-semibold uppercase text-[#6B7A71] block">
                              Paid
                            </span>
                            <span className="font-semibold text-[#5C6B62] mt-0.5 block tabular-nums">
                              ₹{(b.paidAmount || 0).toLocaleString("en-IN")}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] font-semibold uppercase text-[#6B7A71] block">
                              Balance
                            </span>
                            <span
                              className={`font-black mt-0.5 block tabular-nums ${
                                balance > 0
                                  ? "text-rose-700"
                                  : "text-[#164E35]"
                              }`}
                            >
                              ₹{balance.toLocaleString("en-IN")}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {balance > 0 ? (
                            <button
                              type="button"
                              onClick={() => handleOpenRecordPayment(b)}
                              className="flex-1 h-9 rounded-xl bg-[#164E35] hover:bg-[#103A27] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
                            >
                              <CreditCard size={13} />
                              <span>Collect</span>
                            </button>
                          ) : (b.paidAmount || 0) > 0 ? (
                            <button
                              type="button"
                              onClick={() => handleOpenReceiptForBill(b)}
                              disabled={loadingReceiptBillId === b._id}
                              className="flex-1 h-9 rounded-xl bg-[#EEF5F0] hover:bg-[#DFEEE4] text-[#164E35] border border-[#CBEAD6] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition disabled:opacity-60 cursor-pointer"
                            >
                              {loadingReceiptBillId === b._id ? (
                                <Loader2 size={13} className="animate-spin" />
                              ) : (
                                <FileCheck2 size={13} />
                              )}
                              <span>Receipt</span>
                            </button>
                          ) : (
                            <div className="flex-1" />
                          )}

                          <div className="relative">
                            <button
                              type="button"
                              onClick={() =>
                                setOpenMenuKey(isMenuOpen ? null : menuKey)
                              }
                              aria-haspopup="menu"
                              aria-expanded={isMenuOpen}
                              aria-label="More actions"
                              className={`w-9 h-9 rounded-xl border flex items-center justify-center transition cursor-pointer ${
                                isMenuOpen
                                  ? "bg-[#EEF5F0] border-[#CFE1D6] text-[#164E35]"
                                  : "border-[#DCE5DF] text-[#6B7A71]"
                              }`}
                            >
                              <MoreVertical size={15} />
                            </button>
                            {isMenuOpen &&
                              renderBillRowMenu(b, openUpward)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Modals (all preserved) */}
      <GenerateBillsModal
        isOpen={isGenerateModalOpen}
        onClose={() => setIsGenerateModalOpen(false)}
        onSuccess={() => {
          loadBills();
          setRefreshTick((t) => t + 1);
        }}
        properties={properties}
        residents={residents}
        defaultMonthPeriod={monthPeriod || currentMonthPeriod}
      />

      <ResidentPayModal
        isOpen={isResidentPayOpen}
        onClose={() => {
          setIsResidentPayOpen(false);
          setSelectedResidentForPay(null);
        }}
        onSuccess={() => {
          loadBills();
          setRefreshTick((t) => t + 1);
        }}
        residentDues={selectedResidentForPay}
        propertyId={selectedPropertyId || undefined}
        onViewReceipt={(identifier, receiptData) => {
          handleOpenReceipt(identifier, receiptData);
        }}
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
        onOpenCancelPayment={(
          paymentId: string,
          amount: number,
          ref?: string,
        ) => {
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
          setRefreshTick((t) => t + 1);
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
          setRefreshTick((t) => t + 1);
        }}
        bill={selectedBillForPayment}
        onViewReceipt={(identifier, receiptData) => {
          handleOpenReceipt(identifier, receiptData);
        }}
      />

      <ReceiptModal
        isOpen={isReceiptModalOpen}
        onClose={() => {
          setIsReceiptModalOpen(false);
          setSelectedReceiptIdentifier(null);
          setSelectedInitialReceipt(null);
        }}
        identifier={selectedReceiptIdentifier}
        initialReceipt={selectedInitialReceipt}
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
          setRefreshTick((t) => t + 1);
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
