import { api } from "../../lib/axios";
import type { ApiResponse } from "../../types/api.types";
import type {
  AdminSubscriptionSummary,
  AdminPendingPaymentsResponseData,
  VerifyAndActivateResponseData,
  SubscriptionPlan,
  CreatePlanDTO,
  UpdatePlanDTO,
  TenantSubscriptionInspectionData,
} from "../../types/subscription.types";

/**
 * 15. Super Admin Subscription Management (/api/admin/subscriptions)
 * Protected exclusively for platform SUPER_ADMIN.
 * Alias route supported: /api/admin/subscription
 */

/**
 * GET /api/admin/subscriptions/summary
 * Global platform analytics: total active paid subscriptions, active trials,
 * pending payment verifications, expired accounts, and active plans count.
 */
export const getAdminSubscriptionSummaryAPI = async (): Promise<
  ApiResponse<AdminSubscriptionSummary>
> => {
  const response = await api.get<ApiResponse<AdminSubscriptionSummary>>(
    "/api/admin/subscriptions/summary",
  );
  return response.data;
};

/**
 * GET /api/admin/subscriptions/pending-payments
 * Paginated review queue of all pending offline UPI payments awaiting Super Admin verification against bank statements.
 */
export const getAdminPendingPaymentsAPI = async (
  page = 1,
  limit = 20,
): Promise<ApiResponse<AdminPendingPaymentsResponseData>> => {
  const response = await api.get<ApiResponse<AdminPendingPaymentsResponseData>>(
    "/api/admin/subscriptions/pending-payments",
    {
      params: { page, limit },
    },
  );
  return response.data;
};

/**
 * POST /api/admin/subscriptions/payments/:paymentId/verify-and-activate
 * Validates bank statement, marks payment APPROVED, executes Early Renewal Stacking (Rule 4),
 * transitions subscription to ACTIVE, and dispatches push and in-app notifications to PG Admins.
 */
export const verifyAndActivatePaymentAPI = async (
  paymentId: string,
  adminNotes?: string,
): Promise<ApiResponse<VerifyAndActivateResponseData>> => {
  const response = await api.post<ApiResponse<VerifyAndActivateResponseData>>(
    `/api/admin/subscriptions/payments/${paymentId}/verify-and-activate`,
    { adminNotes },
  );
  return response.data;
};

/**
 * POST /api/admin/subscriptions/payments/:paymentId/reject
 * Rejects an unverified or invalid payment attempt with an explanation reason and alerts PG Admin to correct details.
 */
export const rejectSubscriptionPaymentAPI = async (
  paymentId: string,
  rejectionReason: string,
): Promise<ApiResponse<{ _id: string; status: "REJECTED"; rejectionReason: string }>> => {
  const response = await api.post<ApiResponse<{ _id: string; status: "REJECTED"; rejectionReason: string }>>(
    `/api/admin/subscriptions/payments/${paymentId}/reject`,
    { rejectionReason },
  );
  return response.data;
};

/**
 * GET /api/admin/subscriptions/tenants/:tenantId
 * Inspects a specific tenant's complete subscription status, configured bed counts, active properties, and full transaction history.
 */
export const getTenantSubscriptionDetailsAPI = async (
  tenantId: string,
): Promise<ApiResponse<TenantSubscriptionInspectionData>> => {
  const response = await api.get<ApiResponse<TenantSubscriptionInspectionData>>(
    `/api/admin/subscriptions/tenants/${tenantId}`,
  );
  return response.data;
};

/**
 * GET /api/admin/subscriptions/plans
 * Lists all platform subscription plan tiers for Super Admin management.
 */
export const getAdminSubscriptionPlansAPI = async (): Promise<
  ApiResponse<SubscriptionPlan[]>
> => {
  const response = await api.get<ApiResponse<SubscriptionPlan[]>>(
    "/api/admin/subscriptions/plans",
  );
  return response.data;
};

/**
 * POST /api/admin/subscriptions/plans
 * Super Admin create subscription plan tier
 */
export const createSubscriptionPlanAPI = async (
  planData: CreatePlanDTO,
): Promise<ApiResponse<SubscriptionPlan>> => {
  const response = await api.post<ApiResponse<SubscriptionPlan>>(
    "/api/admin/subscriptions/plans",
    planData,
  );
  return response.data;
};

/**
 * PATCH /api/admin/subscriptions/plans/:planId
 * Super Admin update subscription plan tier
 */
export const updateSubscriptionPlanAPI = async (
  planId: string,
  planData: UpdatePlanDTO,
): Promise<ApiResponse<SubscriptionPlan>> => {
  const response = await api.patch<ApiResponse<SubscriptionPlan>>(
    `/api/admin/subscriptions/plans/${planId}`,
    planData,
  );
  return response.data;
};

