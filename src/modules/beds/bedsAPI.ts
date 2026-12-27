import { api } from "../../lib/axios";
import type { ApiResponse } from "../../types/api.types";
import type {
  Bed,
  CreateBedDTO,
  UpdateBedDTO,
  UpdateBedStatusDTO,
  BedQueryParams,
  AvailableBedsQueryParams,
  AllocateBedDTO,
  ReleaseBedDTO,
  ReleaseBedResponseData,
  BedCheckoutSummary,
  BedAllocationResponse,
  TransferBedDTO,
  TransferBedResponseData,
} from "../../types/roomBed.types";

/**
 * POST /api/pg/beds
 * Required Role: PG_ADMIN
 * Create a new bed in a room with roomId and bedNumber.
 */
export const createBedAPI = async (
  payload: CreateBedDTO,
): Promise<ApiResponse<Bed>> => {
  const response = await api.post<ApiResponse<Bed>>("/api/pg/beds", payload);
  return response.data;
};

/**
 * GET /api/pg/beds
 * Required Role: PG_ADMIN
 * List all beds, filterable by propertyId, buildingId, floorId, roomId, status.
 */
export const getBedsAPI = async (
  params?: BedQueryParams,
): Promise<ApiResponse<Bed[]>> => {
  const queryParams: Record<string, string> = {};
  if (params?.propertyId) queryParams.propertyId = params.propertyId;
  if (params?.buildingId) queryParams.buildingId = params.buildingId;
  if (params?.floorId) queryParams.floorId = params.floorId;
  if (params?.roomId) queryParams.roomId = params.roomId;
  if (params?.sectionId) queryParams.sectionId = params.sectionId;
  if (params?.status && params.status !== "ALL") queryParams.status = params.status;

  const response = await api.get<ApiResponse<Bed[]>>("/api/pg/beds", {
    params: queryParams,
  });
  return response.data;
};

/**
 * GET /api/pg/beds/available
 * Required Role: PG_ADMIN
 * List only available beds ready for allocation.
 */
export const getAvailableBedsAPI = async (
  params?: AvailableBedsQueryParams,
): Promise<ApiResponse<Bed[]>> => {
  const queryParams: Record<string, string> = {};
  if (params?.propertyId) queryParams.propertyId = params.propertyId;
  if (params?.buildingId) queryParams.buildingId = params.buildingId;
  if (params?.floorId) queryParams.floorId = params.floorId;
  if (params?.roomId) queryParams.roomId = params.roomId;
  if (params?.roomType && params.roomType !== "ALL") queryParams.roomType = params.roomType;

  const response = await api.get<ApiResponse<Bed[]>>("/api/pg/beds/available", {
    params: queryParams,
  });
  return response.data;
};

/**
 * GET /api/pg/beds/:bedId
 * Required Role: PG_ADMIN
 * Get bed details by ID.
 */
export const getBedByIdAPI = async (
  bedId: string,
): Promise<ApiResponse<Bed>> => {
  const response = await api.get<ApiResponse<Bed>>(`/api/pg/beds/${bedId}`);
  return response.data;
};

/**
 * PATCH /api/pg/beds/:bedId
 * Required Role: PG_ADMIN
 * Update bed number.
 */
export const updateBedAPI = async (
  bedId: string,
  payload: UpdateBedDTO,
): Promise<ApiResponse<Bed>> => {
  const response = await api.patch<ApiResponse<Bed>>(`/api/pg/beds/${bedId}`, payload);
  return response.data;
};

/**
 * PATCH /api/pg/beds/:bedId/status
 * Required Role: PG_ADMIN
 * Update bed status (AVAILABLE, OCCUPIED, RESERVED, MAINTENANCE) with optional remarks.
 */
export const updateBedStatusAPI = async (
  bedId: string,
  payload: UpdateBedStatusDTO,
): Promise<ApiResponse<Bed>> => {
  const response = await api.patch<ApiResponse<Bed>>(
    `/api/pg/beds/${bedId}/status`,
    payload,
  );
  return response.data;
};

/**
 * DELETE /api/pg/beds/:bedId
 * Required Role: PG_ADMIN
 * Delete a bed. Fails if bed is occupied.
 */
export const deleteBedAPI = async (
  bedId: string,
): Promise<ApiResponse<{ id: string; message: string }>> => {
  const response = await api.delete<ApiResponse<{ id: string; message: string }>>(
    `/api/pg/beds/${bedId}`,
  );
  return response.data;
};

/**
 * POST /api/pg/beds/:bedId/allocate
 * Required Role: PG_ADMIN
 * Allocate an available bed to a tenant resident user.
 * Note: Backend automatically creates financial setup & initial rent bill!
 */
export const allocateBedAPI = async (
  bedId: string,
  payload: AllocateBedDTO,
): Promise<ApiResponse<BedAllocationResponse>> => {
  const response = await api.post<ApiResponse<BedAllocationResponse>>(
    `/api/pg/beds/${bedId}/allocate`,
    payload,
  );
  return response.data;
};

/**
 * GET /api/pg/beds/:bedId/checkout-summary
 * Required Role: PG_ADMIN
 * Retrieves checkout summary for an occupied bed, checking active deposit and financial details.
 */
export const getBedCheckoutSummaryAPI = async (
  bedId: string,
): Promise<ApiResponse<BedCheckoutSummary>> => {
  const response = await api.get<ApiResponse<BedCheckoutSummary>>(
    `/api/pg/beds/${bedId}/checkout-summary`,
  );
  return response.data;
};

/**
 * POST /api/pg/beds/:bedId/release
 * Required Role: PG_ADMIN
 * Release an occupied bed with optional remarks and optional combined deposit settlement.
 */
export const releaseBedAPI = async (
  bedId: string,
  payload?: ReleaseBedDTO,
): Promise<ApiResponse<ReleaseBedResponseData & Bed>> => {
  const response = await api.post<ApiResponse<ReleaseBedResponseData & Bed>>(
    `/api/pg/beds/${bedId}/release`,
    payload || {},
  );
  return response.data;
};

/**
 * POST /api/pg/beds/:bedId/transfer
 * Required Role: PG_ADMIN
 * Transfer an occupied resident from their current bed (:bedId) to another AVAILABLE or RESERVED
 * bed within the same PG or another PG in the same tenant organization.
 */
export const transferBedAPI = async (
  bedId: string,
  payload: TransferBedDTO,
): Promise<ApiResponse<TransferBedResponseData>> => {
  const response = await api.post<ApiResponse<TransferBedResponseData>>(
    `/api/pg/beds/${bedId}/transfer`,
    payload,
  );
  return response.data;
};
