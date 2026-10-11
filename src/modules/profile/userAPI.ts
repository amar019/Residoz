import { api } from "../../lib/axios";
import type { ApiResponse } from "../../types/api.types";
import type {
  CurrentUserResponseData,
  UpdateProfileDTO,
  UserProfileDetails,
  TenantDetails,
} from "../../types/management.types";

/**
 * GET /api/users/me
 * Auth Required: Bearer Token (SUPER_ADMIN, PG_ADMIN, PG_USER)
 * Retrieve current user details, profile info, and assigned tenant info.
 */
export const getCurrentUserAPI = async (): Promise<ApiResponse<CurrentUserResponseData>> => {
  const response = await api.get<ApiResponse<CurrentUserResponseData>>("/api/users/me");
  return response.data;
};

/**
 * PATCH /api/users/me/profile
 * Auth Required: Bearer Token
 * Update profile details of logged-in user.
 */
export const updateMyProfileAPI = async (
  profileData: UpdateProfileDTO,
): Promise<ApiResponse<UserProfileDetails>> => {
  const response = await api.patch<ApiResponse<UserProfileDetails>>(
    "/api/users/me/profile",
    profileData,
  );
  return response.data;
};

/**
 * GET /api/tenants/me
 * Auth Required: Bearer Token (PG_ADMIN or PG_USER)
 * Retrieve tenant organization profile for the logged-in user. Derived strictly from req.user.tenantId.
 */
export const getMyTenantAPI = async (): Promise<ApiResponse<TenantDetails>> => {
  const response = await api.get<ApiResponse<TenantDetails>>("/api/tenants/me");
  return response.data;
};
