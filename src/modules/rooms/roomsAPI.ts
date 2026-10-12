import { api } from "../../lib/axios";
import type { ApiResponse } from "../../types/api.types";
import type {
  Room,
  CreateRoomDTO,
  UpdateRoomDTO,
  UpdateRoomStatusDTO,
  RoomQueryParams,
  FloorWiseData,
} from "../../types/roomBed.types";

/**
 * POST /api/pg/rooms
 * Required Role: PG_ADMIN
 * Create a new room with propertyId, buildingId, floorId, roomNumber, roomType, sharingCount, amenities.
 */
export const createRoomAPI = async (
  payload: CreateRoomDTO,
): Promise<ApiResponse<Room>> => {
  const response = await api.post<ApiResponse<Room>>("/api/pg/rooms", payload);
  return response.data;
};

/**
 * GET /api/pg/rooms
 * Required Role: PG_ADMIN
 * List all rooms, filterable by propertyId, buildingId, floorId, status, roomType.
 */
export const getRoomsAPI = async (
  params?: RoomQueryParams,
): Promise<ApiResponse<Room[]>> => {
  const queryParams: Record<string, string> = {};
  if (params?.propertyId) queryParams.propertyId = params.propertyId;
  if (params?.buildingId) queryParams.buildingId = params.buildingId;
  if (params?.floorId) queryParams.floorId = params.floorId;
  if (params?.status && params.status !== "ALL") queryParams.status = params.status;
  if (params?.roomType && params.roomType !== "ALL") queryParams.roomType = params.roomType;

  const response = await api.get<ApiResponse<Room[]>>("/api/pg/rooms", {
    params: queryParams,
  });
  return response.data;
};

/**
 * GET /api/pg/rooms/floor-wise
 * Required Role: PG_ADMIN
 * Get structured floor-wise grouped rooms and beds layout across properties.
 */
export const getRoomsFloorWiseAPI = async (
  params?: RoomQueryParams,
): Promise<ApiResponse<FloorWiseData[]>> => {
  const queryParams: Record<string, string> = {};
  if (params?.propertyId) queryParams.propertyId = params.propertyId;
  if (params?.buildingId) queryParams.buildingId = params.buildingId;
  if (params?.floorId) queryParams.floorId = params.floorId;
  if (params?.status && params.status !== "ALL") queryParams.status = params.status;
  if (params?.roomType && params.roomType !== "ALL") queryParams.roomType = params.roomType;

  const response = await api.get<ApiResponse<FloorWiseData[]>>("/api/pg/rooms/floor-wise", {
    params: queryParams,
  });
  return response.data;
};

/**
 * GET /api/pg/properties/:propertyId/rooms/floor-wise
 * Required Role: PG_ADMIN
 * Get structured floor-wise layout for a specific property.
 */
export const getPropertyRoomsFloorWiseAPI = async (
  propertyId: string,
  params?: RoomQueryParams,
): Promise<ApiResponse<FloorWiseData[]>> => {
  const queryParams: Record<string, string> = {};
  if (params?.buildingId) queryParams.buildingId = params.buildingId;
  if (params?.floorId) queryParams.floorId = params.floorId;
  if (params?.status && params.status !== "ALL") queryParams.status = params.status;
  if (params?.roomType && params.roomType !== "ALL") queryParams.roomType = params.roomType;

  const response = await api.get<ApiResponse<FloorWiseData[]>>(
    `/api/pg/properties/${propertyId}/rooms/floor-wise`,
    { params: queryParams },
  );
  return response.data;
};

/**
 * GET /api/pg/rooms/:roomId
 * Required Role: PG_ADMIN
 * Get details for a specific room.
 */
export const getRoomByIdAPI = async (
  roomId: string,
): Promise<ApiResponse<Room>> => {
  const response = await api.get<ApiResponse<Room>>(`/api/pg/rooms/${roomId}`);
  return response.data;
};

/**
 * PATCH /api/pg/rooms/:roomId
 * Required Role: PG_ADMIN
 * Update room fields (roomNumber, roomType, sharingCount, amenities, etc.).
 */
export const updateRoomAPI = async (
  roomId: string,
  payload: UpdateRoomDTO,
): Promise<ApiResponse<Room>> => {
  const response = await api.patch<ApiResponse<Room>>(`/api/pg/rooms/${roomId}`, payload);
  return response.data;
};

/**
 * PATCH /api/pg/rooms/:roomId/status
 * Required Role: PG_ADMIN
 * Change room status (ACTIVE, INACTIVE, MAINTENANCE) with optional remarks.
 */
export const updateRoomStatusAPI = async (
  roomId: string,
  payload: UpdateRoomStatusDTO,
): Promise<ApiResponse<Room>> => {
  const response = await api.patch<ApiResponse<Room>>(
    `/api/pg/rooms/${roomId}/status`,
    payload,
  );
  return response.data;
};

/**
 * DELETE /api/pg/rooms/:roomId
 * Required Role: PG_ADMIN
 * Delete room by ID.
 * Backend will reject deletion if occupied beds exist.
 */
export const deleteRoomAPI = async (
  roomId: string,
): Promise<ApiResponse<{ id: string; message: string }>> => {
  const response = await api.delete<ApiResponse<{ id: string; message: string }>>(
    `/api/pg/rooms/${roomId}`,
  );
  return response.data;
};
