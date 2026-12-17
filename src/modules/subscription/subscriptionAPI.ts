import { api } from "../../lib/axios";
import type { ApiResponse } from "../../types/api.types";
import type {
  SubscriptionStatusData,
  SubscriptionPlan,
  PaymentIntentData,
  SubmitPaymentDTO,
  SubmitPaymentResponseData,
  SubscriptionPaymentHistoryItem,
} from "../../types/subscription.types";

/**
 * 14. Subscription & Billing Endpoints (PG Admin) (/api/pg/subscription)
 * Alias route supported: /api/pg/subscriptions
 */

/**
 * GET /api/pg/subscription/status
 * Retrieves current subscription lifecycle state (TRIAL, ACTIVE, PENDING_VERIFICATION, GRACE_PERIOD, EXPIRED),
 * days remaining, trial/period dates, live configured bed count, active property count,
 * current plan details, and smart plan recommendations.
 */
export const getSubscriptionStatusAPI = async (): Promise<
  ApiResponse<SubscriptionStatusData>
> => {
  const response = await api.get<ApiResponse<SubscriptionStatusData>>(
    "/api/pg/subscription/status",
  );
  return response.data;
};

/**
 * GET /api/pg/subscription/plans
 * Lists all active subscription plan tiers available for purchase, sorted by display order and price.
 */
export const getSubscriptionPlansAPI = async (): Promise<
  ApiResponse<SubscriptionPlan[]>
> => {
  const response = await api.get<ApiResponse<SubscriptionPlan[]>>(
    "/api/pg/subscription/plans",
  );
  return response.data;
};

/**
 * GET /api/pg/subscription/payment-intent?planId=:planId
 * Generates dynamic UPI payment intent, payee VPA, payee business name, exact amount,
 * transaction reference note, and NPCI-compliant upi://pay deep link for one-tap payments on mobile apps.
 */
export const getPaymentIntentAPI = async (
  planId: string,
): Promise<ApiResponse<PaymentIntentData>> => {
  const response = await api.get<ApiResponse<PaymentIntentData>>(
    "/api/pg/subscription/payment-intent",
    {
      params: { planId },
    },
  );
  return response.data;
};

/**
 * POST /api/pg/subscription/submit-payment
 * Submits manual UPI payment details with transaction reference (UTR) and optional receipt screenshot proof
 * for Super Admin verification. Transitions subscription to PENDING_VERIFICATION without interrupting operations.
 */
export const submitPaymentAPI = async (
  dto: SubmitPaymentDTO,
): Promise<ApiResponse<SubmitPaymentResponseData>> => {
  const cleanUtr = dto.utrNumber?.trim().toUpperCase();
  const cleanNotes = dto.notes?.trim();
  const cleanDate = dto.paymentDate?.trim();

  if (dto.screenshot) {
    const formData = new FormData();
    formData.append("planId", dto.planId);
    if (cleanUtr) formData.append("utrNumber", cleanUtr);
    if (cleanDate) formData.append("paymentDate", cleanDate);
    if (cleanNotes) formData.append("notes", cleanNotes);
    formData.append("screenshot", dto.screenshot);

    const response = await api.post<ApiResponse<SubmitPaymentResponseData>>(
      "/api/pg/subscription/submit-payment",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    );
    return response.data;
  }

  // JSON submission fallback
  const jsonBody: Record<string, string> = {
    planId: dto.planId,
  };
  if (cleanUtr) jsonBody.utrNumber = cleanUtr;
  if (cleanDate) jsonBody.paymentDate = cleanDate;
  if (cleanNotes) jsonBody.notes = cleanNotes;

  const response = await api.post<ApiResponse<SubmitPaymentResponseData>>(
    "/api/pg/subscription/submit-payment",
    jsonBody,
  );
  return response.data;
};

/**
 * GET /api/pg/subscription/payment-history
 * Retrieves historical subscription payment submissions, verification dates, approver details, and rejection reasons.
 */
export const getPaymentHistoryAPI = async (): Promise<
  ApiResponse<SubscriptionPaymentHistoryItem[]>
> => {
  const response = await api.get<ApiResponse<SubscriptionPaymentHistoryItem[]>>(
    "/api/pg/subscription/payment-history",
  );
  return response.data;
};

