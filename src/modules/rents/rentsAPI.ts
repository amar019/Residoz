import { api } from "../../lib/axios";
import type { ApiResponse } from "../../types/api.types";
import {
  PAYMENT_TIMEOUT_MS,
  buildIdempotencyHeaders,
} from "../../utils/idempotency";
import type {
  RentBill,
  RentReminderItem,
  GenerateRentBillsDTO,
  GenerateRentBillsResponse,
  RentBillQueryParams,
  ResidentGroupedDues,
  ResidentGroupedDuesQueryParams,
  UpdateBillChargesDTO,
  RecordPaymentDTO,
  RecordPaymentResponse,
  RecordResidentPaymentDTO,
  RecordResidentPaymentResponse,
  CancelPaymentDTO,
  CancelPaymentResponse,
  PaymentReceipt,
  PaymentTransaction,
  PaymentHistoryQueryParams,
} from "../../types/rent.types";

/**
 * 1. POST /api/pg/rents/bills/generate
 * Required Role: PG_ADMIN
 * Batch or single generate monthly rent bills for period (monthPeriod e.g., "2026-10", propertyId?, userId?).
 * Reads financial settings directly from occupied beds.
 * Enforces duplicate rent generation protection per user per period.
 * Generates RENT_GENERATED audit log.
 */
export const generateRentBillsAPI = async (
  payload: GenerateRentBillsDTO,
): Promise<ApiResponse<GenerateRentBillsResponse>> => {
  const response = await api.post<ApiResponse<GenerateRentBillsResponse>>(
    "/api/pg/rents/bills/generate",
    payload,
  );
  return response.data;
};

/**
 * 2. GET /api/pg/rents/bills
 * Required Role: PG_ADMIN
 * List and filter rent bills (propertyId, userId, roomId, bedId, monthPeriod, status, isOverdue).
 * Automatically syncs overdue statuses.
 */
export const getRentBillsAPI = async (
  params?: RentBillQueryParams,
): Promise<ApiResponse<RentBill[]>> => {
  const queryParams: Record<string, string> = {};
  if (params?.propertyId) queryParams.propertyId = params.propertyId;
  if (params?.userId) queryParams.userId = params.userId;
  if (params?.roomId) queryParams.roomId = params.roomId;
  if (params?.bedId) queryParams.bedId = params.bedId;
  if (params?.monthPeriod) queryParams.monthPeriod = params.monthPeriod;
  if (params?.status && params.status !== "ALL") queryParams.status = params.status;
  if (params?.isOverdue !== undefined && params.isOverdue !== "") {
    queryParams.isOverdue = String(params.isOverdue);
  }
  if (params?.unpaidOnly !== undefined && params.unpaidOnly !== "") {
    queryParams.unpaidOnly = String(params.unpaidOnly);
  }
  if (params?.groupBy) {
    queryParams.groupBy = params.groupBy;
  }

  const response = await api.get<ApiResponse<RentBill[]>>(
    "/api/pg/rents/bills",
    {
      params: queryParams,
    },
  );
  return response.data;
};

/**
 * 2b. GET /api/pg/rents/bills/by-resident
 * Required Role: PG_ADMIN
 * Resident-grouped dues view (1 row per resident with chronological bills[]).
 */
export const getRentBillsByResidentAPI = async (
  params?: ResidentGroupedDuesQueryParams,
): Promise<ApiResponse<ResidentGroupedDues[]>> => {
  const queryParams: Record<string, string> = {};
  if (params?.propertyId) queryParams.propertyId = params.propertyId;
  if (params?.status && params.status !== "ALL") queryParams.status = params.status;
  if (params?.unpaidOnly !== undefined) {
    queryParams.unpaidOnly = String(params.unpaidOnly);
  }
  if (params?.search?.trim()) queryParams.search = params.search.trim();

  const response = await api.get<ApiResponse<ResidentGroupedDues[]>>(
    "/api/pg/rents/bills/by-resident",
    {
      params: queryParams,
    },
  );
  return response.data;
};

/**
 * 3. GET /api/pg/rents/bills/reminders
 * Required Role: PG_ADMIN
 * List rent reminders and overdue bill tracking with calculation of overdue days.
 */
export const getRentRemindersAPI = async (): Promise<
  ApiResponse<RentReminderItem[]>
> => {
  const response = await api.get<ApiResponse<RentReminderItem[]>>(
    "/api/pg/rents/bills/reminders",
  );
  return response.data;
};

/**
 * 4. GET /api/pg/rents/bills/:billId
 * Required Role: PG_ADMIN
 * Get bill record details by ID.
 */
export const getRentBillByIdAPI = async (
  billId: string,
): Promise<ApiResponse<RentBill>> => {
  const response = await api.get<ApiResponse<RentBill>>(
    `/api/pg/rents/bills/${billId}`,
  );
  return response.data;
};

/**
 * 5. PATCH /api/pg/rents/bills/:billId/charges
 * Required Role: PG_ADMIN
 * Modify charges, late fees, or discounts (additionalCharges, additionalChargesReason, discountAmount, discountReason, lateFee, notes).
 * Recalculates total and outstanding balance.
 */
export const updateBillChargesAPI = async (
  billId: string,
  payload: UpdateBillChargesDTO,
): Promise<ApiResponse<RentBill>> => {
  const response = await api.patch<ApiResponse<RentBill>>(
    `/api/pg/rents/bills/${billId}/charges`,
    payload,
  );
  return response.data;
};

/**
 * 6. POST /api/pg/rents/bills/:billId/pay
 * Required Role: PG_ADMIN
 * Record full or partial payment (amount, paymentMethod, referenceNumber?, paymentDate?, notes?).
 * Business Rules: Prevents overpayment (amount > outstandingAmount returns 400 Bad Request).
 * Atomically updates paidAmount, outstandingAmount, and status (PARTIALLY_PAID | PAID),
 * and creates PaymentTransaction, Receipt, and FinancialTransaction audit log.
 */
