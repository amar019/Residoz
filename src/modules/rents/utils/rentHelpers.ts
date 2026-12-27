import type {
  RentBill,
  RentBillStatus,
  RentReceipt,
} from "../../../types/rent.types";
import { getRentBillByIdAPI } from "../rentsAPI";
import { parseCalendarDate } from "../../../utils/dateUtils";

export const getLastMonthPeriod = (): string => {
  const d = new Date();
  d.setMonth(d.getMonth() - 1);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
};

export const getDueDateCountdown = (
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
  const dueMidnight = new Date(
    parsed.year,
    parsed.month,
    parsed.date,
  ).getTime();
  const nowMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  const diffDays = Math.round(
    (dueMidnight - nowMidnight) / (1000 * 60 * 60 * 24),
  );

  if (diffDays < 0 || isOverdue || status === "OVERDUE") {
    const days =
      overdueDays && overdueDays > 0 ? overdueDays : Math.abs(diffDays) || 1;
    return { label: `${days}d overdue`, tone: "danger" as const };
  }
  if (diffDays === 0) return { label: "Due today", tone: "warning" as const };
  if (diffDays === 1)
    return { label: "Due tomorrow", tone: "warning" as const };
  return { label: `Due in ${diffDays}d`, tone: "info" as const };
};

export const createReceiptFromBillAndPayment = (
  billRecord: RentBill,
  pmt?: any,
): RentReceipt => {
  const residentName =
    typeof billRecord.userId === "object" && billRecord.userId?.profile
      ? `${billRecord.userId.profile.firstName || ""} ${billRecord.userId.profile.lastName || ""}`.trim()
      : typeof billRecord.userId === "object" &&
          (billRecord.userId as any)?.fullName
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
    typeof billRecord.propertyId === "object"
      ? billRecord.propertyId?.address
      : undefined;
  const propContact =
    typeof billRecord.propertyId === "object"
      ? billRecord.propertyId?.contact
      : undefined;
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

  const pmtMethod = pmt?.paymentMethod || pmt?.paymentMode || "CASH";
  const refNum =
    pmt?.referenceNumber || pmt?.transactionReference || undefined;

  const rcptId =
    (typeof pmt?.receiptNumber === "string" && pmt.receiptNumber.trim()) ||
    (typeof pmt?.receiptId === "string" && pmt.receiptId.trim()) ||
    (typeof pmt?.receiptId === "object" && pmt.receiptId?.receiptNumber) ||
    (billRecord.billNumber
      ? billRecord.billNumber.replace("BILL-", "RCPT-")
      : null) ||
    `RCPT-${billRecord._id.slice(-8).toUpperCase()}`;

  const paymentId =
    (typeof pmt?.paymentId === "string" && pmt.paymentId.trim()) ||
    (typeof pmt?._id === "string" && pmt._id.trim()) ||
    (typeof pmt?.id === "string" && pmt.id.trim()) ||
    billRecord._id;

  return {
    _id: rcptId,
    receiptNumber:
      (typeof pmt?.receiptNumber === "string" && pmt.receiptNumber.trim()) ||
      rcptId,
    amount: paidAmt,
    paymentMethod: pmtMethod,
    referenceNumber: refNum,
    paymentDate: pmtDate,
    status: (pmt?.status as any) || "COMPLETED",
    notes: pmt?.notes || billRecord.notes,
    paymentId,
    property: {
      _id:
        typeof billRecord.propertyId === "object"
          ? billRecord.propertyId?._id
          : (billRecord.propertyId as string),
      name: propName,
      address: propAddress,
      contact: propContact,
    },
    resident: {
      _id:
        typeof billRecord.userId === "object"
          ? billRecord.userId?._id
          : (billRecord.userId as string),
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

export const extractIdentifierFromPayment = (pmt: any): string | null => {
  if (!pmt) return null;
  if (typeof pmt === "string" && pmt.trim()) return pmt.trim();

  if (typeof pmt.receiptNumber === "string" && pmt.receiptNumber.trim()) {
    return pmt.receiptNumber.trim();
  }
  if (typeof pmt.receiptId === "string" && pmt.receiptId.trim()) {
    return pmt.receiptId.trim();
  }
  if (typeof pmt.receiptId === "object" && pmt.receiptId !== null) {
    if (
      typeof pmt.receiptId.receiptNumber === "string" &&
      pmt.receiptId.receiptNumber.trim()
    ) {
      return pmt.receiptId.receiptNumber.trim();
    }
    if (typeof pmt.receiptId._id === "string" && pmt.receiptId._id.trim()) {
      return pmt.receiptId._id.trim();
    }
    if (typeof pmt.receiptId.id === "string" && pmt.receiptId.id.trim()) {
      return pmt.receiptId.id.trim();
    }
  }
  if (typeof pmt.receipt === "string" && pmt.receipt.trim()) {
    return pmt.receipt.trim();
  }
  if (typeof pmt.receipt === "object" && pmt.receipt !== null) {
    if (
      typeof pmt.receipt.receiptNumber === "string" &&
      pmt.receipt.receiptNumber.trim()
    ) {
      return pmt.receipt.receiptNumber.trim();
    }
    if (typeof pmt.receipt._id === "string" && pmt.receipt._id.trim()) {
      return pmt.receipt._id.trim();
    }
    if (typeof pmt.receipt.id === "string" && pmt.receipt.id.trim()) {
      return pmt.receipt.id.trim();
    }
  }
  if (typeof pmt.paymentId === "string" && pmt.paymentId.trim()) {
    return pmt.paymentId.trim();
  }
  if (typeof pmt._id === "string" && pmt._id.trim()) return pmt._id.trim();
  if (typeof pmt.id === "string" && pmt.id.trim()) return pmt.id.trim();
  if (typeof pmt.transactionId === "string" && pmt.transactionId.trim()) {
    return pmt.transactionId.trim();
  }
  return null;
};

export const getPaymentsArray = (data: any): any[] => {
  if (!data || typeof data !== "object") return [];
  if (Array.isArray(data.payments) && data.payments.length > 0)
    return data.payments;
  if (Array.isArray(data.paymentHistory) && data.paymentHistory.length > 0)
    return data.paymentHistory;
  if (Array.isArray(data.transactions) && data.transactions.length > 0)
    return data.transactions;
  if (
    Array.isArray(data.paymentTransactions) &&
    data.paymentTransactions.length > 0
  )
    return data.paymentTransactions;
  if (Array.isArray(data.receipts) && data.receipts.length > 0)
    return data.receipts;
  if (data.bill) return getPaymentsArray(data.bill);
  if (data.data) return getPaymentsArray(data.data);
  return [];
};

export const resolveBillReceiptInfo = async (
  bill: RentBill,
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

  // 2. Fetch full bill record from API (list doesn't include populated payments)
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
          ((fullBillData as any).bill
            ? extractIdentifierFromPayment((fullBillData as any).bill)
            : null);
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
      console.warn(
        "Could not retrieve full bill details for receipt resolution:",
        err,
      );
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
