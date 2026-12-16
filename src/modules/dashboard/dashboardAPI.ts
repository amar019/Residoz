import { api } from "../../lib/axios";
import type { ApiResponse } from "../../types/api.types";
import type {
  DashboardAnalyticsData,
  DashboardAnalyticsQueryParams,
} from "../../types/analytics.types";

/**
 * GET /api/pg/analytics
 * Required Role: PG_ADMIN
 * Query Parameters:
 *   - propertyId (optional string): filter analytics for a specific property
 *   - month (optional string, YYYY-MM): billing cycle month; defaults to current month
 */
export const getDashboardAnalyticsAPI = async (
  params?: DashboardAnalyticsQueryParams,
): Promise<ApiResponse<DashboardAnalyticsData>> => {
  const queryParams: Record<string, string> = {};

  if (params?.propertyId && params.propertyId !== "ALL") {
    queryParams.propertyId = params.propertyId;
  }
  if (params?.month && params.month.trim()) {
    queryParams.month = params.month.trim();
  }

  // Only pass params object if there are active keys
  const config = Object.keys(queryParams).length > 0 ? { params: queryParams } : {};
  const response = await api.get<ApiResponse<DashboardAnalyticsData>>(
    "/api/pg/analytics",
    config,
  );
  return response.data;
};

