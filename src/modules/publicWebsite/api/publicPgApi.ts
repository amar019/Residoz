import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { ApiResponse } from "../../../types/api.types";
import type {
  PublicPgListingsResponseData,
  PublicPgQueryParams,
  PublicLocationsResponseData,
  PublicPgDetail,
  PropertyLookupResult,
  FreeListingSubmitResponse,
} from "../types/publicPg.types";

const baseUrl = import.meta.env.VITE_API_BASE_URL || "";

/**
 * Public PG RTK Query Service
 * Strictly decoupled from dashboard auth interceptors.
 * Does NOT attach auth headers or redirect on 401/404.
 */
export const publicPgApi = createApi({
  reducerPath: "publicPgApi",
  baseQuery: fetchBaseQuery({
    baseUrl,
    prepareHeaders: (headers, { endpoint }) => {
      // When submitting multipart form data, omit Content-Type so browser sets boundary
      if (endpoint !== "submitFreeListing") {
        headers.set("Content-Type", "application/json");
      }
      return headers;
    },
  }),
  tagTypes: ["PublicListings", "PublicLocations", "PublicPgDetail", "PropertyLookup"],
  endpoints: (builder) => ({
    // 1. Unified Public PG Listings feed (VERIFIED_PARTNER & FREE_LISTING)
    getPublicListings: builder.query<
      ApiResponse<PublicPgListingsResponseData>,
      PublicPgQueryParams | void
    >({
      query: (params) => {
        const cleanParams: Record<string, any> = {};
        if (params) {
          Object.entries(params).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== "") {
              cleanParams[key] = value;
            }
          });
        }
        return {
          url: "/api/pg/listings",
          method: "GET",
          params: cleanParams,
        };
      },
      providesTags: ["PublicListings"],
    }),

    // 2. Public PG Locations and popular city counts
    getPublicLocations: builder.query<ApiResponse<PublicLocationsResponseData>, void>({
      query: () => ({
        url: "/api/pg/listings/locations",
        method: "GET",
      }),
      providesTags: ["PublicLocations"],
    }),

    // 3. Public PG Details by ID (supports /api/pg/listings/:id and /api/pgs/:id)
    getPublicPgById: builder.query<ApiResponse<PublicPgDetail>, string>({
      async queryFn(id, _queryApi, _extraOptions, fetchWithBQ) {
        const primary = await fetchWithBQ({
          url: `/api/pg/listings/${id}`,
          method: "GET",
        });

        if (!primary.error) {
          return { data: primary.data as ApiResponse<PublicPgDetail> };
        }

        if (primary.error.status === 404) {
          const fallback = await fetchWithBQ({
            url: `/api/pgs/${id}`,
            method: "GET",
          });
          if (!fallback.error) {
            return { data: fallback.data as ApiResponse<PublicPgDetail> };
          }
          return { error: fallback.error };
        }

        return { error: primary.error };
      },
      providesTags: (_result, _error, id) => [{ type: "PublicPgDetail", id }],
    }),

    // 4. Submit Free Community PG Listing (Public without login)
    submitFreeListing: builder.mutation<
      ApiResponse<FreeListingSubmitResponse>,
      FormData | Record<string, any>
    >({
      query: (body) => ({
        url: "/api/pg/listings/submit",
        method: "POST",
        body,
      }),
      invalidatesTags: ["PublicListings", "PublicLocations"],
    }),

    // 5. Public Property Lookup by code
    lookupPropertyByCode: builder.query<ApiResponse<PropertyLookupResult>, string>({
      query: (code) => ({
        url: "/api/pg/properties/lookup",
        method: "GET",
        params: { code: code.trim().toUpperCase() },
      }),
      providesTags: (_result, _error, code) => [{ type: "PropertyLookup", id: code }],
    }),
  }),
});

export const {
  useGetPublicListingsQuery,
  useGetPublicLocationsQuery,
  useGetPublicPgByIdQuery,
  useSubmitFreeListingMutation,
  useLookupPropertyByCodeQuery,
  useLazyLookupPropertyByCodeQuery,
} = publicPgApi;
