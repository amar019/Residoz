import { createApi, type BaseQueryFn } from "@reduxjs/toolkit/query/react";
import type { AxiosRequestConfig, AxiosError } from "axios";
import { api } from "../../lib/axios";
import type { ApiResponse } from "../../types/api.types";
import type {
  DepositRecord,
  DepositListResponse,
  DepositQueryParams,
  ProcessDepositRefundDTO,
} from "../../types/deposit.types";
import type {
  Bed,
  BedQueryParams,
  ReleaseBedDTO,
  ReleaseBedResponseData,
  BedCheckoutSummary,
} from "../../types/roomBed.types";
import type {
  Listing,
  ListingQueryParams,
  ListingListResponse,
  RejectListingDTO,
  ClaimListingDTO,
  UpdateListingDTO,
  ApproveListingResponseData,
  ListingWhatsAppShareResponseData,
} from "../../types/listing.types";

/**
 * Axios-based BaseQuery for Redux Toolkit Query
 * Inherits all authentication tokens, automatic session recovery,
 * timeout handling, and backend URL configuration from src/lib/axios.ts.
 */
const axiosBaseQuery =
  (): BaseQueryFn<
    {
      url: string;
      method?: AxiosRequestConfig["method"];
      data?: AxiosRequestConfig["data"];
      params?: AxiosRequestConfig["params"];
      headers?: AxiosRequestConfig["headers"];
    },
    unknown,
    unknown
  > =>
  async ({ url, method = "GET", data, params, headers }) => {
    try {
      const result = await api({
        url,
        method,
        data,
        params,
        headers,
      });
      return { data: result.data };
    } catch (axiosError) {
      const err = axiosError as AxiosError;
      return {
        error: {
          status: err.response?.status,
          data: err.response?.data || err.message,
        },
      };
    }
  };

/**
 * Residoz RTK Query API Service
 * Centralizes tag invalidation for ['deposits'] and ['beds'].
 */
