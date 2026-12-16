import { api } from "../../lib/axios";
import type { ApiResponse } from "../../types/api.types";
import type {
  RoomBedHistoryItem,
  HistoryQueryParams,
} from "../../types/roomBed.types";

/**
 * GET /api/pg/history
 * Required Role: PG_ADMIN
 * List room & bed audit logs and allocation history.
 * Query parameters: propertyId, roomId, bedId, userId, action.
 */
export const getRoomBedHistoryAPI = async (
  params?: HistoryQueryParams,
): Promise<ApiResponse<RoomBedHistoryItem[]>> => {
  const queryParams: Record<string, string> = {};
  if (params?.propertyId) queryParams.propertyId = params.propertyId;
  if (params?.roomId) queryParams.roomId = params.roomId;
  if (params?.bedId) queryParams.bedId = params.bedId;
  if (params?.userId) queryParams.userId = params.userId;
  if (params?.action && params.action !== "ALL") queryParams.action = params.action;

  const response = await api.get<ApiResponse<RoomBedHistoryItem[]>>("/api/pg/history", {
    params: queryParams,
  });
  return response.data;
};

/**
 * GET /api/pg/rooms/:roomId/history
 * Required Role: PG_ADMIN
 * Get audit and allocation history specifically for a single room.
 */
export const getRoomHistoryAPI = async (
  roomId: string,
): Promise<ApiResponse<RoomBedHistoryItem[]>> => {
  const response = await api.get<ApiResponse<RoomBedHistoryItem[]>>(
    `/api/pg/rooms/${roomId}/history`,
  );
  return response.data;
};

/**
 * GET /api/pg/beds/:bedId/history
 * Required Role: PG_ADMIN
 * Get audit and allocation history specifically for a single bed.
 */
export const getBedHistoryAPI = async (
  bedId: string,
): Promise<ApiResponse<RoomBedHistoryItem[]>> => {
  const response = await api.get<ApiResponse<RoomBedHistoryItem[]>>(
    `/api/pg/beds/${bedId}/history`,
  );
  return response.data;
};
