import { api } from "../../lib/axios";
import type { ApiResponse } from "../../types/api.types";
import type {
  Listing,
  ListingListResponse,
  ListingQueryParams,
  RejectListingDTO,
  ClaimListingDTO,
  UpdateListingDTO,
  ApproveListingResponseData,
  ListingWhatsAppShareResponseData,
} from "../../types/listing.types";

/**
 * GET /api/admin/listings
 * Required Role: SUPER_ADMIN
 * List public PG submissions with optional status, search, city, pagination.
 */
export const getListingsAPI = async (
  params?: ListingQueryParams
): Promise<ApiResponse<ListingListResponse | Listing[]>> => {
  const response = await api.get<ApiResponse<ListingListResponse | Listing[]>>(
    "/api/admin/listings",
    { params }
  );
  return response.data;
};

/**
 * GET /api/admin/listings/:listingId
 * Required Role: SUPER_ADMIN
 * Get detailed information for a single public PG submission.
 */
export const getListingByIdAPI = async (
  listingId: string
): Promise<ApiResponse<Listing>> => {
  const response = await api.get<ApiResponse<Listing>>(
    `/api/admin/listings/${listingId}`
  );
  return response.data;
};

/**
 * PATCH /api/admin/listings/:listingId/approve
 * Required Role: SUPER_ADMIN
 * Approve a public PG listing and return updated listing + WhatsApp share link.
 */
export const approveListingAPI = async (
  listingId: string
): Promise<ApiResponse<ApproveListingResponseData>> => {
  const response = await api.patch<ApiResponse<ApproveListingResponseData>>(
    `/api/admin/listings/${listingId}/approve`
  );
  return response.data;
};

/**
 * GET /api/admin/listings/:listingId/whatsapp-share
 * Required Role: SUPER_ADMIN
 * Generate/fetch a pre-filled WhatsApp share link for an approved listing.
 */
export const getListingWhatsAppShareAPI = async (
  listingId: string
): Promise<ApiResponse<ListingWhatsAppShareResponseData>> => {
  const response = await api.get<ApiResponse<ListingWhatsAppShareResponseData>>(
    `/api/admin/listings/${listingId}/whatsapp-share`
  );
  return response.data;
};

/**
 * PATCH /api/admin/listings/:listingId/reject
 * Required Role: SUPER_ADMIN
 * Reject a public PG listing with optional rejection reason.
 */
export const rejectListingAPI = async (
  listingId: string,
  payload?: RejectListingDTO
): Promise<ApiResponse<Listing>> => {
  const response = await api.patch<ApiResponse<Listing>>(
    `/api/admin/listings/${listingId}/reject`,
    payload || {}
  );
  return response.data;
};

/**
 * PATCH /api/admin/listings/:listingId
 * Required Role: SUPER_ADMIN
 * Update public PG listing details before or after approval.
 */
export const updateListingAPI = async (
  listingId: string,
  payload: UpdateListingDTO
): Promise<ApiResponse<Listing>> => {
  const response = await api.patch<ApiResponse<Listing>>(
    `/api/admin/listings/${listingId}`,
    payload
  );
  return response.data;
};

/**
 * POST /api/admin/listings/:listingId/claim
 * Required Role: SUPER_ADMIN
 * Link an approved public listing to an existing Tenant organization.
 */
export const claimListingAPI = async (
  listingId: string,
  payload: ClaimListingDTO
): Promise<ApiResponse<Listing>> => {
  const response = await api.post<ApiResponse<Listing>>(
    `/api/admin/listings/${listingId}/claim`,
    payload
  );
  return response.data;
};

