import { api } from "../../lib/axios";
import type { ApiResponse } from "../../types/api.types";
import type {
  Floor,
  CreateFloorDTO,
  UpdateFloorDTO,
  FloorQueryParams,
} from "../../types/roomBed.types";

/**
 * POST /api/pg/floors
 * Required Role: PG_ADMIN
 * Create a new floor within a building.
 */
export const createFloorAPI = async (
  payload: CreateFloorDTO,
): Promise<ApiResponse<Floor>> => {
  const response = await api.post<ApiResponse<Floor>>("/api/pg/floors", payload);
  return response.data;
};

/**
 * GET /api/pg/floors
 * Required Role: PG_ADMIN
 * List floors, optionally filtered by propertyId, buildingId, or status.
 */
export const getFloorsAPI = async (
  params?: FloorQueryParams,
): Promise<ApiResponse<Floor[]>> => {
  const queryParams: Record<string, string> = {};
  if (params?.propertyId) {
    queryParams.propertyId = params.propertyId;
  }
  if (params?.buildingId) {
    queryParams.buildingId = params.buildingId;
  }
  if (params?.status && params.status !== "ALL") {
    queryParams.status = params.status;
  }

  const response = await api.get<ApiResponse<Floor[]>>("/api/pg/floors", {
    params: queryParams,
  });
  return response.data;
};

/**
 * GET /api/pg/buildings/:buildingId/floors
 * Required Role: PG_ADMIN
 * List all floors belonging to a specific building.
 */
export const getBuildingFloorsAPI = async (
  buildingId: string,
  params?: FloorQueryParams,
): Promise<ApiResponse<Floor[]>> => {
  const queryParams: Record<string, string> = {};
  if (params?.status && params.status !== "ALL") {
    queryParams.status = params.status;
  }

  const response = await api.get<ApiResponse<Floor[]>>(
    `/api/pg/buildings/${buildingId}/floors`,
    { params: queryParams },
  );
  return response.data;
};

/**
 * GET /api/pg/floors/:floorId
 * Required Role: PG_ADMIN
 * Get detailed floor information by floor ID.
 */
export const getFloorByIdAPI = async (
  floorId: string,
): Promise<ApiResponse<Floor>> => {
  const response = await api.get<ApiResponse<Floor>>(`/api/pg/floors/${floorId}`);
  return response.data;
};

/**
 * PATCH /api/pg/floors/:floorId
 * Required Role: PG_ADMIN
 * Update floor details (name, floorNumber, status).
 */
export const updateFloorAPI = async (
  floorId: string,
  payload: UpdateFloorDTO,
): Promise<ApiResponse<Floor>> => {
  const response = await api.patch<ApiResponse<Floor>>(
    `/api/pg/floors/${floorId}`,
    payload,
  );
  return response.data;
};

/**
 * DELETE /api/pg/floors/:floorId
 * Required Role: PG_ADMIN
 * Delete a floor.
 */
export const deleteFloorAPI = async (
  floorId: string,
): Promise<ApiResponse<{ id: string; message: string }>> => {
  const response = await api.delete<ApiResponse<{ id: string; message: string }>>(
    `/api/pg/floors/${floorId}`,
  );
  return response.data;
};
