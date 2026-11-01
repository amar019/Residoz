import { api } from "../../lib/axios";
import type { ApiResponse } from "../../types/api.types";
import type {
  Property,
  PropertyContact,
  CreatePropertyDTO,
  UpdatePropertyDTO,
  PropertyQueryParams,
  PropertyStatus,
  PropertyDashboardStats,
  PropertyLookupResult,
} from "../../types/property.types";
import { sanitizeStringList } from "./propertyUtils";

/**
 * Helper to build FormData for property creation or update.
 */
function buildPropertyFormData(
  data: CreatePropertyDTO | UpdatePropertyDTO,
  files?: File[],
): FormData {
  const formData = new FormData();

  if (data.name) formData.append("name", data.name);
  if (data.pgType) formData.append("pgType", data.pgType);

  if (data.address) {
    formData.append("address", JSON.stringify(data.address));
    // Also append flattened fields for backends expecting direct address keys
    if (data.address.street) formData.append("address[street]", data.address.street);
    if (data.address.city) formData.append("address[city]", data.address.city);
    if (data.address.state) formData.append("address[state]", data.address.state);
    if (data.address.zipCode) formData.append("address[zipCode]", data.address.zipCode);
  }

  if (data.contact) {
    const cleanContact: Record<string, string> = {};
    if (data.contact.phone && data.contact.phone.trim()) {
      cleanContact.phone = data.contact.phone.trim();
    }
    if (data.contact.email && data.contact.email.trim()) {
      cleanContact.email = data.contact.email.trim();
    }
    formData.append("contact", JSON.stringify(cleanContact));
    if (cleanContact.phone) formData.append("contact[phone]", cleanContact.phone);
    if (cleanContact.email) formData.append("contact[email]", cleanContact.email);
  }

  // Append array items properly for multipart/form-data (avoid JSON.stringify string conversion)
  if (data.amenities) {
    const cleanAmenities = sanitizeStringList(data.amenities);
    cleanAmenities.forEach((item) => {
      formData.append("amenities", item);
      formData.append("amenities[]", item);
    });
  }

  if (data.rules) {
    const cleanRules = sanitizeStringList(data.rules);
    cleanRules.forEach((item) => {
      formData.append("rules", item);
      formData.append("rules[]", item);
    });
  }

  // Handle photo additions / removals / replacements
  if ("photos" in data && data.photos && data.photos.length > 0) {
    const cleanPhotos = sanitizeStringList(data.photos);
    cleanPhotos.forEach((photo) => {
      formData.append("photos", photo);
      formData.append("photos[]", photo);
    });
  }
  if ("addPhotos" in data && data.addPhotos && data.addPhotos.length > 0) {
    const cleanAddPhotos = sanitizeStringList(data.addPhotos);
    cleanAddPhotos.forEach((photo) => {
      formData.append("addPhotos", photo);
      formData.append("addPhotos[]", photo);
    });
  }
  if ("removePhotos" in data && data.removePhotos && data.removePhotos.length > 0) {
    const cleanRemovePhotos = sanitizeStringList(data.removePhotos);
    cleanRemovePhotos.forEach((photo) => {
      formData.append("removePhotos", photo);
      formData.append("removePhotos[]", photo);
    });
  }

  // Append binary image files (Array of image files, up to 10 files per request, max 5MB each)
  if (files && files.length > 0) {
    files.forEach((file) => {
      formData.append("photos", file);
    });
  }

  return formData;
}

/**
 * POST /api/pg/properties
 * Required Role: PG_ADMIN
 * Create a new PG property. Accepts JSON or multipart/form-data for direct photo file uploads.
 */
export const createPropertyAPI = async (
  payload: CreatePropertyDTO,
): Promise<ApiResponse<Property>> => {
  const hasFiles = payload.files && payload.files.length > 0;

  if (hasFiles) {
    const formData = buildPropertyFormData(payload, payload.files);
    // Let browser and axios set the multipart boundary automatically
    const response = await api.post<ApiResponse<Property>>("/api/pg/properties", formData, {
      headers: {
        "Content-Type": undefined,
      },
    });
    return response.data;
  }

  // Pure JSON payload without binary files
  const { files: _, ...jsonBody } = payload;
  const formattedContact: PropertyContact = {
    phone: jsonBody.contact?.phone?.trim() || "",
    ...(jsonBody.contact?.email && jsonBody.contact.email.trim()
      ? { email: jsonBody.contact.email.trim() }
      : {}),
  };
  const formattedBody = {
    ...jsonBody,
    contact: formattedContact,
    amenities: sanitizeStringList(jsonBody.amenities),
    rules: sanitizeStringList(jsonBody.rules),
    photos: jsonBody.photos ? sanitizeStringList(jsonBody.photos) : [],
  };
  const response = await api.post<ApiResponse<Property>>("/api/pg/properties", formattedBody);
  return response.data;
};

/**
 * GET /api/pg/properties
 * Required Role: PG_ADMIN
 * List all properties belonging to caller's tenant.
 * Query Params: ?status=ACTIVE&pgType=BOYS
 */
