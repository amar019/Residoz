/**
 * Consistent API error message extraction and handling
 * Supports backend error codes:
 * - UNAUTHORIZED
 * - ROLE_NOT_AUTHORIZED
 * - TENANT_DISABLED
 * - TENANT_SUSPENDED
 * - INVALID_INPUT
 */

interface AxiosLikeError {
  response?: {
    status?: number;
    data?: {
      code?: string;
      message?: string;
      error?: {
        code?: string;
        details?: unknown;
      } | string;
    };
  };
  status?: number;
  data?: {
    code?: string;
    message?: string;
    error?: {
      code?: string;
      details?: unknown;
    } | string;
  };
  message?: string;
}

export function extractApiFieldErrors(err: unknown): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  if (!err) return fieldErrors;

  const axiosError = err as AxiosLikeError;
  const data = axiosError.response?.data ?? axiosError.data;

  if (data?.error && typeof data.error === "object" && Array.isArray((data.error as any).details)) {
    const details = (data.error as any).details as Array<{ field?: string; message?: string }>;
    for (const item of details) {
      if (item.field && item.message) {
        fieldErrors[item.field] = item.message;
      }
    }
  }

  return fieldErrors;
}

export function extractApiErrorMessage(err: unknown, fallbackMessage = "An unexpected error occurred"): string {
  if (!err) return fallbackMessage;

  const axiosError = err as AxiosLikeError;
  const data = axiosError.response?.data ?? axiosError.data;
  const status = axiosError.response?.status ?? axiosError.status;

  // Extract structured backend code if provided
  let errorCode = "";
  if (data?.error && typeof data.error === "object" && "code" in data.error) {
    errorCode = data.error.code || "";
  } else if (typeof data?.code === "string") {
    errorCode = data.code;
  } else if (typeof data?.error === "string") {
    errorCode = data.error;
  }

  // Check structured backend field validation details first
  if (data?.error && typeof data.error === "object" && Array.isArray((data.error as any).details)) {
    const details = (data.error as any).details as Array<{ field?: string; message?: string }>;
    const messages = details
      .map((d) => d.message)
      .filter((m): m is string => Boolean(m && typeof m === "string" && m.trim()));
    if (messages.length > 0) {
      return messages.join(". ");
    }
  }

  // Handle specific known error codes
  switch (errorCode.toUpperCase()) {
    case "UNAUTHORIZED":
      return "Your session is invalid or expired. Please sign in again.";
    case "ROLE_NOT_AUTHORIZED":
      return "Access denied: This action strictly requires the PG_ADMIN role.";
    case "TENANT_DISABLED":
      return "Your organization / PG tenant account has been disabled. Please contact administrator.";
    case "TENANT_SUSPENDED":
      return "Your PG tenant account is suspended. Operations are restricted.";
    case "INVALID_INPUT":
      return data?.message || "Please check your inputs. Some fields are invalid or missing.";
    case "DUPLICATE_SECTION_NAME":
      return data?.message || "Section names must be unique within the same room.";
    case "TOTAL_BEDS_MISMATCH":
      return data?.message || "Room total bed capacity must match the sum of all section bed counts.";
    case "ROOM_CAPACITY_BELOW_EXISTING_BEDS":
      return data?.message || "Cannot reduce room capacity below the number of existing beds.";
    case "SECTION_CAPACITY_BELOW_EXISTING_BEDS":
      return data?.message || "Cannot reduce a section's capacity below the beds already assigned to it.";
    case "SECTION_HAS_BEDS":
      return data?.message || "Cannot remove a section that still has beds assigned. Reassign or delete those beds first.";
    case "BED_NUMBER_EXISTS":
      return data?.message || "This bed number already exists in the room.";
    case "SECTION_REQUIRED":
      return data?.message || "Please select a sharing section for this bed.";
    case "ROOM_BED_LIMIT_REACHED":
      return data?.message || "Room bed limit reached. Increase room capacity before adding more beds.";
    case "SECTION_BED_LIMIT_REACHED":
      return data?.message || "Selected section is already at full bed capacity.";
    default:
      break;
  }

  // Check HTTP status fallback
  if (status === 401) {
    return "Session expired or unauthorized. Please log in.";
  }
  if (status === 403) {
    return data?.message || "You do not have permission to perform this operation.";
  }
  if (status === 404) {
    return data?.message || "Requested resource was not found.";
  }
  if (status === 409) {
    return data?.message || "Conflict: A record with this identifier or number already exists.";
  }

  // Direct backend message
  if (typeof data?.message === "string" && data.message.trim()) {
    return data.message;
  }

  if (typeof axiosError.message === "string" && axiosError.message.trim()) {
    return axiosError.message;
  }

  return fallbackMessage;
}
