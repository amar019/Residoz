import { api } from "../../lib/axios";
import type { ApiResponse } from "../../types/api.types";
import type {
  TenantDetails,
  CreateTenantDTO,
  UpdateAdminTenantDTO,
  CreateTenantAdminDTO,
  CreateTenantAdminResponse,
  TenantAdminUser,
  UserStatus,
} from "../../types/management.types";

/**
 * POST /api/admin/tenants
 * Required Role: SUPER_ADMIN (Platform Owner)
 * Onboard a new PG tenant organization.
 */
export const createTenantAPI = async (
  tenantData: CreateTenantDTO,
): Promise<ApiResponse<TenantDetails>> => {
  const response = await api.post<ApiResponse<TenantDetails>>(
    "/api/admin/tenants",
    tenantData,
  );
  return response.data;
};

/**
 * GET /api/admin/tenants
 * Required Role: SUPER_ADMIN (Platform Owner)
 * List all PG tenants across the platform.
 * Optional Query Params: ?status=ACTIVE (ACTIVE, INACTIVE, SUSPENDED)
 */
export const getTenantsAPI = async (
  status?: string,
): Promise<ApiResponse<TenantDetails[]>> => {
  const params = status && status !== "ALL" ? { status } : undefined;
  const response = await api.get<ApiResponse<TenantDetails[]>>(
    "/api/admin/tenants",
    { params },
  );
  return response.data;
};

/**
 * GET /api/admin/tenants/:tenantId
 * Required Role: SUPER_ADMIN
 * Get tenant details by tenant database ID.
 */
export const getTenantByIdAPI = async (
  tenantId: string,
): Promise<ApiResponse<TenantDetails>> => {
  const response = await api.get<ApiResponse<TenantDetails>>(
    `/api/admin/tenants/${tenantId}`,
  );
  return response.data;
};

/**
 * PATCH /api/admin/tenants/:tenantId
 * Required Role: SUPER_ADMIN
 * Update tenant details or suspend/activate a tenant organization.
 */
export const updateTenantAPI = async (
  tenantId: string,
  data: UpdateAdminTenantDTO,
): Promise<ApiResponse<TenantDetails>> => {
  const response = await api.patch<ApiResponse<TenantDetails>>(
    `/api/admin/tenants/${tenantId}`,
    data,
  );
  return response.data;
};

/**
 * POST /api/admin/tenants/:tenantId/admins
 * Required Role: SUPER_ADMIN
 * Onboard and assign a PG_ADMIN to a tenant organization.
 */
export const createTenantAdminAPI = async (
  tenantId: string,
  adminData: CreateTenantAdminDTO,
): Promise<ApiResponse<CreateTenantAdminResponse>> => {
  const response = await api.post<ApiResponse<CreateTenantAdminResponse>>(
    `/api/admin/tenants/${tenantId}/admins`,
    adminData,
  );
  return response.data;
};

/**
 * GET /api/admin/tenants/:tenantId/admins
 * Required Role: SUPER_ADMIN
 * List all PG Admins assigned to a tenant organization.
 */
export const getTenantAdminsAPI = async (
  tenantId: string,
): Promise<ApiResponse<TenantAdminUser[]>> => {
  const response = await api.get<ApiResponse<TenantAdminUser[]>>(
    `/api/admin/tenants/${tenantId}/admins`,
  );
  return response.data;
};

/**
 * PATCH /api/admin/users/:userId/status
 * Required Role: SUPER_ADMIN
 * Change user account status globally (ACTIVE, INACTIVE, SUSPENDED, PENDING).
 */
export const updateUserStatusGloballyAPI = async (
  userId: string,
  status: UserStatus,
): Promise<ApiResponse<{ _id: string; status: UserStatus }>> => {
  const response = await api.patch<ApiResponse<{ _id: string; status: UserStatus }>>(
    `/api/admin/users/${userId}/status`,
    { status },
  );
  return response.data;
};
