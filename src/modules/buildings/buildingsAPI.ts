import { api } from "../../lib/axios";
import type { ApiResponse } from "../../types/api.types";
import type {
  Building,
  CreateBuildingDTO,
  UpdateBuildingDTO,
  BuildingQueryParams,
} from "../../types/roomBed.types";

/**
 * POST /api/pg/buildings
 * Required Role: PG_ADMIN
 * Create a new building for a specified property.
 */
export const createBuildingAPI = async (
  payload: CreateBuildingDTO,
): Promise<ApiResponse<Building>> => {
  const response = await api.post<ApiResponse<Building>>("/api/pg/buildings", payload);
  return response.data;
};

/**
 * GET /api/pg/buildings
 * Required Role: PG_ADMIN
 * List all buildings for tenant, optionally filtered by propertyId or status.
 */
export const getBuildingsAPI = async (
  params?: BuildingQueryParams,
): Promise<ApiResponse<Building[]>> => {
  const queryParams: Record<string, string> = {};
  if (params?.propertyId) {
    queryParams.propertyId = params.propertyId;
  }
  if (params?.status && params.status !== "ALL") {
    queryParams.status = params.status;
  }

  const response = await api.get<ApiResponse<Building[]>>("/api/pg/buildings", {
    params: queryParams,
  });
  return response.data;
};

/**
 * GET /api/pg/properties/:propertyId/buildings
 * Required Role: PG_ADMIN
 * List all buildings belonging to a specific property.
 */
export const getPropertyBuildingsAPI = async (
  propertyId: string,
  params?: BuildingQueryParams,
): Promise<ApiResponse<Building[]>> => {
  const queryParams: Record<string, string> = {};
  if (params?.status && params.status !== "ALL") {
    queryParams.status = params.status;
  }

  const response = await api.get<ApiResponse<Building[]>>(
    `/api/pg/properties/${propertyId}/buildings`,
    { params: queryParams },
  );
  return response.data;
};

/**
 * GET /api/pg/buildings/:buildingId
 * Required Role: PG_ADMIN
 * Get detailed information for a specific building.
 */
export const getBuildingByIdAPI = async (
  buildingId: string,
): Promise<ApiResponse<Building>> => {
  const response = await api.get<ApiResponse<Building>>(`/api/pg/buildings/${buildingId}`);
  return response.data;
};

/**
 * PATCH /api/pg/buildings/:buildingId
 * Required Role: PG_ADMIN
 * Update building details (name, description, status).
 */
export const updateBuildingAPI = async (
  buildingId: string,
  payload: UpdateBuildingDTO,
): Promise<ApiResponse<Building>> => {
  const response = await api.patch<ApiResponse<Building>>(
    `/api/pg/buildings/${buildingId}`,
    payload,
  );
  return response.data;
};

/**
 * DELETE /api/pg/buildings/:buildingId
 * Required Role: PG_ADMIN
 * Delete a building.
 */
export const deleteBuildingAPI = async (
  buildingId: string,
): Promise<ApiResponse<{ id: string; message: string }>> => {
  const response = await api.delete<ApiResponse<{ id: string; message: string }>>(
    `/api/pg/buildings/${buildingId}`,
  );
  return response.data;
};
