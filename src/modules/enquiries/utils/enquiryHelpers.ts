import type { Enquiry } from "../../../types/enquiry.types";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";

const OBJECT_ID_REGEX = /^[a-f0-9]{24}$/i;

export const getEnquiryResidentName = (enquiry: Enquiry): string => {
  if (enquiry.residentName && enquiry.residentName.trim()) {
    return enquiry.residentName.trim();
  }
  if (typeof enquiry.userId === "object" && enquiry.userId?.profile) {
    const { firstName, lastName } = enquiry.userId.profile;
    const combined = `${firstName || ""} ${lastName || ""}`.trim();
    if (combined) return combined;
  }
  if (typeof enquiry.userId === "object" && (enquiry.userId as any)?.name) {
    return String((enquiry.userId as any).name).trim();
  }
  if (typeof enquiry.userId === "object" && enquiry.userId?.mobile) {
    return `Resident (${formatPhoneDisplay(enquiry.userId.mobile)})`;
  }
  return "Resident";
};

/**
 * Resolves a human-readable property name without ever exposing a raw MongoDB ObjectId.
 */
export const getEnquiryPropertyName = (
  enquiry: Enquiry,
  propertyNameMap?: Map<string, string>,
): string | null => {
  if (typeof enquiry.propertyId === "object" && enquiry.propertyId?.name) {
    return enquiry.propertyId.name;
  }
  if (typeof enquiry.propertyId === "string" && enquiry.propertyId.trim()) {
    const raw = enquiry.propertyId.trim();
    const mapped = propertyNameMap?.get(raw);
    if (mapped) return mapped;
    // Never leak raw ObjectIds into UI text
    if (OBJECT_ID_REGEX.test(raw)) return null;
    return raw;
  }
  return null;
};

export const getEnquiryLocationInfo = (enquiry: Enquiry): string => {
  const parts: string[] = [];

  if (enquiry.roomNumber) {
    parts.push(`Room ${enquiry.roomNumber}`);
  }

  const anyEnquiry = enquiry as any;
  const building = anyEnquiry.buildingName || anyEnquiry.building?.name || null;
  const floor =
    anyEnquiry.floorName ||
    (anyEnquiry.floorNumber ? `Floor ${anyEnquiry.floorNumber}` : null);

  if (building) {
    parts.push(building);
  } else if (floor) {
    parts.push(floor);
  } else if (enquiry.bedNumber) {
    parts.push(`Bed ${enquiry.bedNumber}`);
  }

  return parts.length > 0 ? parts.join(" · ") : "Common Area";
};

export const getEnquiryAttachmentCount = (enquiry: Enquiry): number => {
  const attachments = enquiry.images || enquiry.photos || enquiry.attachments;
  return Array.isArray(attachments) ? attachments.length : 0;
};

export const getEnquiryResponseCount = (enquiry: Enquiry): number => {
  const responses = enquiry.responseHistory || enquiry.responses;
  return Array.isArray(responses) ? responses.length : 0;
};

export const getEnquiryShortId = (enquiry: Enquiry): string =>
  enquiry._id ? `#${enquiry._id.slice(-6).toUpperCase()}` : "";

export const formatEnquiryDate = (
  dateString?: string,
  includeYear = false,
): string => {
  if (!dateString) return "—";
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "—";
    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      ...(includeYear ? { year: "numeric" } : {}),
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return "—";
  }
};
