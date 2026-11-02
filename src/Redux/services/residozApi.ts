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
  tagTypes: ["deposits", "beds"],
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
  }),
});

export const {
  useGetDepositsQuery,
  useGetDepositByIdQuery,
  useRefundDepositMutation,
  useGetBedsQuery,
  useGetBedCheckoutSummaryQuery,
  useReleaseBedMutation,
} = residozApi;

let storeDispatch: ((action: any) => void) | null = null;

export const setStoreDispatch = (dispatch: (action: any) => void) => {
  storeDispatch = dispatch;
};

/**
 * Global cache invalidation dispatcher for Redux Toolkit Query tags
 * Invalidates both ['deposits'] and ['beds'] across the application.
 */
export const invalidateCacheTags = (tags: ("deposits" | "beds" | string)[]) => {
  if (storeDispatch) {
    storeDispatch(residozApi.util.invalidateTags(tags as any));
  }

  // Also broadcast event so mounted pages re-fetch immediately
  window.dispatchEvent(
    new CustomEvent("residoz:cache_invalidated", { detail: { tags } })
  );
};
