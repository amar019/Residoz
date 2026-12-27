import { createApi, type BaseQueryFn } from "@reduxjs/toolkit/query/react";
import type { AxiosRequestConfig, AxiosError } from "axios";
import { api } from "../../lib/axios";
import type { ApiResponse } from "../../types/api.types";
import {
  PAYMENT_TIMEOUT_MS,
  buildIdempotencyHeaders,
} from "../../utils/idempotency";
import type {
  DepositRecord,
  DepositListResponse,
  DepositQueryParams,
  RecordDepositPaymentDTO,
  ProcessDepositRefundDTO,
} from "../../types/deposit.types";
import type {
  Bed,
  CreateBedDTO,
  UpdateBedDTO,
  UpdateBedStatusDTO,
  BedQueryParams,
  AvailableBedsQueryParams,
  AllocateBedDTO,
  BedAllocationResponse,
  ReleaseBedDTO,
  ReleaseBedResponseData,
  BedCheckoutSummary,
  TransferBedDTO,
  TransferBedResponseData,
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
import type {
  AccountDeletionRequest,
  AccountDeletionListResponse,
  AccountDeletionQueryParams,
  UpdateAccountDeletionStatusDTO,
} from "../../types/accountDeletion.types";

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
      timeout?: AxiosRequestConfig["timeout"];
    },
    unknown,
    unknown
  > =>
  async ({ url, method = "GET", data, params, headers, timeout }) => {
    try {
      const result = await api({
        url,
        method,
        data,
        params,
        headers,
        timeout,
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

const invalidateDashboardAndPropertyCaches = async (
  _arg: unknown,
  { dispatch, queryFulfilled }: { dispatch: (action: unknown) => void; queryFulfilled: Promise<unknown> },
) => {
  try {
    await queryFulfilled;
    dispatch({ type: "dashboard/invalidateDashboardCache" });
    dispatch({ type: "property/invalidatePropertiesCache" });
  } catch {
    // Mutation failed; skip cache invalidation
  }
};

/**
 * Residoz RTK Query API Service
 * Centralizes tag invalidation across the application.
 */
export const residozApi = createApi({
  reducerPath: "residozApi",
  baseQuery: axiosBaseQuery(),
  tagTypes: ["deposits", "beds", "listings", "accountDeletionRequests"],
  endpoints: (builder) => ({
    // 1. Deposits list
    getDeposits: builder.query<ApiResponse<DepositListResponse>, DepositQueryParams | void>({
      query: (params) => {
        const queryParams: Record<string, string | number> = {};
        if (params?.propertyId) queryParams.propertyId = params.propertyId;
        if (params?.userId) queryParams.userId = params.userId;
        if (params?.status && params.status !== "ALL") queryParams.status = params.status;
        if (params?.search) queryParams.search = params.search;
        if (params?.page) queryParams.page = params.page;
        if (params?.limit) queryParams.limit = params.limit;
        return {
          url: "/api/pg/deposits",
          method: "GET",
          params: queryParams,
        };
      },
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

    // 3. Record deposit payment mutation
    recordDepositPayment: builder.mutation<
      ApiResponse<{ deposit: DepositRecord; receiptNumber?: string; message?: string }>,
      { depositId: string; payload: RecordDepositPaymentDTO; idempotencyKey?: string }
    >({
      query: ({ depositId, payload, idempotencyKey }) => ({
        url: `/api/pg/deposits/${depositId}/pay`,
        method: "POST",
        data: payload,
        headers: buildIdempotencyHeaders(idempotencyKey),
        timeout: PAYMENT_TIMEOUT_MS,
      }),
      invalidatesTags: (_result, _error, { depositId }) => [
        { type: "deposits", id: depositId },
        "deposits",
      ],
      onQueryStarted: invalidateDashboardAndPropertyCaches,
    }),

    // 4. Refund deposit mutation
    refundDeposit: builder.mutation<
      ApiResponse<DepositRecord>,
      { depositId: string; payload: ProcessDepositRefundDTO; idempotencyKey?: string }
    >({
      query: ({ depositId, payload, idempotencyKey }) => ({
        url: `/api/pg/deposits/${depositId}/refund`,
        method: "POST",
        data: payload,
        headers: buildIdempotencyHeaders(idempotencyKey),
        timeout: PAYMENT_TIMEOUT_MS,
      }),
      invalidatesTags: ["deposits", "beds"],
      onQueryStarted: invalidateDashboardAndPropertyCaches,
    }),

    // 5. Beds list
    getBeds: builder.query<ApiResponse<Bed[]>, BedQueryParams | void>({
      query: (params) => {
        const queryParams: Record<string, string> = {};
        if (params?.propertyId) queryParams.propertyId = params.propertyId;
        if (params?.buildingId) queryParams.buildingId = params.buildingId;
        if (params?.floorId) queryParams.floorId = params.floorId;
        if (params?.roomId) queryParams.roomId = params.roomId;
        if (params?.sectionId) queryParams.sectionId = params.sectionId;
        if (params?.status && params.status !== "ALL") queryParams.status = params.status;
        return {
          url: "/api/pg/beds",
          method: "GET",
          params: queryParams,
        };
      },
      providesTags: ["beds"],
    }),

    // 6. Available beds list
    getAvailableBeds: builder.query<
      ApiResponse<Bed[]>,
      AvailableBedsQueryParams | void
    >({
      query: (params) => {
        const queryParams: Record<string, string> = {};
        if (params?.propertyId) queryParams.propertyId = params.propertyId;
        if (params?.buildingId) queryParams.buildingId = params.buildingId;
        if (params?.floorId) queryParams.floorId = params.floorId;
        if (params?.roomId) queryParams.roomId = params.roomId;
        if (params?.roomType && params.roomType !== "ALL") queryParams.roomType = params.roomType;
        return {
          url: "/api/pg/beds/available",
          method: "GET",
          params: queryParams,
        };
      },
      providesTags: ["beds"],
    }),

    // 7. Bed Checkout Summary
    getBedCheckoutSummary: builder.query<ApiResponse<BedCheckoutSummary>, string>({
      query: (bedId) => ({
        url: `/api/pg/beds/${bedId}/checkout-summary`,
        method: "GET",
      }),
      providesTags: (_result, _error, id) => [{ type: "beds", id }, "beds"],
    }),

    // 8. Create Bed
    createBed: builder.mutation<ApiResponse<Bed>, CreateBedDTO>({
      query: (payload) => ({
        url: "/api/pg/beds",
        method: "POST",
        data: payload,
      }),
      invalidatesTags: ["beds"],
      onQueryStarted: invalidateDashboardAndPropertyCaches,
    }),

    // 9. Update Bed
    updateBed: builder.mutation<ApiResponse<Bed>, { bedId: string; payload: UpdateBedDTO }>({
      query: ({ bedId, payload }) => ({
        url: `/api/pg/beds/${bedId}`,
        method: "PATCH",
        data: payload,
      }),
      invalidatesTags: ["beds"],
    }),

    // 10. Update Bed Status
    updateBedStatus: builder.mutation<
      ApiResponse<Bed>,
      { bedId: string; payload: UpdateBedStatusDTO }
    >({
      query: ({ bedId, payload }) => ({
        url: `/api/pg/beds/${bedId}/status`,
        method: "PATCH",
        data: payload,
      }),
      invalidatesTags: ["beds"],
      onQueryStarted: invalidateDashboardAndPropertyCaches,
    }),

    // 11. Delete Bed
    deleteBed: builder.mutation<ApiResponse<{ id: string; message: string }>, string>({
      query: (bedId) => ({
        url: `/api/pg/beds/${bedId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["beds"],
      onQueryStarted: invalidateDashboardAndPropertyCaches,
    }),

    // 12. Allocate Bed
    allocateBed: builder.mutation<
      ApiResponse<BedAllocationResponse>,
      { bedId: string; payload: AllocateBedDTO }
    >({
      query: ({ bedId, payload }) => ({
        url: `/api/pg/beds/${bedId}/allocate`,
        method: "POST",
        data: payload,
      }),
      invalidatesTags: ["beds", "deposits"],
      onQueryStarted: invalidateDashboardAndPropertyCaches,
    }),

    // 13. Release Bed (supports standard release and combined 1-step settlement)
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
      onQueryStarted: invalidateDashboardAndPropertyCaches,
    }),

    // 13b. Transfer Bed (within same PG or across PGs in same tenant)
    transferBed: builder.mutation<
      ApiResponse<TransferBedResponseData>,
      { bedId: string; payload: TransferBedDTO }
    >({
      query: ({ bedId, payload }) => ({
        url: `/api/pg/beds/${bedId}/transfer`,
        method: "POST",
        data: payload,
      }),
      invalidatesTags: ["beds", "deposits"],
      onQueryStarted: invalidateDashboardAndPropertyCaches,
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

    // 13. Super Admin: List Account Deletion Requests (DPDP)
    getAccountDeletionRequests: builder.query<
      ApiResponse<AccountDeletionListResponse>,
      AccountDeletionQueryParams | void
    >({
      query: (params) => {
        const queryParams: Record<string, string | number> = {};
        if (params?.status && params.status !== "ALL") queryParams.status = params.status;
        if (params?.role && params.role !== "ALL") queryParams.role = params.role;
        if (params?.search?.trim()) queryParams.search = params.search.trim();
        if (params?.page) queryParams.page = params.page;
        if (params?.limit) queryParams.limit = params.limit;
        return {
          url: "/api/admin/account-deletion-requests",
          method: "GET",
          params: queryParams,
        };
      },
      providesTags: (result) => {
        const items = result?.data?.requests ?? [];
        return [
          { type: "accountDeletionRequests" as const, id: "LIST" },
          ...items.map((item) => ({
            type: "accountDeletionRequests" as const,
            id: item._id,
          })),
        ];
      },
    }),

    // 14. Super Admin: Get Account Deletion Request Details by ID
    getAccountDeletionRequestById: builder.query<
      ApiResponse<AccountDeletionRequest>,
      string
    >({
      query: (id) => ({
        url: `/api/admin/account-deletion-requests/${id}`,
        method: "GET",
      }),
      providesTags: (_result, _error, id) => [
        { type: "accountDeletionRequests" as const, id },
      ],
    }),

    // 15. Super Admin: Update Account Deletion Request Status
    updateAccountDeletionStatus: builder.mutation<
      ApiResponse<AccountDeletionRequest>,
      { id: string; payload: UpdateAccountDeletionStatusDTO }
    >({
      query: ({ id, payload }) => ({
        url: `/api/admin/account-deletion-requests/${id}/status`,
        method: "PATCH",
        data: payload,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "accountDeletionRequests" as const, id },
        { type: "accountDeletionRequests" as const, id: "LIST" },
      ],
    }),
  }),
});

export const {
  useGetDepositsQuery,
  useLazyGetDepositsQuery,
  useGetDepositByIdQuery,
  useLazyGetDepositByIdQuery,
  useRecordDepositPaymentMutation,
  useRefundDepositMutation,
  useGetBedsQuery,
  useGetAvailableBedsQuery,
  useGetBedCheckoutSummaryQuery,
  useLazyGetBedCheckoutSummaryQuery,
  useCreateBedMutation,
  useUpdateBedMutation,
  useUpdateBedStatusMutation,
  useDeleteBedMutation,
  useAllocateBedMutation,
  useReleaseBedMutation,
  useTransferBedMutation,
  useGetListingsQuery,
  useGetListingByIdQuery,
  useApproveListingMutation,
  useLazyGetListingWhatsAppShareQuery,
  useRejectListingMutation,
  useUpdateListingMutation,
  useClaimListingMutation,
  useGetAccountDeletionRequestsQuery,
  useGetAccountDeletionRequestByIdQuery,
  useUpdateAccountDeletionStatusMutation,
} = residozApi;
