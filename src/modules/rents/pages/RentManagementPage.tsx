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
  ShieldCheck,
  BellRing,
  Download,
  X,
  ChevronDown,
  ChevronUp,
  Filter,
  Loader2,
  Users,
  History,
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
import { getPropertiesAPI } from "../../properties/propertyAPI";
import { getPgUsersAPI } from "../../pgAdmin/pgAdminAPI";
import {
  getRentBillsAPI,
  getRentBillByIdAPI,
  downloadReceiptPdfAPI,
} from "../rentsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";
import { formatDueDate, parseCalendarDate } from "../../../utils/dateUtils";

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

type RentTab = "bills" | "by-resident" | "payments" | "reminders";

export const RentManagementPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  // Active View Tab: 'bills' | 'by-resident' | 'payments' | 'reminders'
  const rawTab = searchParams.get("tab") as RentTab | null;
  const [activeTab, setActiveTab] = useState<RentTab>(
    rawTab && ["bills", "by-resident", "payments", "reminders"].includes(rawTab)
      ? rawTab
      : "bills",
  );
  const [refreshTick, setRefreshTick] = useState<number>(0);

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
  const isRecordPaymentAction =
    searchParams.get("action") === "record-payment" ||
    searchParams.get("recordPayment") === "true";
  const [monthPeriod, setMonthPeriod] = useState<string>(
    searchParams.get("monthPeriod") ?? (isRecordPaymentAction ? "" : currentMonthPeriod)
  );
  const [statusFilter, setStatusFilter] = useState<RentBillStatus | "ALL">(
    (searchParams.get("status") as RentBillStatus | "ALL") || "ALL"
  );
  const [isOverdueOnly, setIsOverdueOnly] = useState<boolean>(
    searchParams.get("isOverdue") === "true"
  );
  const [unpaidOnly, setUnpaidOnly] = useState<boolean>(
    searchParams.get("unpaidOnly") === "true"
  );
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showAdvancedFilters, setShowAdvancedFilters] = useState<boolean>(false);

  // Modals
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState<boolean>(false);
  const [selectedResidentForPay, setSelectedResidentForPay] =
    useState<ResidentGroupedDues | null>(null);
  const [isResidentPayOpen, setIsResidentPayOpen] = useState<boolean>(false);
  const [selectedBillForDetails, setSelectedBillForDetails] = useState<RentBill | null>(null);
  const [selectedBillIdForDetails, setSelectedBillIdForDetails] = useState<string | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState<boolean>(false);

  const [selectedBillForAdjust, setSelectedBillForAdjust] = useState<RentBill | null>(null);
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState<boolean>(false);

  const [selectedBillForPayment, setSelectedBillForPayment] = useState<RentBill | null>(null);
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState<boolean>(false);

  const [selectedReceiptIdentifier, setSelectedReceiptIdentifier] = useState<string | null>(null);
  const [selectedInitialReceipt, setSelectedInitialReceipt] = useState<RentReceipt | null>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState<boolean>(false);

  // Active operation loading trackers for responsive spinners
  const [loadingReceiptBillId, setLoadingReceiptBillId] = useState<string | null>(null);
  const [downloadingBillId, setDownloadingBillId] = useState<string | null>(null);
  const autoOpenedPaymentRef = useRef<string | null>(null);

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
        unpaidOnly: unpaidOnly ? true : undefined,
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
  }, [selectedPropertyId, selectedUserId, monthPeriod, statusFilter, isOverdueOnly, unpaidOnly]);

  useEffect(() => {
    if (activeTab === "bills") {
      loadBills();
    }
  }, [loadBills, activeTab]);

  // Auto-open Record Payment modal if redirected from bed allocation or URL action
  useEffect(() => {
    const action = searchParams.get("action");
    const isRecordAction =
      action === "record-payment" || searchParams.get("recordPayment") === "true";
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
          : (b.residentFullName || b.residentName || "").toLowerCase();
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

  // Count active advanced filters
  const activeAdvancedFilterCount = useMemo(() => {
    let count = 0;
    if (selectedPropertyId) count++;
    if (selectedUserId) count++;
    if (isOverdueOnly) count++;
    return count;
  }, [selectedPropertyId, selectedUserId, isOverdueOnly]);

  // Reset all filters to default
  const handleResetFilters = () => {
    setSelectedPropertyId("");
    setSelectedUserId("");
    setStatusFilter("ALL");
    setIsOverdueOnly(false);
    setUnpaidOnly(false);
    setSearchQuery("");
    setMonthPeriod(currentMonthPeriod);
    setSearchParams(new URLSearchParams({ tab: activeTab, monthPeriod: currentMonthPeriod }), { replace: true });
  };

  // Helper to compute countdown tag for dueDate
  const getDueDateCountdown = (
    dueDateStr?: string,
    status?: RentBillStatus,
    isOverdue?: boolean,
    overdueDays?: number,
  ) => {
    if (!dueDateStr) return null;
    const parsed = parseCalendarDate(dueDateStr);
    if (!parsed) return null;

    if (status === "PAID" || status === "CANCELLED") {
      return null;
    }

    const now = new Date();
    const dueMidnight = new Date(parsed.year, parsed.month, parsed.date).getTime();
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
        label: `Due in ${diffDays}d`,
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

  const handleOpenDetailsById = (billId: string, fallbackBill?: RentBill) => {
    const found = (billId ? bills.find((b) => b._id === billId) : null) || fallbackBill || null;
    setSelectedBillForDetails(found);
    setSelectedBillIdForDetails(billId || found?._id || null);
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
  const handleOpenReceipt = (identifier: string, initialReceipt?: RentReceipt | null) => {
    setSelectedReceiptIdentifier(identifier);
    setSelectedInitialReceipt(initialReceipt || null);
    setIsReceiptModalOpen(true);
  };

  // Helper: Build a complete, structured RentReceipt from a bill and optional payment record
  const createReceiptFromBillAndPayment = (
    billRecord: RentBill,
    pmt?: any
  ): RentReceipt => {
    const residentName =
      typeof billRecord.userId === "object" && billRecord.userId?.profile
        ? `${billRecord.userId.profile.firstName || ""} ${billRecord.userId.profile.lastName || ""}`.trim()
        : typeof billRecord.userId === "object" && (billRecord.userId as any)?.fullName
          ? (billRecord.userId as any).fullName
          : billRecord.residentFullName || billRecord.residentName || "Resident";

    const residentMobile =
      typeof billRecord.userId === "object" ? billRecord.userId?.mobile : undefined;
    const residentEmail =
      typeof billRecord.userId === "object" ? billRecord.userId?.email : undefined;

    const propName =
      typeof billRecord.propertyId === "object"
        ? billRecord.propertyId?.name
        : "PG Property";

    const propAddress =
      typeof billRecord.propertyId === "object" ? billRecord.propertyId?.address : undefined;

    const propContact =
      typeof billRecord.propertyId === "object" ? billRecord.propertyId?.contact : undefined;

    const roomNum =
      typeof billRecord.roomId === "object"
        ? billRecord.roomId?.roomNumber
        : undefined;

    const bedNum =
      typeof billRecord.bedId === "object"
        ? billRecord.bedId?.bedNumber
        : undefined;

    const paidAmt =
      typeof pmt?.amount === "number" && pmt.amount > 0
        ? pmt.amount
        : billRecord.paidAmount || billRecord.totalAmount || 0;

    const pmtDate =
      pmt?.paymentDate ||
      pmt?.paidAt ||
      pmt?.createdAt ||
      billRecord.updatedAt ||
      new Date().toISOString();

    const pmtMethod =
      pmt?.paymentMethod ||
      pmt?.paymentMode ||
      "CASH";

    const refNum =
      pmt?.referenceNumber ||
      pmt?.transactionReference ||
      undefined;

    const rcptId =
      (typeof pmt?.receiptNumber === "string" && pmt.receiptNumber.trim()) ||
      (typeof pmt?.receiptId === "string" && pmt.receiptId.trim()) ||
      (typeof pmt?.receiptId === "object" && pmt.receiptId?.receiptNumber) ||
      (billRecord.billNumber ? billRecord.billNumber.replace("BILL-", "RCPT-") : null) ||
      `RCPT-${billRecord._id.slice(-8).toUpperCase()}`;

    const paymentId =
      (typeof pmt?.paymentId === "string" && pmt.paymentId.trim()) ||
      (typeof pmt?._id === "string" && pmt._id.trim()) ||
      (typeof pmt?.id === "string" && pmt.id.trim()) ||
      billRecord._id;

    return {
      _id: rcptId,
      receiptNumber: (typeof pmt?.receiptNumber === "string" && pmt.receiptNumber.trim()) || rcptId,
      amount: paidAmt,
      paymentMethod: pmtMethod,
      referenceNumber: refNum,
      paymentDate: pmtDate,
      status: (pmt?.status as any) || "COMPLETED",
      notes: pmt?.notes || billRecord.notes,
      paymentId: paymentId,
      property: {
        _id: typeof billRecord.propertyId === "object" ? billRecord.propertyId?._id : (billRecord.propertyId as string),
        name: propName,
        address: propAddress,
        contact: propContact,
      },
      resident: {
        _id: typeof billRecord.userId === "object" ? billRecord.userId?._id : (billRecord.userId as string),
        firstName: residentName,
        mobile: residentMobile,
        email: residentEmail,
        roomNumber: roomNum,
        bedNumber: bedNum,
      },
      bill: {
        _id: billRecord._id,
        billNumber: billRecord.billNumber,
        monthPeriod: billRecord.monthPeriod,
        totalAmount: billRecord.totalAmount,
        paidAmount: billRecord.paidAmount,
        outstandingAmount:
          billRecord.outstandingAmount ??
          Math.max(0, (billRecord.totalAmount || 0) - (billRecord.paidAmount || 0)),
      },
      roomNumber: roomNum,
      bedNumber: bedNum,
      createdAt: pmtDate,
      updatedAt: billRecord.updatedAt,
    };
  };

  // Helper: Extract valid receipt identifier strictly from receiptNumber, receiptId, paymentId, or _id
  const extractIdentifierFromPayment = (pmt: any): string | null => {
    if (!pmt) return null;
    if (typeof pmt === "string" && pmt.trim()) return pmt.trim();

    // 1. Direct receiptNumber (e.g. "RCPT-202610-0001")
    if (typeof pmt.receiptNumber === "string" && pmt.receiptNumber.trim()) {
      return pmt.receiptNumber.trim();
    }

    // 2. receiptId (string or populated object with receiptNumber / _id / id)
    if (typeof pmt.receiptId === "string" && pmt.receiptId.trim()) {
      return pmt.receiptId.trim();
    }
    if (typeof pmt.receiptId === "object" && pmt.receiptId !== null) {
      if (typeof pmt.receiptId.receiptNumber === "string" && pmt.receiptId.receiptNumber.trim()) {
        return pmt.receiptId.receiptNumber.trim();
      }
      if (typeof pmt.receiptId._id === "string" && pmt.receiptId._id.trim()) {
        return pmt.receiptId._id.trim();
      }
      if (typeof pmt.receiptId.id === "string" && pmt.receiptId.id.trim()) {
        return pmt.receiptId.id.trim();
      }
    }

    // 3. receipt object
    if (typeof pmt.receipt === "string" && pmt.receipt.trim()) {
      return pmt.receipt.trim();
    }
    if (typeof pmt.receipt === "object" && pmt.receipt !== null) {
      if (typeof pmt.receipt.receiptNumber === "string" && pmt.receipt.receiptNumber.trim()) {
        return pmt.receipt.receiptNumber.trim();
      }
      if (typeof pmt.receipt._id === "string" && pmt.receipt._id.trim()) {
        return pmt.receipt._id.trim();
      }
      if (typeof pmt.receipt.id === "string" && pmt.receipt.id.trim()) {
        return pmt.receipt.id.trim();
      }
    }

    // 4. paymentId / payment transaction ID (supported by GET /api/pg/rents/receipts/:identifier)
    if (typeof pmt.paymentId === "string" && pmt.paymentId.trim()) {
      return pmt.paymentId.trim();
    }
    if (typeof pmt._id === "string" && pmt._id.trim()) {
      return pmt._id.trim();
    }
    if (typeof pmt.id === "string" && pmt.id.trim()) {
      return pmt.id.trim();
    }
    if (typeof pmt.transactionId === "string" && pmt.transactionId.trim()) {
      return pmt.transactionId.trim();
    }

    return null;
  };

  const getPaymentsArray = (data: any): any[] => {
    if (!data || typeof data !== "object") return [];
    if (Array.isArray(data.payments) && data.payments.length > 0) return data.payments;
    if (Array.isArray(data.paymentHistory) && data.paymentHistory.length > 0) return data.paymentHistory;
    if (Array.isArray(data.transactions) && data.transactions.length > 0) return data.transactions;
    if (Array.isArray(data.paymentTransactions) && data.paymentTransactions.length > 0) return data.paymentTransactions;
    if (Array.isArray(data.receipts) && data.receipts.length > 0) return data.receipts;
    if (data.bill) return getPaymentsArray(data.bill);
    if (data.data) return getPaymentsArray(data.data);
    return [];
  };

  // Resolve receipt identifier and receipt data from populated or fetched bill record
  const resolveBillReceiptInfo = async (
    bill: RentBill
  ): Promise<{ identifier: string; receipt?: RentReceipt | null } | null> => {
    // 1. Inspect local payments in the bill object
    const localList = getPaymentsArray(bill);
    for (let i = localList.length - 1; i >= 0; i--) {
      const pmt = localList[i];
      if (pmt?.status === "REVERSED") continue;
      const id = extractIdentifierFromPayment(pmt);
      if (id) {
        const receiptObj =
          (typeof pmt.receiptId === "object" && pmt.receiptId) ||
          (typeof pmt.receipt === "object" && pmt.receipt) ||
          createReceiptFromBillAndPayment(bill, pmt);
        return { identifier: id, receipt: receiptObj };
      }
    }

    const directId = extractIdentifierFromPayment(bill);
    if (directId && directId !== bill._id) {
      const directReceipt =
        typeof (bill as any).receipt === "object"
          ? (bill as any).receipt
          : createReceiptFromBillAndPayment(bill);
      return { identifier: directId, receipt: directReceipt };
    }

    // 2. Fetch full bill record from API (bills list doesn't include populated payments)
    const billId = bill._id || (bill as any).id;
    let fullBillData: RentBill | null = null;
    if (billId) {
      try {
        const res = await getRentBillByIdAPI(billId);
        if (res.success && res.data) {
          fullBillData = res.data as RentBill;
          const apiList = getPaymentsArray(fullBillData);

          for (let i = apiList.length - 1; i >= 0; i--) {
            const pmt = apiList[i];
            if (pmt?.status === "REVERSED") continue;
            const id = extractIdentifierFromPayment(pmt);
            if (id) {
              const receiptObj =
                (typeof pmt.receiptId === "object" && pmt.receiptId) ||
                (typeof pmt.receipt === "object" && pmt.receipt) ||
                createReceiptFromBillAndPayment(fullBillData, pmt);
              return { identifier: id, receipt: receiptObj };
            }
          }

          const fullDirectId =
            extractIdentifierFromPayment(fullBillData) ||
            ((fullBillData as any).bill ? extractIdentifierFromPayment((fullBillData as any).bill) : null);
          if (fullDirectId && fullDirectId !== billId) {
            const directReceipt =
              typeof (fullBillData as any).receipt === "object"
                ? (fullBillData as any).receipt
                : typeof (fullBillData as any).bill?.receipt === "object"
                  ? (fullBillData as any).bill.receipt
                  : createReceiptFromBillAndPayment(fullBillData);
            return { identifier: fullDirectId, receipt: directReceipt };
          }
        }
      } catch (err) {
        console.warn("Could not retrieve full bill details for receipt resolution:", err);
      }
    }

    // 3. Fallback for settled or partially paid invoices
    const effectiveBill = fullBillData || bill;
    if (
      effectiveBill.paidAmount > 0 ||
      effectiveBill.status === "PAID" ||
      effectiveBill.status === "PARTIAL" ||
      effectiveBill.status === "PARTIALLY_PAID"
    ) {
      const fallbackReceipt = createReceiptFromBillAndPayment(effectiveBill);
      return {
        identifier: fallbackReceipt.receiptNumber,
        receipt: fallbackReceipt,
      };
    }

    return null;
  };

  // Open Receipt for a given Bill with interactive loading spinner
  const handleOpenReceiptForBill = async (bill: RentBill) => {
    setLoadingReceiptBillId(bill._id);
    try {
      const resolved = await resolveBillReceiptInfo(bill);
      if (!resolved || !resolved.identifier) {
        showErrorAlert(
          "No Receipt Found",
          "No payment transactions have been recorded for this invoice yet. A receipt is generated once a payment is recorded via 'Record Payment'."
        );
        return;
      }
      handleOpenReceipt(resolved.identifier, resolved.receipt);
    } catch (err: unknown) {
      showErrorAlert(
        "Failed to Load Receipt",
        extractApiErrorMessage(err, "Unable to load payment receipt.")
      );
    } finally {
      setLoadingReceiptBillId(null);
    }
  };

  // Download PDF Receipt directly with interactive loading spinner
  const handleDownloadPdf = async (bill: RentBill) => {
    setDownloadingBillId(bill._id);
    try {
      const resolved = await resolveBillReceiptInfo(bill);
      if (!resolved || !resolved.identifier) {
        showErrorAlert(
          "No Receipt Found",
          "No payment transactions have been recorded for this invoice yet. A receipt is generated once a payment is recorded via 'Record Payment'."
        );
        return;
      }

      const receiptNum = resolved.receipt?.receiptNumber || bill.billNumber || resolved.identifier;
      try {
        await downloadReceiptPdfAPI(resolved.identifier, `Receipt-${receiptNum}.pdf`);
        showToastSuccess("Receipt Downloaded", "PDF receipt saved to your device.");
      } catch (pdfErr) {
        // If direct PDF download endpoint isn't supported for this identifier,
        // open the interactive receipt preview modal where the user can view & print/save as PDF
        handleOpenReceipt(resolved.identifier, resolved.receipt);
        showToastSuccess("Receipt Preview", "You can print or save as PDF from the receipt preview.");
      }
    } catch (err: unknown) {
      showErrorAlert(
        "Download Failed",
        extractApiErrorMessage(err, "Unable to download receipt PDF.")
      );
    } finally {
      setDownloadingBillId(null);
    }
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
    <div className="w-full space-y-4 sm:space-y-4.5 animate-in fade-in duration-200">
      {/* 1. Compact Header Card with Integrated Tabs */}
      <div className="bg-white rounded-xl sm:rounded-2xl border border-[#EDE8DA] px-4 py-3 sm:px-5 sm:py-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.02)] space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Title & Context */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#F5F1E8] border border-[#D9DED7] text-[#28513D] flex items-center justify-center shrink-0 shadow-2xs">
              <Receipt size={20} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-xl font-black text-[#17251D] tracking-tight leading-none">
                  Rent & Invoices
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#EAF4EF] text-[#28513D] border border-[#C5DCCE]">
                  {monthPeriod ? `Period: ${monthPeriod}` : "All Cycles"}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 font-medium mt-0.5 truncate">
                Manage monthly rent, payments and outstanding balances.
              </p>
            </div>
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap shrink-0">
            <a
              href="/deposits"
              className="h-9 px-3 rounded-xl border border-[#EDE8DA] bg-[#F5F1E8] hover:bg-[#F5F1E8] text-slate-700 hover:text-[#28513D] text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
            >
              <ShieldCheck size={14} className="text-[#28513D]" />
              <span className="hidden sm:inline">Security Deposits</span>
              <span className="sm:hidden">Deposits</span>
            </a>

            <button
              type="button"
              onClick={() => setIsGenerateModalOpen(true)}
              className="h-9 px-3.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold shadow-md shadow-[#28513D]/20 flex items-center gap-1.5 transition cursor-pointer shrink-0"
            >
              <Plus size={15} />
              <span>Generate Monthly Bills</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation Row */}
        <div className="flex items-center gap-2 pt-2.5 border-t border-[#EDE8DA] overflow-x-auto">
          <button
            type="button"
            onClick={() => {
              setActiveTab("bills");
              updateUrlParams("tab", "bills");
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${activeTab === "bills"
              ? "bg-[#28513D] text-white shadow-2xs"
              : "text-slate-600 hover:bg-[#F5F1E8] hover:text-[#28513D]"
              }`}
          >
            <Receipt size={14} />
            <span>Rent Invoices & Bills</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] ${activeTab === "bills" ? "bg-white/20 text-white font-black" : "bg-[#F5F1E8] text-slate-700 border border-[#EDE8DA]"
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
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${activeTab === "by-resident"
              ? "bg-[#28513D] text-white shadow-2xs"
              : "text-slate-600 hover:bg-[#F5F1E8] hover:text-[#28513D]"
              }`}
          >
            <Users size={14} />
            <span>By Resident (Dues)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("payments");
              updateUrlParams("tab", "payments");
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${activeTab === "payments"
              ? "bg-[#28513D] text-white shadow-2xs"
              : "text-slate-600 hover:bg-[#F5F1E8] hover:text-[#28513D]"
              }`}
          >
            <History size={14} />
            <span>Payment History</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("reminders");
              updateUrlParams("tab", "reminders");
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${activeTab === "reminders"
              ? "bg-[#28513D] text-white shadow-2xs"
              : "text-slate-600 hover:bg-[#F5F1E8] hover:text-[#28513D]"
              }`}
          >
            <Bell size={14} className={activeTab === "reminders" ? "text-white" : "text-[#28513D]"} />
            <span>Overdue Reminders Tracker</span>
            {stats.overdueCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-rose-500 text-white font-black animate-pulse">
                {stats.overdueCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* 2. Four Compact Clickable Metric Cards (Visible on Bills Tab) */}
      {activeTab === "bills" && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {/* Card 1: Total Invoiced */}
          <div
            onClick={() => {
              setStatusFilter("ALL");
              setIsOverdueOnly(false);
              updateUrlParams("status", "ALL");
              updateUrlParams("isOverdue", "");
            }}
            className={`p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border transition shadow-[0_1px_2px_rgba(0,0,0,0.02)] hover:shadow-xs cursor-pointer select-none ${statusFilter === "ALL" && !isOverdueOnly
              ? "bg-white border-[#28513D] ring-1 ring-[#28513D]/15"
              : "bg-white border-[#EDE8DA] hover:border-slate-300"
              }`}
            title="Click to view all invoices"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Total Invoiced
              </span>
              <Receipt size={14} className="text-slate-400" />
            </div>
            <p className="text-xl sm:text-2xl font-black text-[#17251D] tracking-tight mt-1">
              ₹{stats.totalInvoiced.toLocaleString("en-IN")}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
              {stats.billsCount} invoices generated
            </p>
          </div>

          {/* Card 2: Total Collected */}
          <div
            onClick={() => {
              setStatusFilter("PAID");
              setIsOverdueOnly(false);
              updateUrlParams("status", "PAID");
              updateUrlParams("isOverdue", "");
            }}
            className={`p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border transition shadow-[0_1px_2px_rgba(0,0,0,0.02)] hover:shadow-xs cursor-pointer select-none ${statusFilter === "PAID"
              ? "bg-emerald-50/70 border-emerald-500 ring-1 ring-emerald-500/20"
              : "bg-white border-[#EDE8DA] hover:border-emerald-300"
              }`}
            title="Click to filter Paid invoices"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block">
                Total Collected
              </span>
              <CheckCircle2 size={14} className="text-emerald-600" />
            </div>
            <p className="text-xl sm:text-2xl font-black text-emerald-800 tracking-tight mt-1">
              ₹{stats.totalCollected.toLocaleString("en-IN")}
            </p>
            <p className="text-[11px] text-emerald-700 font-semibold mt-0.5 truncate">
              {stats.collectionRate}% realization rate
            </p>
          </div>

          {/* Card 3: Outstanding Dues */}
          <div
            onClick={() => {
              setStatusFilter("PENDING");
              setIsOverdueOnly(false);
              updateUrlParams("status", "PENDING");
              updateUrlParams("isOverdue", "");
            }}
            className={`p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border transition shadow-[0_1px_2px_rgba(0,0,0,0.02)] hover:shadow-xs cursor-pointer select-none ${statusFilter === "PENDING"
              ? "bg-amber-50/70 border-amber-500 ring-1 ring-amber-500/20"
              : "bg-white border-[#EDE8DA] hover:border-amber-300"
              }`}
            title="Click to filter Pending dues"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 block">
                Outstanding Dues
              </span>
              <Clock size={14} className="text-amber-600" />
            </div>
            <p className="text-xl sm:text-2xl font-black text-amber-900 tracking-tight mt-1">
              ₹{stats.totalOutstanding.toLocaleString("en-IN")}
            </p>
            <p className="text-[11px] text-amber-700 font-semibold mt-0.5 truncate">
              Pending & partial receivables
            </p>
          </div>

          {/* Card 4: Overdue Invoices */}
          <div
            onClick={() => {
              setIsOverdueOnly(true);
              setStatusFilter("OVERDUE");
              updateUrlParams("isOverdue", "true");
              updateUrlParams("status", "OVERDUE");
            }}
            className={`p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border transition shadow-[0_1px_2px_rgba(0,0,0,0.02)] hover:shadow-xs cursor-pointer select-none ${isOverdueOnly || statusFilter === "OVERDUE"
              ? "bg-rose-50/70 border-rose-500 ring-1 ring-rose-500/20"
              : "bg-white border-[#EDE8DA] hover:border-rose-300"
              }`}
            title="Click to filter Overdue invoices"
          >
            <div className="flex items-center justify-between">
              <span
                className={`text-[10px] font-bold uppercase tracking-wider block ${stats.overdueCount > 0 ? "text-rose-700" : "text-emerald-700"
                  }`}
              >
                Overdue Invoices
              </span>
              <AlertTriangle
                size={14}
                className={stats.overdueCount > 0 ? "text-rose-600" : "text-emerald-600"}
              />
            </div>
            <p
              className={`text-xl sm:text-2xl font-black tracking-tight mt-1 ${stats.overdueCount > 0 ? "text-rose-700" : "text-slate-800"
                }`}
            >
              {stats.overdueCount}
            </p>
            <p
              className={`text-[11px] font-semibold mt-0.5 truncate ${stats.overdueCount > 0 ? "text-rose-700" : "text-emerald-700"
                }`}
            >
              {stats.overdueCount > 0 ? "Requires reminder follow-up" : "All cleared on schedule"}
            </p>
          </div>
        </div>
      )}

      {/* 3. Main Content: Tabs or Bills Workspace */}
      {activeTab === "reminders" ? (
        <RentRemindersTab
          onOpenDetails={handleOpenDetailsById}
          onOpenAdjust={handleOpenAdjust}
        />
      ) : activeTab === "by-resident" ? (
        <ResidentDuesTab
          properties={properties}
          selectedPropertyId={selectedPropertyId}
          onPropertyChange={(propId) => {
            setSelectedPropertyId(propId);
            updateUrlParams("propertyId", propId);
          }}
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
          properties={properties}
          residents={residents}
          selectedPropertyId={selectedPropertyId}
          onPropertyChange={(propId) => {
            setSelectedPropertyId(propId);
            updateUrlParams("propertyId", propId);
          }}
          onViewReceipt={(identifier) => handleOpenReceipt(identifier)}
          onReversePayment={(paymentId, amount, ref, residentName) =>
            handleOpenCancelPayment(paymentId, amount, ref, residentName)
          }
          refreshTrigger={refreshTick}
        />
      ) : (
        <div className="space-y-3.5 sm:space-y-4">
          {/* Filter Toolbar */}
          <div className="bg-white p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border border-[#EDE8DA] shadow-[0_1px_3px_rgba(0,0,0,0.02)] space-y-3">
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5">
              {/* Search Box */}
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-2.5 text-slate-400" size={15} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search resident, mobile, invoice #, room..."
                  className="w-full h-9 pl-9 pr-8 rounded-xl border border-[#EDE8DA] text-xs font-medium text-slate-800 bg-[#F5F1E8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] transition"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* Quick Status Filter Segmented Pills */}
              <div className="flex items-center gap-1 bg-[#F5F1E8] p-1 rounded-xl border border-[#EDE8DA] overflow-x-auto shrink-0">
                {(
                  [
                    { id: "ALL", label: "All" },
                    { id: "PENDING", label: "Pending" },
                    { id: "PARTIAL", label: "Partial" },
                    { id: "PAID", label: "Paid" },
                    { id: "OVERDUE", label: "Overdue" },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setStatusFilter(s.id);
                      if (s.id === "OVERDUE") {
                        setIsOverdueOnly(true);
                        updateUrlParams("isOverdue", "true");
                      } else {
                        setIsOverdueOnly(false);
                        updateUrlParams("isOverdue", "");
                      }
                      updateUrlParams("status", s.id);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${statusFilter === s.id && (s.id !== "OVERDUE" || isOverdueOnly)
                      ? "bg-[#28513D] text-white shadow-2xs"
                      : "text-slate-600 hover:text-[#28513D] hover:bg-white"
                      }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {/* Billing Period Selector & Advanced Filters Toggle */}
              <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap shrink-0">
                {/* Month Picker */}
                <div className="flex items-center bg-[#F5F1E8] border border-[#EDE8DA] rounded-xl h-9 px-2 gap-1.5 shadow-2xs">
                  <Calendar size={13} className="text-[#28513D]" />
                  <input
                    type="month"
                    value={monthPeriod}
                    onChange={(e) => {
                      setMonthPeriod(e.target.value);
                      updateUrlParams("monthPeriod", e.target.value);
                    }}
                    className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer"
                    aria-label="Filter by Billing Month"
                  />
                </div>

                {/* Unpaid Only Toggle */}
                <button
                  type="button"
                  onClick={() => {
                    const next = !unpaidOnly;
                    setUnpaidOnly(next);
                    updateUrlParams("unpaidOnly", next ? "true" : "");
                  }}
                  className={`h-9 px-3 rounded-xl border text-xs font-bold transition cursor-pointer ${
                    unpaidOnly
                      ? "bg-[#EAF4EF] text-[#28513D] border-[#C5DCCE]"
                      : "bg-white text-slate-700 hover:bg-[#F5F1E8] border-[#EDE8DA]"
                  }`}
                >
                  {unpaidOnly ? "Unpaid Only" : "All Balances"}
                </button>

                {/* Advanced Filters Button */}
                <button
                  type="button"
                  onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                  className={`h-9 px-3 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-2xs ${showAdvancedFilters || activeAdvancedFilterCount > 0
                    ? "bg-[#EAF4EF] text-[#28513D] border-[#C5DCCE]"
                    : "bg-white text-slate-700 hover:bg-[#F5F1E8] border-[#EDE8DA]"
                    }`}
                >
                  <Filter size={13} />
                  <span>Filters</span>
                  {activeAdvancedFilterCount > 0 && (
                    <span className="w-4 h-4 rounded-full bg-[#28513D] text-white text-[10px] font-black flex items-center justify-center">
                      {activeAdvancedFilterCount}
                    </span>
                  )}
                  {showAdvancedFilters ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                </button>
              </div>
            </div>

            {/* Collapsible Advanced Filters */}
            {showAdvancedFilters && (
              <div className="pt-3 border-t border-[#EDE8DA] grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 items-center">
                {/* Property Filter */}
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                    Property
                  </span>
                  <select
                    value={selectedPropertyId}
                    onChange={(e) => {
                      setSelectedPropertyId(e.target.value);
                      updateUrlParams("propertyId", e.target.value);
                    }}
                    className="w-full h-8 px-2.5 rounded-lg border border-[#EDE8DA] text-xs font-semibold text-slate-700 bg-[#F5F1E8] focus:bg-white focus:outline-none"
                  >
                    <option value="">All Properties ({properties.length})</option>
                    {properties.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Resident Filter */}
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                    Resident
                  </span>
                  <select
                    value={selectedUserId}
                    onChange={(e) => {
                      setSelectedUserId(e.target.value);
                      updateUrlParams("userId", e.target.value);
                    }}
                    className="w-full h-8 px-2.5 rounded-lg border border-[#EDE8DA] text-xs font-semibold text-slate-700 bg-[#F5F1E8] focus:bg-white focus:outline-none"
                  >
                    <option value="">All Residents ({residents.length})</option>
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
                </div>

                {/* Quick Shortcuts for Period */}
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                    Period Shortcut
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleSetQuickPeriod(currentMonthPeriod)}
                      className={`flex-1 h-8 px-2 rounded-lg text-[11px] font-bold border transition ${monthPeriod === currentMonthPeriod
                        ? "bg-[#28513D] text-white border-[#28513D]"
                        : "bg-[#F5F1E8] text-slate-600 border-[#EDE8DA] hover:bg-white"
                        }`}
                    >
                      Current
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetQuickPeriod(getLastMonthPeriod())}
                      className={`flex-1 h-8 px-2 rounded-lg text-[11px] font-bold border transition ${monthPeriod === getLastMonthPeriod()
                        ? "bg-[#28513D] text-white border-[#28513D]"
                        : "bg-[#F5F1E8] text-slate-600 border-[#EDE8DA] hover:bg-white"
                        }`}
                    >
                      Last
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetQuickPeriod("")}
                      className={`flex-1 h-8 px-2 rounded-lg text-[11px] font-bold border transition ${monthPeriod === ""
                        ? "bg-[#28513D] text-white border-[#28513D]"
                        : "bg-[#F5F1E8] text-slate-600 border-[#EDE8DA] hover:bg-white"
                        }`}
                    >
                      All
                    </button>
                  </div>
                </div>

                {/* Reset Filters Button */}
                <div className="flex items-end pt-4 sm:pt-0">
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="h-8 px-3 rounded-lg border border-[#EDE8DA] bg-white hover:bg-[#F5F1E8] text-slate-600 text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
                  >
                    <X size={13} />
                    <span>Reset All Filters</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-center gap-2 shadow-2xs">
              <AlertTriangle size={16} className="text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* 4. Desktop & Mobile Invoices Workspace */}
          <div className="bg-white rounded-xl sm:rounded-2xl border border-[#EDE8DA] shadow-[0_1px_3px_rgba(0,0,0,0.02)] overflow-hidden">
            {isLoading ? (
              <div className="py-20 text-center text-slate-400 space-y-2.5">
                <div className="w-8 h-8 border-2 border-[#28513D] border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-xs font-semibold">Synchronizing rent bills with server...</p>
              </div>
            ) : filteredBills.length === 0 ? (
              <div className="py-16 text-center p-6 space-y-3">
                <div className="w-12 h-12 rounded-xl bg-[#F5F1E8] text-[#28513D] mx-auto flex items-center justify-center border border-[#D9DED7]">
                  <Receipt size={24} />
                </div>
                <div className="space-y-0.5">
                  <h3 className="text-sm font-bold text-[#17251D]">No Rent Invoices Found</h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    No rent bills match the selected period or filters. Generate invoices for all active residents now.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsGenerateModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold shadow-md shadow-[#28513D]/20 inline-flex items-center gap-1.5 cursor-pointer transition mt-2"
                >
                  <Plus size={15} />
                  <span>Generate Monthly Rent Bills</span>
                </button>
              </div>
            ) : (
              <>
                {/* Desktop View Table */}
                <div className="hidden lg:block overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#F5F1E8] text-slate-600 font-bold uppercase tracking-wider text-[10.5px] border-b border-[#EDE8DA]">
                      <tr>
                        <th className="px-4 py-3">Invoice & Cycle</th>
                        <th className="px-4 py-3">Resident</th>
                        <th className="px-4 py-3">Due Date</th>
                        <th className="px-4 py-3 text-right">Invoice Total</th>
                        <th className="px-4 py-3 text-right">Paid</th>
                        <th className="px-4 py-3 text-right">Outstanding Balance</th>
                        <th className="px-4 py-3 text-center">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDE8DA] text-slate-700">
                      {filteredBills.map((b, bIdx) => {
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

                        const residentInitials =
                          residentFullName
                            .split(" ")
                            .map((part) => part[0])
                            .filter(Boolean)
                            .slice(0, 2)
                            .join("")
                            .toUpperCase() || "R";

                        const roomNumber =
                          typeof b.roomId === "object" ? b.roomId?.roomNumber : "—";
                        const bedNumber =
                          typeof b.bedId === "object" ? b.bedId?.bedNumber : "—";

                        const balance =
                          b.balanceAmount ?? b.outstandingAmount ?? Math.max(0, b.totalAmount - (b.paidAmount || 0));

                        const dueDateCountdown = getDueDateCountdown(
                          b.dueDate,
                          b.status,
                          b.isOverdue,
                          b.overdueDays,
                        );

                        return (
                          <tr
                            key={b._id || b.billNumber || `bill-row-${bIdx}`}
                            className="hover:bg-[#F5F1E8]/60 transition-colors group"
                          >
                            {/* Invoice Code & Billing Period */}
                            <td className="px-4 py-3">
                              <span className="font-mono font-bold text-[#17251D] block">
                                #{b.billNumber || b._id.slice(-6)}
                              </span>
                              <span className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                                <Calendar size={11} /> {b.monthPeriod}
                              </span>
                            </td>

                            {/* Resident Details with Room & Bed Context */}
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <div className="w-7 h-7 rounded-full bg-[#F5F1E8] border border-[#D9DED7] text-[#28513D] font-bold text-xs flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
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
                                  <div className="text-[10px] text-slate-500 flex items-center gap-1 truncate max-w-[170px]">
                                    <span className="font-mono">{residentMobile}</span>
                                    <span className="text-slate-300">•</span>
                                    <span className="text-slate-600 font-medium truncate">Rm {roomNumber} ({bedNumber})</span>
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Due Date & Countdown Column */}
                            <td className="px-4 py-3">
                              <span className="font-semibold text-slate-800 block text-xs">
                                {formatDueDate(b.dueDate)}
                              </span>
                              {dueDateCountdown && (
                                <span
                                  className={`inline-flex items-center gap-0.5 text-[9.5px] font-bold px-1.5 py-0.2 rounded border mt-0.5 ${dueDateCountdown.tone === "danger"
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

                            {/* Total Amount */}
                            <td className="px-4 py-3 text-right">
                              <span className="font-black text-[#17251D] text-sm">
                                ₹{(b.totalAmount || 0).toLocaleString("en-IN")}
                              </span>
                              <span className="block text-[10px] text-slate-400">
                                Base: ₹{(b.baseRent || 0).toLocaleString("en-IN")}
                              </span>
                            </td>

                            {/* Paid Amount */}
                            <td className="px-4 py-3 text-right">
                              <span className="font-bold text-slate-700">
                                ₹{(b.paidAmount || 0).toLocaleString("en-IN")}
                              </span>
                            </td>

                            {/* Outstanding Balance (Visually Prominent) */}
                            <td className="px-4 py-3 text-right">
                              <span
                                className={`font-black text-sm block ${balance > 0 ? "text-rose-700" : "text-emerald-700"
                                  }`}
                              >
                                ₹{balance.toLocaleString("en-IN")}
                              </span>
                              <span
                                className={`text-[10px] font-bold ${balance > 0 ? "text-rose-600" : "text-emerald-600"
                                  }`}
                              >
                                {balance > 0 ? "Due" : "✓ Settled"}
                              </span>
                            </td>

                            {/* Status Indicator */}
                            <td className="px-4 py-3 text-center">
                              {b.status === "PAID" ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-800 border border-emerald-200">
                                  <CheckCircle2 size={10} /> PAID
                                </span>
                              ) : b.status === "OVERDUE" || b.isOverdue ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-50 text-rose-800 border border-rose-200">
                                  <AlertTriangle size={10} /> OVERDUE
                                </span>
                              ) : b.status === "PARTIAL" || b.status === "PARTIALLY_PAID" ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-blue-50 text-blue-800 border border-blue-200">
                                  <Clock size={10} /> PARTIAL
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-50 text-amber-800 border border-amber-200">
                                  <Clock size={10} /> PENDING
                                </span>
                              )}

                              {b.overdueNotified && (
                                <div
                                  className="inline-flex items-center gap-1 mt-0.5 text-[9px] font-semibold text-purple-700 bg-purple-50 border border-purple-200 px-1 py-0.2 rounded"
                                  title={
                                    b.overdueNotifiedAt
                                      ? `Reminder sent: ${new Date(b.overdueNotifiedAt).toLocaleDateString("en-IN")}`
                                      : "Reminder sent"
                                  }
                                >
                                  <BellRing size={8} className="text-purple-600 shrink-0" />
                                  <span>Notified</span>
                                </div>
                              )}
                            </td>

                            {/* Actions */}
                            <td className="px-4 py-3 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {/* Primary Action: Record Payment or View Receipt */}
                                {balance > 0 ? (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenRecordPayment(b)}
                                    className="h-7 px-2.5 rounded-lg bg-[#28513D] hover:bg-[#19382A] text-white text-[11px] font-bold flex items-center gap-1 shadow-2xs transition cursor-pointer"
                                    title="Record payment for this bill"
                                  >
                                    <CreditCard size={12} />
                                    <span>Record Payment</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenReceiptForBill(b)}
                                    disabled={loadingReceiptBillId === b._id || downloadingBillId === b._id}
                                    className="h-7 px-2 rounded-lg bg-[#EAF4EF] hover:bg-[#d8ece1] text-[#28513D] border border-[#C5DCCE] text-[11px] font-bold flex items-center gap-1 transition cursor-pointer disabled:opacity-60"
                                    title="View receipt"
                                  >
                                    {loadingReceiptBillId === b._id ? (
                                      <Loader2 size={12} className="animate-spin text-[#28513D]" />
                                    ) : (
                                      <FileCheck2 size={12} />
                                    )}
                                    <span>{loadingReceiptBillId === b._id ? "Loading..." : "Receipt"}</span>
                                  </button>
                                )}



                                {/* Secondary Action: View Bill Details */}
                                <button
                                  type="button"
                                  onClick={() => handleOpenDetails(b)}
                                  className="p-1.5 rounded-lg border border-[#EDE8DA] bg-white hover:bg-[#F5F1E8] text-slate-600 hover:text-[#28513D] transition cursor-pointer"
                                  title="View invoice details"
                                >
                                  <Eye size={13} />
                                </button>

                                {/* Secondary Action: Adjust Charges */}
                                <button
                                  type="button"
                                  onClick={() => handleOpenAdjust(b)}
                                  className="p-1.5 rounded-lg border border-[#EDE8DA] bg-white hover:bg-[#F5F1E8] text-slate-600 hover:text-[#28513D] transition cursor-pointer"
                                  title="Adjust charges & discounts"
                                >
                                  <Sliders size={13} />
                                </button>

                                {/* Secondary Action: Download PDF Receipt (if payment made) */}
                                {(b.paidAmount > 0 || b.status === "PAID") && (
                                  <button
                                    type="button"
                                    onClick={() => handleDownloadPdf(b)}
                                    disabled={downloadingBillId === b._id || loadingReceiptBillId === b._id}
                                    className="p-1.5 rounded-lg border border-[#EDE8DA] bg-white hover:bg-[#F5F1E8] text-slate-600 hover:text-[#28513D] transition cursor-pointer disabled:opacity-60"
                                    title="Download PDF Receipt"
                                  >
                                    {downloadingBillId === b._id ? (
                                      <Loader2 size={13} className="animate-spin text-[#28513D]" />
                                    ) : (
                                      <Download size={13} />
                                    )}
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

                {/* Mobile / Tablet Responsive Cards View */}
                <div className="block lg:hidden divide-y divide-[#EDE8DA]">
                  {filteredBills.map((b, bIdx) => {
                    const residentFullName =
                      b.residentFullName ||
                      b.residentName ||
                      (typeof b.userId === "object" && b.userId?.fullName ? b.userId.fullName : null) ||
                      (typeof b.userId === "object" && b.userId?.profile
                        ? `${b.userId.profile.firstName || ""} ${b.userId.profile.lastName || ""}`.trim()
                        : "Resident");

                    const residentMobile = typeof b.userId === "object" ? b.userId?.mobile : "—";
                    const propertyName = typeof b.propertyId === "object" ? b.propertyId?.name : "PG";
                    const roomNumber = typeof b.roomId === "object" ? b.roomId?.roomNumber : "—";
                    const bedNumber = typeof b.bedId === "object" ? b.bedId?.bedNumber : "—";
                    const balance =
                      b.balanceAmount ?? b.outstandingAmount ?? Math.max(0, b.totalAmount - (b.paidAmount || 0));

                    const dueDateCountdown = getDueDateCountdown(
                      b.dueDate,
                      b.status,
                      b.isOverdue,
                      b.overdueDays,
                    );

                    return (
                      <div key={b._id || b.billNumber || `bill-card-${bIdx}`} className="p-4 space-y-3">
                        {/* Top Meta: Invoice # & Status */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono font-bold text-xs text-[#17251D]">
                              #{b.billNumber || b._id.slice(-6)}
                            </span>
                            <span className="text-[11px] text-slate-500">• {b.monthPeriod}</span>
                            {b.dueDate && (
                              <span className="text-[11px] text-slate-500 font-medium">
                                • Due: {formatDueDate(b.dueDate)}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            {dueDateCountdown && (
                              <span
                                className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded border ${dueDateCountdown.tone === "danger"
                                  ? "bg-rose-50 text-rose-700 border-rose-200"
                                  : dueDateCountdown.tone === "warning"
                                    ? "bg-amber-50 text-amber-800 border-amber-200"
                                    : "bg-blue-50 text-blue-700 border-blue-200"
                                  }`}
                              >
                                {dueDateCountdown.label}
                              </span>
                            )}

                            {b.status === "PAID" ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-800 border border-emerald-200">
                                PAID
                              </span>
                            ) : b.status === "OVERDUE" || b.isOverdue ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-50 text-rose-800 border border-rose-200">
                                OVERDUE
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-50 text-amber-800 border border-amber-200">
                                {b.status}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Resident & Room */}
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div>
                            <p className="font-bold text-slate-900">{residentFullName}</p>
                            <p className="text-[11px] text-slate-500 font-mono">{residentMobile}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-slate-800">Rm {roomNumber} • Bed {bedNumber}</p>
                            <p className="text-[11px] text-slate-400">{propertyName}</p>
                          </div>
                        </div>

                        {/* Financial Split */}
                        <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-[#F5F1E8] border border-[#EDE8DA] text-center text-xs">
                          <div>
                            <span className="text-[10px] font-bold uppercase text-slate-500 block">Total</span>
                            <span className="font-bold text-slate-900 mt-0.5 block">
                              ₹{(b.totalAmount || 0).toLocaleString("en-IN")}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold uppercase text-slate-500 block">Paid</span>
                            <span className="font-bold text-slate-700 mt-0.5 block">
                              ₹{(b.paidAmount || 0).toLocaleString("en-IN")}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold uppercase text-slate-500 block">Balance Due</span>
                            <span
                              className={`font-black mt-0.5 block ${balance > 0 ? "text-rose-700" : "text-emerald-700"
                                }`}
                            >
                              ₹{balance.toLocaleString("en-IN")}
                            </span>
                          </div>
                        </div>

                        {/* Action Toolbar */}
                        <div className="flex items-center justify-between gap-2 pt-1">
                          {balance > 0 ? (
                            <button
                              type="button"
                              onClick={() => handleOpenRecordPayment(b)}
                              className="flex-1 h-8 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition"
                            >
                              <CreditCard size={13} />
                              <span>Record Payment</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleOpenReceiptForBill(b)}
                              disabled={loadingReceiptBillId === b._id || downloadingBillId === b._id}
                              className="flex-1 h-8 rounded-xl bg-[#EAF4EF] hover:bg-[#d8ece1] text-[#28513D] border border-[#C5DCCE] text-xs font-bold flex items-center justify-center gap-1.5 transition disabled:opacity-60 cursor-pointer"
                            >
                              {loadingReceiptBillId === b._id ? (
                                <Loader2 size={13} className="animate-spin text-[#28513D]" />
                              ) : (
                                <FileCheck2 size={13} />
                              )}
                              <span>{loadingReceiptBillId === b._id ? "Loading..." : "View Receipt"}</span>
                            </button>
                          )}

                          <div className="flex items-center gap-1">
                            {/* Mobile Download Receipt PDF button */}
                            {(b.paidAmount > 0 || b.status === "PAID") && (
                              <button
                                type="button"
                                onClick={() => handleDownloadPdf(b)}
                                disabled={downloadingBillId === b._id || loadingReceiptBillId === b._id}
                                className="p-2 rounded-xl border border-[#EDE8DA] bg-white text-slate-600 hover:text-[#28513D] transition cursor-pointer disabled:opacity-60"
                                title="Download PDF Receipt"
                              >
                                {downloadingBillId === b._id ? (
                                  <Loader2 size={14} className="animate-spin text-[#28513D]" />
                                ) : (
                                  <Download size={14} />
                                )}
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => handleOpenDetails(b)}
                              className="p-2 rounded-xl border border-[#EDE8DA] bg-white text-slate-600 hover:text-[#28513D]"
                              title="Invoice Details"
                            >
                              <Eye size={14} />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenAdjust(b)}
                              className="p-2 rounded-xl border border-[#EDE8DA] bg-white text-slate-600 hover:text-[#28513D]"
                              title="Adjust Charges"
                            >
                              <Sliders size={14} />
                            </button>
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

      {/* Modals - Preserved functionality & workflows */}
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