export const getPropertiesAPI = async (
  queryParams?: PropertyQueryParams,
): Promise<ApiResponse<Property[]>> => {
  const params: Record<string, string> = {};

  if (queryParams?.status && queryParams.status !== "ALL") {
    params.status = queryParams.status;
  }
  if (queryParams?.pgType && queryParams.pgType !== "ALL") {
    params.pgType = queryParams.pgType;
  }

  const response = await api.get<ApiResponse<Property[]>>("/api/pg/properties", { params });
  return response.data;
};

/**
 * GET /api/pg/properties/:propertyId
 * Required Role: PG_ADMIN
 * Get property details by property ID.
 */
export const getPropertyByIdAPI = async (
  propertyId: string,
): Promise<ApiResponse<Property>> => {
  const response = await api.get<ApiResponse<Property>>(`/api/pg/properties/${propertyId}`);
  return response.data;
};

/**
 * PATCH /api/pg/properties/:propertyId
 * Required Role: PG_ADMIN
 * Update property details. Accepts JSON or multipart/form-data for uploading new photos directly.
 * Supports photo additions (addPhotos), removals (removePhotos), or full photo array replacements (photos).
 */
export const updatePropertyAPI = async (
  propertyId: string,
  payload: UpdatePropertyDTO,
): Promise<ApiResponse<Property>> => {
  const hasFiles = payload.newFiles && payload.newFiles.length > 0;

  if (hasFiles) {
    const formData = buildPropertyFormData(payload, payload.newFiles);
    const response = await api.patch<ApiResponse<Property>>(
      `/api/pg/properties/${propertyId}`,
      formData,
      {
        headers: {
          "Content-Type": undefined,
        },
      },
    );
    return response.data;
  }

  // Pure JSON update
  const { newFiles: _, ...jsonBody } = payload;
  const formattedContact = jsonBody.contact
    ? {
        ...(jsonBody.contact.phone ? { phone: jsonBody.contact.phone.trim() } : {}),
        ...(jsonBody.contact.email && jsonBody.contact.email.trim()
          ? { email: jsonBody.contact.email.trim() }
          : {}),
      }
    : undefined;
  const formattedBody = {
    ...jsonBody,
    ...(formattedContact ? { contact: formattedContact } : {}),
    ...(jsonBody.amenities ? { amenities: sanitizeStringList(jsonBody.amenities) } : {}),
    ...(jsonBody.rules ? { rules: sanitizeStringList(jsonBody.rules) } : {}),
    ...(jsonBody.photos ? { photos: sanitizeStringList(jsonBody.photos) } : {}),
    ...(jsonBody.addPhotos ? { addPhotos: sanitizeStringList(jsonBody.addPhotos) } : {}),
    ...(jsonBody.removePhotos ? { removePhotos: sanitizeStringList(jsonBody.removePhotos) } : {}),
  };
  const response = await api.patch<ApiResponse<Property>>(
    `/api/pg/properties/${propertyId}`,
    formattedBody,
  );
  return response.data;
};

/**
 * PATCH /api/pg/properties/:propertyId/status
 * Required Role: PG_ADMIN
 * Change property status (ACTIVE or INACTIVE).
 */
export const updatePropertyStatusAPI = async (
  propertyId: string,
  status: PropertyStatus,
): Promise<ApiResponse<Property>> => {
  const response = await api.patch<ApiResponse<Property>>(
    `/api/pg/properties/${propertyId}/status`,
    { status },
  );
  return response.data;
};

/**
 * DELETE /api/pg/properties/:propertyId
 * Required Role: PG_ADMIN
 * Delete property by ID.
 */
export const deletePropertyAPI = async (
  propertyId: string,
): Promise<ApiResponse<{ id: string; message: string }>> => {
  const response = await api.delete<ApiResponse<{ id: string; message: string }>>(
    `/api/pg/properties/${propertyId}`,
  );
  return response.data;
};

/**
 * GET /api/pg/properties/:propertyId/dashboard
 * Required Role: PG_ADMIN
 * Retrieve per-property summary dashboard and statistics.
 */
export const getPropertyDashboardAPI = async (
  propertyId: string,
): Promise<ApiResponse<PropertyDashboardStats>> => {
  const response = await api.get<ApiResponse<PropertyDashboardStats>>(
    `/api/pg/properties/${propertyId}/dashboard`,
  );
  return response.data;
};

/**
 * GET /api/pg/properties/lookup?code=SUNS4K2
 * Lookup property details by its auto-generated property code.
 * Used during resident registration to verify building identity.
 */
export const lookupPropertyByCodeAPI = async (
  code: string,
): Promise<ApiResponse<PropertyLookupResult>> => {
  const response = await api.get<ApiResponse<PropertyLookupResult>>(
    "/api/pg/properties/lookup",
    {
      params: { code: code.trim().toUpperCase() },
    },
  );
  return response.data;
};

