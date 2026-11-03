import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { ApiResponse } from "../../../types/api.types";
import type {
  PublicPgListingsResponseData,
  PublicPgQueryParams,
  PublicLocationsResponseData,
  PublicPgDetail,
  PropertyLookupResult,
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
    prepareHeaders: (headers) => {
      headers.set("Content-Type", "application/json");
      return headers;
    },
  }),
  tagTypes: ["PublicListings", "PublicLocations", "PublicPgDetail", "PropertyLookup"],
  endpoints: (builder) => ({
    // 1. Public PG Listings with filters and pagination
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

    // 3. Public PG Details by ID
    getPublicPgById: builder.query<ApiResponse<PublicPgDetail>, string>({
      query: (id) => ({
        url: `/api/pg/listings/${id}`,
        method: "GET",
      }),
      providesTags: (_result, _error, id) => [{ type: "PublicPgDetail", id }],
    }),

    // 4. Public Property Lookup by code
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
  useLookupPropertyByCodeQuery,
  useLazyLookupPropertyByCodeQuery,
} = publicPgApi;

