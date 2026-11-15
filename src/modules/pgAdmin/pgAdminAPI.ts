import { api } from "../../lib/axios";
import type { ApiResponse } from "../../types/api.types";
import type {
  TenantDetails,
  UpdatePgTenantDTO,
  CreatePgUserDTO,
  OnboardPgUserResponseData,
  PgResidentUser,
  UpdateProfileDTO,
  UserStatus,
  GetPgUsersQueryParams,
  VerifyResidentIdProofDTO,
} from "../../types/management.types";

/**
 * GET /api/pg/me
 * Required Role: PG_ADMIN
 * Get assigned PG tenant details.
 */
export const getPgMeAPI = async (): Promise<ApiResponse<TenantDetails>> => {
  const response = await api.get<ApiResponse<TenantDetails>>("/api/pg/me");
  return response.data;
};

/**
 * PATCH /api/pg/me
 * Required Role: PG_ADMIN
 * Update assigned PG tenant name or contact phone.
 */
export const updatePgMeAPI = async (
  data: UpdatePgTenantDTO,
): Promise<ApiResponse<TenantDetails>> => {
  const response = await api.patch<ApiResponse<TenantDetails>>("/api/pg/me", data);
  return response.data;
};

/**
 * POST /api/pg/users
 * Required Role: PG_ADMIN
 * Onboard a new tenant resident/seeker (PG_USER) into the PG Admin's tenant organization.
 */
export const createPgUserAPI = async (
  userData: CreatePgUserDTO,
): Promise<ApiResponse<OnboardPgUserResponseData>> => {
  const response = await api.post<ApiResponse<OnboardPgUserResponseData>>("/api/pg/users", userData);
  return response.data;
};

/**
 * GET /api/pg/users
 * Required Role: PG_ADMIN
 * List all users belonging to the PG Admin's tenant organization.
 * Query parameters: ?status=ACTIVE (ACTIVE, INACTIVE, SUSPENDED, PENDING), ?unallocated=true
 */
export const getPgUsersAPI = async (
  filterOrStatus?: UserStatus | string | GetPgUsersQueryParams,
): Promise<ApiResponse<PgResidentUser[]>> => {
  let params: Record<string, string | boolean> | undefined;

  if (typeof filterOrStatus === "string") {
    if (filterOrStatus !== "ALL") {
      params = { status: filterOrStatus };
    }
  } else if (filterOrStatus && typeof filterOrStatus === "object") {
    params = {};
    if (filterOrStatus.status && filterOrStatus.status !== "ALL") {
      params.status = filterOrStatus.status;
    }
    if (filterOrStatus.unallocated !== undefined) {
      params.unallocated = filterOrStatus.unallocated;
    }
  }

  const response = await api.get<ApiResponse<PgResidentUser[]>>("/api/pg/users", { params });
  return response.data;
};

/**
 * GET /api/pg/users/:userId
 * Required Role: PG_ADMIN
 * Get details of a specific user inside the PG Admin's tenant. Returns 404 USER_NOT_FOUND if user belongs to a different tenant.
 */
export const getPgUserByIdAPI = async (
  userId: string,
): Promise<ApiResponse<PgResidentUser>> => {
  const response = await api.get<ApiResponse<PgResidentUser>>(`/api/pg/users/${userId}`);
  return response.data;
};

/**
 * PATCH /api/pg/users/:userId
 * Required Role: PG_ADMIN
 * Update profile details of a user inside the PG Admin's tenant.
 */
export const updatePgUserAPI = async (
  userId: string,
  profileData: UpdateProfileDTO,
): Promise<ApiResponse<PgResidentUser>> => {
  const response = await api.patch<ApiResponse<PgResidentUser>>(
    `/api/pg/users/${userId}`,
    profileData,
  );
  return response.data;
};

/**
 * PATCH /api/pg/users/:userId/status
 * Required Role: PG_ADMIN
 * Update user account status inside the PG Admin's tenant.
 */
export const updatePgUserStatusAPI = async (
  userId: string,
  status: UserStatus,
): Promise<ApiResponse<PgResidentUser>> => {
  const response = await api.patch<ApiResponse<PgResidentUser>>(
    `/api/pg/users/${userId}/status`,
    { status },
  );
  return response.data;
};

/**
 * PATCH /api/pg/users/:userId/id-proof/verify
 * Required Role: PG_ADMIN
 * Manually verify or reject a resident's uploaded ID proof document.
 * Body: { status: "VERIFIED" } or { status: "REJECTED", rejectionReason: "..." }
 */
export const verifyResidentIdProofAPI = async (
  userId: string,
  data: VerifyResidentIdProofDTO,
): Promise<ApiResponse<PgResidentUser>> => {
  const response = await api.patch<ApiResponse<PgResidentUser>>(
    `/api/pg/users/${userId}/id-proof/verify`,
    data,
  );
  return response.data;
};