export const recordBillPaymentAPI = async (
  billId: string,
  payload: RecordPaymentDTO,
  idempotencyKey?: string,
): Promise<ApiResponse<RecordPaymentResponse>> => {
  const response = await api.post<ApiResponse<RecordPaymentResponse>>(
    `/api/pg/rents/bills/${billId}/pay`,
    payload,
    {
      headers: buildIdempotencyHeaders(idempotencyKey),
      timeout: PAYMENT_TIMEOUT_MS,
    },
  );
  return response.data;
};

/**
 * 6b. POST /api/pg/rents/residents/:userId/pay
 * Required Role: PG_ADMIN
 * Record a single lump-sum payment for a resident and settle unpaid bills in FIFO order.
 */
export const recordResidentPaymentAPI = async (
  userId: string,
  payload: RecordResidentPaymentDTO,
  idempotencyKey?: string,
): Promise<ApiResponse<RecordResidentPaymentResponse>> => {
  const response = await api.post<ApiResponse<RecordResidentPaymentResponse>>(
    `/api/pg/rents/residents/${userId}/pay`,
    payload,
    {
      headers: buildIdempotencyHeaders(idempotencyKey),
      timeout: PAYMENT_TIMEOUT_MS,
    },
  );
  return response.data;
};

/**
 * 6c. GET /api/pg/rents/payments
 * Required Role: PG_ADMIN
 * Retrieve payment transactions history log filtered by billId, userId, propertyId, or status.
 */
export const getPaymentTransactionsAPI = async (
  params?: PaymentHistoryQueryParams,
): Promise<ApiResponse<PaymentTransaction[]>> => {
  const queryParams: Record<string, string> = {};
  if (params?.billId) queryParams.billId = params.billId;
  if (params?.userId) queryParams.userId = params.userId;
  if (params?.propertyId) queryParams.propertyId = params.propertyId;
  if (params?.status && params.status !== "ALL") queryParams.status = params.status;

  const response = await api.get<ApiResponse<PaymentTransaction[]>>(
    "/api/pg/rents/payments",
    {
      params: queryParams,
    },
  );
  return response.data;
};

/**
 * 7. POST /api/pg/rents/payments/:paymentId/cancel
 * Required Role: PG_ADMIN
 * Cancel/reverse payment transaction (reason).
 * Atomically reverses payment balance on rent record, marks original transaction REVERSED,
 * creates negative REVERSAL transaction entry, and logs PAYMENT_REVERSED in financial audit trail without deleting history.
 */
export const cancelPaymentAPI = async (
  paymentId: string,
  payload: CancelPaymentDTO,
  idempotencyKey?: string,
): Promise<ApiResponse<CancelPaymentResponse>> => {
  const response = await api.post<ApiResponse<CancelPaymentResponse>>(
    `/api/pg/rents/payments/${paymentId}/cancel`,
    payload,
    {
      headers: buildIdempotencyHeaders(idempotencyKey),
      timeout: PAYMENT_TIMEOUT_MS,
    },
  );
  return response.data;
};

/**
 * 8. GET /api/pg/rents/receipts/:identifier
 * Required Role: PG_ADMIN
 * Retrieve structured JSON payment receipt populated with tenant, property, resident, and payment details
 * (identifier can be receiptNumber, paymentId, or receiptId).
 */
export const getReceiptByIdentifierAPI = async (
  identifier: string,
): Promise<ApiResponse<PaymentReceipt>> => {
  const response = await api.get<ApiResponse<PaymentReceipt>>(
    `/api/pg/rents/receipts/${encodeURIComponent(identifier)}`,
  );
  return response.data;
};

/**
 * Alias for getReceiptByIdentifierAPI to support payment receipt fetch by ID/number
 */
export const getPaymentReceiptAPI = getReceiptByIdentifierAPI;

/**
 * 9. GET /api/pg/rents/receipts/:identifier/pdf
 * Required Role: PG_ADMIN
 * Download/stream styled A4 PDF payment receipt document directly (Content-Type: application/pdf).
 */
export const getReceiptPdfBlobAPI = async (
  identifier: string,
): Promise<Blob> => {
  const response = await api.get(
    `/api/pg/rents/receipts/${encodeURIComponent(identifier)}/pdf`,
    {
      responseType: "blob",
    },
  );
  return response.data;
};

/**
 * Helper to download PDF receipt directly in browser with safe error parsing
 */
export const downloadReceiptPdfAPI = async (
  identifier: string,
  filename?: string,
): Promise<void> => {
  try {
    const blob = await getReceiptPdfBlobAPI(identifier);
    // If server returned error JSON formatted as blob
    if (blob.type === "application/json") {
      const text = await blob.text();
      try {
        const json = JSON.parse(text);
        if (json?.message || json?.error) {
          throw new Error(json.message || "Failed to download receipt PDF.");
        }
      } catch (parseErr) {
        if (parseErr instanceof Error && parseErr.message !== "Failed to download receipt PDF.") {
          // non-json
        } else {
          throw parseErr;
        }
      }
    }
    const blobUrl = window.URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = blobUrl;
    anchor.download = filename || `Receipt-${identifier}.pdf`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.URL.revokeObjectURL(blobUrl);
  } catch (err: any) {
    if (err?.response?.data instanceof Blob) {
      try {
        const text = await err.response.data.text();
        const json = JSON.parse(text);
        if (json?.message) {
          err.message = json.message;
          if (err.response) err.response.data = json;
        }
      } catch {
        // ignore
      }
    }
    throw err;
  }
};
