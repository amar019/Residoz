import { api } from "../../lib/axios";
import type { ApiResponse } from "../../types/api.types";
import type {
  Enquiry,
  EnquiryQueryParams,
  EnquiryListResponseData,
  EnquiryResponsePayload,
  EnquiryStatusUpdatePayload,
  EnquirySummary,
  EnquiryPagination,
} from "../../types/enquiry.types";

/**
 * Normalizes backend summary objects regardless of casing or key naming conventions.
 */
function normalizeSummary(rawSummary: any, fallbackTotal = 0): EnquirySummary {
  if (!rawSummary || typeof rawSummary !== "object") {
    return {
      total: fallbackTotal,
      open: 0,
      inProgress: 0,
      resolved: 0,
      closed: 0,
    };
  }

  const total =
    rawSummary.total ??
    rawSummary.TOTAL ??
    rawSummary.totalEnquiries ??
    rawSummary.totalCount ??
    fallbackTotal;

  const open =
    rawSummary.open ??
    rawSummary.OPEN ??
    rawSummary.openCount ??
    0;

  const inProgress =
    rawSummary.inProgress ??
    rawSummary.IN_PROGRESS ??
    rawSummary["in_progress"] ??
    rawSummary.inProgressCount ??
    0;

  const resolved =
    rawSummary.resolved ??
    rawSummary.RESOLVED ??
    rawSummary.resolvedCount ??
    0;

  const closed =
    rawSummary.closed ??
    rawSummary.CLOSED ??
    rawSummary.closedCount ??
    0;

  return {
    total: Number(total) || 0,
    open: Number(open) || 0,
    inProgress: Number(inProgress) || 0,
    resolved: Number(resolved) || 0,
    closed: Number(closed) || 0,
  };
}

/**
 * Normalizes backend pagination metadata.
 */
function normalizePagination(
  rawPagination: any,
  itemCount: number,
  fallbackPage = 1,
  fallbackLimit = 20,
): EnquiryPagination {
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
 * GET /api/pg/enquiries
 * Retrieves paginated enquiries list with summary stats for the current tenant.
 */
export const getEnquiries = async (
  params?: EnquiryQueryParams,
): Promise<ApiResponse<EnquiryListResponseData>> => {
  const queryParams: Record<string, string | number> = {};

  if (params?.propertyId && params.propertyId !== "ALL") {
    queryParams.propertyId = params.propertyId.trim();
  }
  if (params?.status && params.status !== "ALL") {
    queryParams.status = params.status;
  }
  if (params?.category && params.category !== "ALL") {
    queryParams.category = params.category.trim();
  }
  if (params?.priority && params.priority !== "ALL") {
    queryParams.priority = params.priority;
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

  const response = await api.get<ApiResponse<any>>("/api/pg/enquiries", {
    params: queryParams,
  });

  const rawData = response.data?.data;
  let enquiriesList: Enquiry[] = [];

  if (Array.isArray(rawData)) {
    enquiriesList = rawData;
  } else if (Array.isArray(rawData?.enquiries)) {
    enquiriesList = rawData.enquiries;
  } else if (Array.isArray(rawData?.items)) {
    enquiriesList = rawData.items;
  } else if (Array.isArray(rawData?.results)) {
    enquiriesList = rawData.results;
  }

  const pagination = normalizePagination(
    rawData?.pagination,
    enquiriesList.length,
    params?.page,
    params?.limit,
  );

  const summary = normalizeSummary(rawData?.summary, pagination.total);

  return {
    success: response.data.success,
    message: response.data.message,
    data: {
      enquiries: enquiriesList,
      summary,
      pagination,
    },
  };
};

/**
 * GET /api/pg/enquiries/:enquiryId
 * Retrieves detailed information, resident information, images, and response history.
 */
export const getEnquiryById = async (
  enquiryId: string,
): Promise<ApiResponse<Enquiry>> => {
  const response = await api.get<ApiResponse<any>>(`/api/pg/enquiries/${enquiryId}`);
  const rawData = response.data?.data;
  const enquiry: Enquiry = rawData?.enquiry || rawData;

  return {
    success: response.data.success,
    message: response.data.message,
    data: enquiry,
  };
};

/**
 * POST /api/pg/enquiries/:enquiryId/respond
 * Official admin response to an enquiry, optionally updating status.
 */
export const respondToEnquiry = async (
  enquiryId: string,
  payload: EnquiryResponsePayload,
): Promise<ApiResponse<Enquiry>> => {
  const requestBody: Record<string, any> = {
    message: payload.message.trim(),
  };

  if (payload.status) {
    requestBody.status = payload.status;
  }

  const response = await api.post<ApiResponse<any>>(
    `/api/pg/enquiries/${enquiryId}/respond`,
    requestBody,
  );

  const rawData = response.data?.data;
  const enquiry: Enquiry = rawData?.enquiry || rawData;

  return {
    success: response.data.success,
    message: response.data.message,
    data: enquiry,
  };
};

/**
 * PATCH /api/pg/enquiries/:enquiryId/status
 * Updates enquiry lifecycle status with an optional status update note.
 */
export const updateEnquiryStatus = async (
  enquiryId: string,
  payload: EnquiryStatusUpdatePayload,
): Promise<ApiResponse<Enquiry>> => {
  const requestBody: Record<string, any> = {
    status: payload.status,
  };

  if (payload.message && payload.message.trim()) {
    requestBody.message = payload.message.trim();
  }

  const response = await api.patch<ApiResponse<any>>(
    `/api/pg/enquiries/${enquiryId}/status`,
    requestBody,
  );

  const rawData = response.data?.data;
  const enquiry: Enquiry = rawData?.enquiry || rawData;

  return {
    success: response.data.success,
    message: response.data.message,
    data: enquiry,
  };
};
