import { api } from "../../lib/axios";
import type { ApiResponse } from "../../types/api.types";
import type {
  Announcement,
  AnnouncementListResponseData,
  AnnouncementPagination,
  AnnouncementQueryParams,
  CreateAnnouncementDTO,
  CreateAnnouncementResponseData,
  UpdateAnnouncementDTO,
} from "../../types/announcement.types";

/**
 * Normalizes backend pagination metadata.
 */
function normalizePagination(
  rawPagination: any,
  itemCount: number,
  fallbackPage = 1,
  fallbackLimit = 20,
): AnnouncementPagination {
  const page = Number(rawPagination?.page) || fallbackPage || 1;
  const limit = Number(rawPagination?.limit) || fallbackLimit || 20;
  const total =
    Number(rawPagination?.total ?? rawPagination?.totalRecords ?? rawPagination?.count) ??
    itemCount;

  const totalPages =
    Number(rawPagination?.totalPages ?? rawPagination?.pages) ||
    Math.max(1, Math.ceil(total / (limit || 20)));

  return {
    total,
    page,
    limit,
    totalPages,
  };
}

/**
 * Normalizes announcement list response payload regardless of backend nesting.
 */
function normalizeAnnouncementList(
  responseData: any,
  fallbackPage = 1,
  fallbackLimit = 20,
): AnnouncementListResponseData {
  let announcementsList: Announcement[] = [];

  if (Array.isArray(responseData)) {
    announcementsList = responseData;
  } else if (Array.isArray(responseData?.announcements)) {
    announcementsList = responseData.announcements;
  } else if (Array.isArray(responseData?.items)) {
    announcementsList = responseData.items;
  } else if (Array.isArray(responseData?.data)) {
    announcementsList = Array.isArray(responseData.data)
      ? responseData.data
      : Array.isArray(responseData.data?.announcements)
        ? responseData.data.announcements
        : [];
  }

  const pagination = normalizePagination(
    responseData?.pagination,
    announcementsList.length,
    fallbackPage,
    fallbackLimit,
  );

  return {
    announcements: announcementsList,
    pagination,
  };
}

/**
 * POST /api/pg/announcements
 * Required Role: PG_ADMIN (Enforces tenant isolation & read-only check when subscription is expired)
 * Create and publish a notice/announcement.
 */
export const createAnnouncementAPI = async (
  payload: CreateAnnouncementDTO,
): Promise<ApiResponse<CreateAnnouncementResponseData>> => {
  const response = await api.post<ApiResponse<any>>("/api/pg/announcements", payload);

  const rawData = response.data?.data;
  const announcement: Announcement = rawData?.announcement || rawData;
  const notifiedResidents =
    rawData?.notifiedResidents ??
    rawData?.notifiedCount ??
    announcement?.notifiedResidents ??
    0;

  return {
    success: response.data.success,
    message: response.data.message || "Announcement published successfully",
    data: {
      announcement,
      notifiedResidents,
    },
  };
};

/**
 * GET /api/pg/announcements
 * Required Role: PG_ADMIN
 * List all announcements created by the tenant organization (sorted by isPinned desc, then createdAt desc).
 * Query Parameters: ?page=1&limit=20&propertyId=...&category=MAINTENANCE&isActive=true&isPinned=true
 */
export const getPgAnnouncementsAPI = async (
  params?: AnnouncementQueryParams,
): Promise<ApiResponse<AnnouncementListResponseData>> => {
  const queryParams: Record<string, string | number | boolean> = {};

  if (params?.propertyId && params.propertyId !== "ALL") {
    queryParams.propertyId = params.propertyId.trim();
  }
  if (params?.category && params.category !== "ALL") {
    queryParams.category = params.category;
  }
  if (params?.isActive !== undefined && params.isActive !== "ALL") {
    queryParams.isActive = params.isActive;
  }
  if (params?.isPinned !== undefined && params.isPinned !== "ALL") {
    queryParams.isPinned = params.isPinned;
  }
  if (params?.search && params.search.trim()) {
    queryParams.search = params.search.trim();
  }
  if (params?.page && params.page > 0) {
    queryParams.page = params.page;
  }
  if (params?.limit && params.limit > 0) {
    queryParams.limit = Math.min(100, Math.max(1, params.limit));
  }

  const response = await api.get<ApiResponse<any>>("/api/pg/announcements", {
    params: queryParams,
  });

  const normalized = normalizeAnnouncementList(
    response.data?.data,
    params?.page,
    params?.limit,
  );

  return {
    success: response.data.success,
    message: response.data.message || "Announcements retrieved successfully",
    data: normalized,
  };
};

/**
 * PATCH /api/pg/announcements/:announcementId
 * Required Role: PG_ADMIN
 * Edit announcement content, pin/unpin (isPinned), activate/deactivate (isActive), or update expiresAt.
 */
export const updateAnnouncementAPI = async (
  announcementId: string,
  payload: UpdateAnnouncementDTO,
): Promise<ApiResponse<Announcement>> => {
  const response = await api.patch<ApiResponse<any>>(
    `/api/pg/announcements/${announcementId}`,
    payload,
  );

  const rawData = response.data?.data;
  const announcement: Announcement = rawData?.announcement || rawData;

  return {
    success: response.data.success,
    message: response.data.message || "Announcement updated successfully",
    data: announcement,
  };
};

/**
 * DELETE /api/pg/announcements/:announcementId
 * Required Role: PG_ADMIN
 * Permanently delete an announcement.
 */
export const deleteAnnouncementAPI = async (
  announcementId: string,
): Promise<ApiResponse<{ announcementId: string }>> => {
  const response = await api.delete<ApiResponse<any>>(
    `/api/pg/announcements/${announcementId}`,
  );

  return {
    success: response.data.success,
    message: response.data.message || "Announcement deleted successfully",
    data: { announcementId },
  };
};

/**
 * GET /api/resident/announcements
 * Required Role: PG_USER (Resident)
 * List announcements targeted to the authenticated resident.
 */
export const getResidentAnnouncementsAPI = async (params?: {
  page?: number;
  limit?: number;
  category?: string;
}): Promise<ApiResponse<AnnouncementListResponseData>> => {
  const queryParams: Record<string, string | number> = {};
  if (params?.page) queryParams.page = params.page;
  if (params?.limit) queryParams.limit = params.limit;
  if (params?.category && params.category !== "ALL") {
    queryParams.category = params.category;
  }

  const response = await api.get<ApiResponse<any>>("/api/resident/announcements", {
    params: queryParams,
  });

  const normalized = normalizeAnnouncementList(
    response.data?.data,
    params?.page,
    params?.limit,
  );

  return {
    success: response.data.success,
    message: response.data.message || "Resident notices retrieved successfully",
    data: normalized,
  };
};

/**
 * PATCH /api/resident/announcements/:announcementId/read
 * Required Role: PG_USER (Resident)
 * Acknowledge / mark notice as read.
 */
export const markResidentAnnouncementAsReadAPI = async (
  announcementId: string,
): Promise<ApiResponse<void>> => {
  const response = await api.patch<ApiResponse<void>>(
    `/api/resident/announcements/${announcementId}/read`,
  );
  return response.data;
};

