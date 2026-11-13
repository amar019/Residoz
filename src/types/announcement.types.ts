export type AnnouncementCategory =
  | "GENERAL"
  | "MAINTENANCE"
  | "FOOD"
  | "RULE_UPDATE"
  | "EVENT"
  | "URGENT";

export interface AnnouncementPropertyRef {
  _id: string;
  name: string;
  code?: string;
}

export interface AnnouncementAuthorRef {
  _id?: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  mobile?: string;
}

export interface Announcement {
  _id: string;
  tenantId?: string;
  title: string;
  message: string;
  category: AnnouncementCategory;
  isPinned: boolean;
  isActive: boolean;
  propertyId?: AnnouncementPropertyRef | null;
  createdBy?: AnnouncementAuthorRef;
  expiresAt?: string | null;
  sendPush?: boolean;
  notifiedResidents?: number;
  notifiedCount?: number;
  hasRead?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateAnnouncementDTO {
  title: string;
  message: string;
  propertyId?: string | null;
  category?: AnnouncementCategory;
  isPinned?: boolean;
  expiresAt?: string | null;
  sendPush?: boolean;
}

export interface UpdateAnnouncementDTO {
  title?: string;
  message?: string;
  propertyId?: string | null;
  category?: AnnouncementCategory;
  isPinned?: boolean;
  isActive?: boolean;
  expiresAt?: string | null;
}

export interface AnnouncementQueryParams {
  page?: number;
  limit?: number;
  propertyId?: string;
  category?: AnnouncementCategory | "ALL";
  isActive?: boolean | "ALL";
  isPinned?: boolean | "ALL";
  search?: string;
}

export interface AnnouncementPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AnnouncementListResponseData {
  announcements: Announcement[];
  pagination: AnnouncementPagination;
}

export interface CreateAnnouncementResponseData {
  announcement: Announcement;
  notifiedResidents?: number;
}

