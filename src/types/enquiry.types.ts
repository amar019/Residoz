import type { ApiResponse } from "./api.types";

export type EnquiryStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";

export type EnquiryPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export type EnquiryCategory =
  | "COMPLAINT"
  | "MAINTENANCE"
  | "BILLING"
  | "FOOD"
  | "INTERNET"
  | "CLEANING"
  | "SECURITY"
  | "OTHER"
  | string;

export interface EnquiryProperty {
  _id: string;
  name: string;
  code?: string;
  pgType?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    zipCode?: string;
  };
  contact?: {
    phone?: string;
    email?: string;
  };
}

export interface EnquiryResidentProfile {
  firstName?: string;
  lastName?: string;
  profilePhoto?: string;
  email?: string;
  gender?: string;
  dateOfBirth?: string;
}

export interface EnquiryResident {
  _id: string;
  mobile?: string;
  role?: string;
  status?: string;
  tenantId?: string;
  profile?: EnquiryResidentProfile;
}

export interface EnquiryAdminUser {
  _id: string;
  mobile?: string;
  role?: string;
  name?: string;
  email?: string;
  profile?: {
    firstName?: string;
    lastName?: string;
    profilePhoto?: string;
  };
}

export interface EnquiryResponseItem {
  _id?: string;
  message: string;
  status?: EnquiryStatus;
  createdAt: string;
  adminId?: EnquiryAdminUser | string;
  adminName?: string;
  responderName?: string;
  adminRole?: string;
}

export interface Enquiry {
  _id: string;
  tenantId?: string;
  propertyId?: EnquiryProperty | string;
  userId?: EnquiryResident | string;
  residentName?: string;
  mobileNumber?: string;
  roomNumber?: string;
  bedNumber?: string;
  title: string;
  message: string;
  category: EnquiryCategory;
  priority: EnquiryPriority;
  status: EnquiryStatus;
  images?: string[];
  photos?: string[];
  attachments?: string[];
  responseHistory?: EnquiryResponseItem[];
  responses?: EnquiryResponseItem[];
  resolvedAt?: string | null;
  closedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface EnquirySummary {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  closed: number;
}

export interface EnquiryPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface EnquiryQueryParams {
  propertyId?: string;
  status?: EnquiryStatus | "ALL";
  category?: string | "ALL";
  priority?: EnquiryPriority | "ALL";
  search?: string;
  page?: number;
  limit?: number;
}

export interface EnquiryListResponseData {
  enquiries: Enquiry[];
  summary: EnquirySummary;
  pagination: EnquiryPagination;
}

export type EnquiryListResponse = ApiResponse<EnquiryListResponseData>;

export type EnquiryDetailResponse = ApiResponse<Enquiry>;

export interface EnquiryResponsePayload {
  message: string;
  status?: EnquiryStatus;
}

export interface EnquiryStatusUpdatePayload {
  status: EnquiryStatus;
  message?: string;
}
