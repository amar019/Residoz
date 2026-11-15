import type {
  PublicPgListingsResponseData,
  PublicPgQueryParams,
  PublicLocationsResponseData,
  PublicPgDetail,
  FreeListingSubmitResponse,
  FreeListingSubmitDTO,
} from "../types/publicPg.types";

const BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

/**
 * Public Listing Service
 * Standalone, decoupled service for public website operations.
 * Strictly avoids attaching authenticated dashboard tokens or intercepting 401/404 redirects.
 */
export const publicListingService = {
  /**
   * 1. GET /api/pg/listings - Unified Public Listing Feed
   * Returns registered properties from active PG partners + approved free community listings
   */
  async getListings(
    params: PublicPgQueryParams = {}
  ): Promise<{ data: PublicPgListingsResponseData; message?: string }> {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== "") {
        searchParams.append(key, String(val));
      }
    });

    const url = `${BASE_URL}/api/pg/listings?${searchParams.toString()}`;
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || `Failed to fetch listings (${response.status})`);
    }

    const json = await response.json();
    return json;
  },

  /**
   * 2. GET /api/pg/listings/locations - Public Locations & Counts
   */
  async getLocations(): Promise<{ data: PublicLocationsResponseData; message?: string }> {
    const url = `${BASE_URL}/api/pg/listings/locations`;
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || `Failed to fetch locations (${response.status})`);
    }

    const json = await response.json();
    return json;
  },

  /**
   * 3. GET /api/pg/listings/:id - Property Details
   * Supports both VERIFIED_PARTNER and FREE_LISTING sources
   */
  async getListingById(
    id: string
  ): Promise<{ data: PublicPgDetail; message?: string }> {
    const url = `${BASE_URL}/api/pg/listings/${id}`;
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.message || `Failed to fetch property details (${response.status})`);
    }

    const json = await response.json();
    return json;
  },

  /**
   * 4. POST /api/pg/listings/submit - Free PG Submission (No Auth)
   * Handles multipart/form-data upload with existing owner detection
   */
  async submitListing(
    payload: FormData | FreeListingSubmitDTO
  ): Promise<FreeListingSubmitResponse> {
    let body: FormData | string;
    const headers: Record<string, string> = {
      Accept: "application/json",
    };

    if (payload instanceof FormData) {
      body = payload;
      // Do NOT set Content-Type header so browser sets multipart/form-data with boundary
    } else {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(payload);
    }

    // Try primary endpoint first, then aliases if necessary
    const endpoints = [
      `${BASE_URL}/api/pg/listings/submit`,
      `${BASE_URL}/api/pgs/submit`,
      `${BASE_URL}/api/pg/listings/public-submit`,
    ];

    let lastError: Error | null = null;

    for (const url of endpoints) {
      try {
        const response = await fetch(url, {
          method: "POST",
          headers,
          body,
        });

        const json = await response.json().catch(() => ({}));

        // Handle existing owner detection returned from backend (e.g. 200 with isExistingOwner or 409)
        if (response.status === 409 || json.isExistingOwner) {
          return {
            success: false,
            isExistingOwner: true,
            message:
              json.message ||
              "This mobile number matches an existing registered PG owner account.",
            data: json.data || json,
          };
        }

        if (!response.ok) {
          const detailMsg =
            (json.error?.details && Array.isArray(json.error.details)
              ? json.error.details
                  .map((d: any) => `${d.field ? `${d.field}: ` : ""}${d.message}`)
                  .join(", ")
              : null) ||
            json.message ||
            `Submission failed with status ${response.status}`;
          throw new Error(detailMsg);
        }

        return {
          success: true,
          isExistingOwner: false,
          message: json.message || "Your PG has been submitted successfully!",
          listingId: json.data?._id || json.data?.id || json.listingId,
          data: json.data || json,
        };
      } catch (err: any) {
        lastError = err;
        // If 404 on alias endpoint, try the next one; otherwise throw
        if (err.message && !err.message.includes("404")) {
          throw err;
        }
      }
    }

    throw lastError || new Error("Failed to submit PG listing. Please try again.");
  },
};