export const residozApi = createApi({
  reducerPath: "residozApi",
  baseQuery: axiosBaseQuery(),
  tagTypes: ["deposits", "beds", "listings"],
  endpoints: (builder) => ({
    // 1. Deposits list
    getDeposits: builder.query<ApiResponse<DepositListResponse>, DepositQueryParams | void>({
      query: (params) => ({
        url: "/api/pg/deposits",
        method: "GET",
        params: params || {},
      }),
      providesTags: ["deposits"],
    }),

    // 2. Deposit by ID
    getDepositById: builder.query<ApiResponse<DepositRecord>, string>({
      query: (depositId) => ({
        url: `/api/pg/deposits/${depositId}`,
        method: "GET",
      }),
      providesTags: (_result, _error, id) => [{ type: "deposits", id }, "deposits"],
    }),

    // 3. Refund deposit mutation
    refundDeposit: builder.mutation<
      ApiResponse<DepositRecord>,
      { depositId: string; payload: ProcessDepositRefundDTO }
    >({
      query: ({ depositId, payload }) => ({
        url: `/api/pg/deposits/${depositId}/refund`,
        method: "POST",
        data: payload,
      }),
      invalidatesTags: ["deposits", "beds"],
    }),

    // 4. Beds list
    getBeds: builder.query<ApiResponse<Bed[]>, BedQueryParams | void>({
      query: (params) => ({
        url: "/api/pg/beds",
        method: "GET",
        params: params || {},
      }),
      providesTags: ["beds"],
    }),

    // 5. Bed Checkout Summary
    getBedCheckoutSummary: builder.query<ApiResponse<BedCheckoutSummary>, string>({
      query: (bedId) => ({
        url: `/api/pg/beds/${bedId}/checkout-summary`,
        method: "GET",
      }),
      providesTags: (_result, _error, id) => [{ type: "beds", id }, "beds"],
    }),

    // 6. Release Bed (supports standard release and combined 1-step settlement)
    releaseBed: builder.mutation<
      ApiResponse<ReleaseBedResponseData & Bed>,
      { bedId: string; payload?: ReleaseBedDTO }
    >({
      query: ({ bedId, payload }) => ({
        url: `/api/pg/beds/${bedId}/release`,
        method: "POST",
        data: payload || {},
      }),
      invalidatesTags: (result) => {
        const data = (result as any)?.data?.data || (result as any)?.data || result;
        // If bed release was interrupted by active deposit requirement, do not invalidate
        if (data?.requiresDepositSettlement) {
          return [];
        }
        return ["beds", "deposits"];
      },
    }),

    // 7. Free PG Listings list
    getListings: builder.query<
      ApiResponse<ListingListResponse | Listing[]>,
      ListingQueryParams | void
    >({
      query: (params) => ({
        url: "/api/admin/listings",
        method: "GET",
        params: params || {},
      }),
      providesTags: (result) => {
        const raw = (result as any)?.data?.listings || (result as any)?.data || [];
        const listings = Array.isArray(raw) ? raw : [];
        return [
          ...listings.map((item: any) => ({
            type: "listings" as const,
            id: item._id || item.id,
          })),
          { type: "listings" as const, id: "LIST" },
        ];
      },
    }),

    // 8. Free PG Listing by ID
    getListingById: builder.query<ApiResponse<Listing>, string>({
      query: (listingId) => ({
        url: `/api/admin/listings/${listingId}`,
        method: "GET",
      }),
      providesTags: (_result, _error, id) => [
        { type: "listings" as const, id },
        { type: "listings" as const, id: "LIST" },
      ],
    }),

    // 9. Approve Free PG Listing
    approveListing: builder.mutation<ApiResponse<ApproveListingResponseData>, string>({
      query: (listingId) => ({
        url: `/api/admin/listings/${listingId}/approve`,
        method: "PATCH",
      }),
      invalidatesTags: (_result, _error, listingId) => [
        { type: "listings" as const, id: listingId },
        { type: "listings" as const, id: "LIST" },
      ],
    }),

    // 9b. Get WhatsApp Share Link for Approved PG Listing
    getListingWhatsAppShare: builder.query<
      ApiResponse<ListingWhatsAppShareResponseData>,
      string
    >({
      query: (listingId) => ({
        url: `/api/admin/listings/${listingId}/whatsapp-share`,
        method: "GET",
      }),
    }),

    // 10. Reject Free PG Listing
    rejectListing: builder.mutation<
      ApiResponse<Listing>,
      { listingId: string; payload?: RejectListingDTO }
    >({
      query: ({ listingId, payload }) => ({
        url: `/api/admin/listings/${listingId}/reject`,
        method: "PATCH",
        data: payload || {},
      }),
      invalidatesTags: (_result, _error, { listingId }) => [
        { type: "listings" as const, id: listingId },
        { type: "listings" as const, id: "LIST" },
      ],
    }),

    // 11. Edit / Update Free PG Listing
    updateListing: builder.mutation<
      ApiResponse<Listing>,
      { listingId: string; payload: UpdateListingDTO }
    >({
      query: ({ listingId, payload }) => ({
        url: `/api/admin/listings/${listingId}`,
        method: "PATCH",
        data: payload,
      }),
      invalidatesTags: (_result, _error, { listingId }) => [
        { type: "listings" as const, id: listingId },
        { type: "listings" as const, id: "LIST" },
      ],
    }),

    // 12. Claim / Link Free PG Listing to Tenant organization
    claimListing: builder.mutation<
      ApiResponse<Listing>,
      { listingId: string; payload: ClaimListingDTO }
    >({
      query: ({ listingId, payload }) => ({
        url: `/api/admin/listings/${listingId}/claim`,
        method: "POST",
        data: payload,
      }),
      invalidatesTags: (_result, _error, { listingId }) => [
        { type: "listings" as const, id: listingId },
        { type: "listings" as const, id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetDepositsQuery,
  useGetDepositByIdQuery,
  useRefundDepositMutation,
  useGetBedsQuery,
  useGetBedCheckoutSummaryQuery,
  useReleaseBedMutation,
  useGetListingsQuery,
  useGetListingByIdQuery,
  useApproveListingMutation,
  useLazyGetListingWhatsAppShareQuery,
  useRejectListingMutation,
  useUpdateListingMutation,
  useClaimListingMutation,
} = residozApi;

let storeDispatch: ((action: any) => void) | null = null;

export const setStoreDispatch = (dispatch: (action: any) => void) => {
  storeDispatch = dispatch;
};

/**
 * Global cache invalidation dispatcher for Redux Toolkit Query tags
 * Invalidates ['deposits'], ['beds'], and ['listings'] across the application.
 */
export const invalidateCacheTags = (
  tags: ("deposits" | "beds" | "listings" | string)[]
) => {
  if (storeDispatch) {
    storeDispatch(residozApi.util.invalidateTags(tags as any));
    if (tags.some((t) => t === "beds" || t === "deposits" || t === "properties")) {
      storeDispatch({ type: "dashboard/invalidateDashboardCache" });
      storeDispatch({ type: "property/invalidatePropertiesCache" });
    }
  }

  // Also broadcast event so mounted pages re-fetch immediately
  window.dispatchEvent(
    new CustomEvent("residoz:cache_invalidated", { detail: { tags } })
  );
};
