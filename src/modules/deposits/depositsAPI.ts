import { api } from "../../lib/axios";
import type { ApiResponse } from "../../types/api.types";
import type {
  DepositRecord,
  DepositListResponse,
  DepositQueryParams,
  RecordDepositPaymentDTO,
  ProcessDepositRefundDTO,
} from "../../types/deposit.types";

/**
 * 1. GET /api/pg/deposits
 * Required Role: PG_ADMIN
 * List all security deposit records across properties with financial summary metrics & resident details.
 * Alias: GET /api/pg/deposit
 */
export const getDepositsAPI = async (
  params?: DepositQueryParams,
): Promise<ApiResponse<DepositListResponse>> => {
  const queryParams: Record<string, string | number> = {};
  if (params?.propertyId) queryParams.propertyId = params.propertyId;
  if (params?.userId) queryParams.userId = params.userId;
  if (params?.status && params.status !== "ALL") queryParams.status = params.status;
  if (params?.search) queryParams.search = params.search;
  if (params?.page) queryParams.page = params.page;
  if (params?.limit) queryParams.limit = params.limit;

  const response = await api.get<ApiResponse<DepositListResponse>>("/api/pg/deposits", {
    params: queryParams,
  });
  return response.data;
};

/**
 * 2. GET /api/pg/deposits/:depositId
 * Required Role: PG_ADMIN
 * Get full details of a specific deposit record including property, building, room, bed, and resident profile information.
 * Alias: GET /api/pg/deposit/:depositId
 */
export const getDepositByIdAPI = async (
  depositId: string,
): Promise<ApiResponse<DepositRecord>> => {
  const response = await api.get<ApiResponse<DepositRecord>>(
    `/api/pg/deposits/${depositId}`,
  );
  return response.data;
};

/**
 * 3. POST /api/pg/deposits/:depositId/pay
 * Required Role: PG_ADMIN
 * Record collection of deposit money (full or partial) from a resident.
 * Business Rules:
 * - Updates paidAmount.
 * - If paidAmount >= depositAmount, transitions status to PAID; if partial, transitions to PARTIALLY_PAID.
 * - Automatically assigns a unique receipt number (DEP-YYYYMMDD-XXXX).
 * - Creates a corresponding audit entry in FinancialTransactionModel with type DEPOSIT_PAID.
 */
export const recordDepositPaymentAPI = async (
  depositId: string,
  payload: RecordDepositPaymentDTO,
): Promise<ApiResponse<{ deposit: DepositRecord; receiptNumber?: string; message?: string }>> => {
  const response = await api.post<ApiResponse<{ deposit: DepositRecord; receiptNumber?: string; message?: string }>>(
    `/api/pg/deposits/${depositId}/pay`,
    payload,
  );
  return response.data;
};

/**
 * 4. POST /api/pg/deposits/:depositId/refund
 * Required Role: PG_ADMIN
 * Process security deposit refund and/or damage deductions when a resident checks out.
 * Business Rules:
 * - Ensures refundAmount + deductionAmount <= paidAmount.
 * - Sets status to REFUNDED (or DEDUCTED if total amount was retained).
 * - Records refundDate, refundProcessedBy, and reasonings.
 * - Creates a corresponding audit entry in FinancialTransactionModel with type DEPOSIT_REFUNDED.
 */
export const processDepositRefundAPI = async (
  depositId: string,
  payload: ProcessDepositRefundDTO,
): Promise<ApiResponse<DepositRecord>> => {
  const response = await api.post<ApiResponse<DepositRecord>>(
    `/api/pg/deposits/${depositId}/refund`,
    payload,
  );
  return response.data;
};

