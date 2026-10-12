import { api } from "../../lib/axios";
import type { ApiResponse } from "../../types/api.types";
import type {
  ResidentRegisterDTO,
  ResidentRegisterResponse,
  ResidentDashboardData,
  ResidentRentRecordsQueryParams,
} from "../../types/resident.types";
import type { RentBill } from "../../types/rent.types";

/**
 * POST /api/resident/auth/register
 * Register a new resident user.
 * Requires: tenantCode, mobile, password, firstName, and lastName.
 * Dynamically attaches the user to the correct tenant context.
 */
export const registerResidentAPI = async (
  payload: ResidentRegisterDTO,
): Promise<ApiResponse<ResidentRegisterResponse>> => {
  const response = await api.post<ApiResponse<ResidentRegisterResponse>>(
    "/api/resident/auth/register",
    payload,
  );
  return response.data;
};

/**
 * GET /api/resident/dashboard
 * Required Role: PG_USER
 * Fetch resident's dashboard details including personal profile and
 * current active bed assignment (which includes current room, bed, and financial terms).
 */
export const getResidentDashboardAPI = async (): Promise<
  ApiResponse<ResidentDashboardData>
> => {
  const response = await api.get<ApiResponse<ResidentDashboardData>>(
    "/api/resident/dashboard",
  );
  return response.data;
};

/**
 * GET /api/resident/rent-records
 * Required Role: PG_USER
 * Fetch rent and bill history for the logged-in resident user.
 * Accepts optional status (e.g., PENDING, PAID, PARTIALLY_PAID, OVERDUE) or monthPeriod filters.
 */
export const getResidentRentRecordsAPI = async (
  params?: ResidentRentRecordsQueryParams,
): Promise<ApiResponse<RentBill[]>> => {
  const queryParams: Record<string, string> = {};
  if (params?.status && params.status !== "ALL") {
    queryParams.status = params.status;
  }
  if (params?.monthPeriod) {
    queryParams.monthPeriod = params.monthPeriod;
  }

  const response = await api.get<ApiResponse<RentBill[]>>(
    "/api/resident/rent-records",
    {
      params: queryParams,
    },
  );
  return response.data;
};
