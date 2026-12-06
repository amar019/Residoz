export type ListingStatus =
  | "PENDING_APPROVAL"
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "CLAIMED";

export type PGType = "BOYS" | "GIRLS" | "CO_ED";

export interface ListingRoomSharingOption {
  sharingType: "SINGLE" | "DOUBLE" | "TRIPLE" | "FOUR" | "OTHER" | string;
  rent: number;
  deposit?: number;
  availableBeds?: number;
  totalBeds?: number;
}

export interface ListingAddress {
  street?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  landmark?: string;
  location?: string;
  fullAddress?: string;
}

export interface ListingContact {
  ownerName?: string;
  name?: string;
  contactMobile?: string;
  mobile?: string;
  phone?: string;
  email?: string;
}

export interface MatchingRegisteredProperty {
  _id?: string;
  name?: string;
  code?: string;
  propertyCode?: string;
  pgType?: PGType | string;
  address?: ListingAddress | string;
  photos?: string[];
  totalRooms?: number;
  totalBeds?: number;
  occupiedBeds?: number;
  availableBeds?: number;
  buildingsCount?: number;
  floorsCount?: number;
  createdAt?: string;
}

export interface MatchingRegisteredAdmin {
  _id?: string;
  userId?: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  mobile?: string;
  phone?: string;
  email?: string;
  role?: string;
  status?: string;
  tenantId?: string;
  tenant?: {
    _id?: string;
    name?: string;
    code?: string;
    status?: string;
    contactMobile?: string;
  };
  property?: MatchingRegisteredProperty;
  properties?: MatchingRegisteredProperty[];
}

export interface Listing {
  _id: string;
  id?: string;
  name?: string;
  pgName?: string;
  ownerName?: string;
  contactMobile?: string;
  mobileNumber?: string;
  mobile?: string;
  phone?: string;
  email?: string;
  contact?: ListingContact;
  city?: string;
  location?: string;
  address?: ListingAddress;
  pgType?: PGType | string;
  startingRent?: number;
  rent?: number;
  minRent?: number;
  maxRent?: number;
  rentRange?: {
    min?: number;
    max?: number;
  };
  roomSharingOptions?: ListingRoomSharingOption[];
  sharingOptions?: ListingRoomSharingOption[];
  amenities?: string[];
  rules?: string[];
  description?: string;
  photos?: string[];
  images?: string[];
  status: ListingStatus | string;
  rejectionReason?: string;
  claimedByTenantId?: string;
  claimedTenant?: {
    _id?: string;
    name?: string;
    code?: string;
  };
  isClaimed?: boolean;
  matchingAdmin?: MatchingRegisteredAdmin;
  matchedAdmin?: MatchingRegisteredAdmin;
  matchingRegisteredAdmin?: MatchingRegisteredAdmin;
  pgAdminMatch?: MatchingRegisteredAdmin;
  hasRegisteredMatch?: boolean;
  createdAt?: string;
  updatedAt?: string;
  submissionDate?: string;
}

export interface ListingQueryParams {
  status?: string;
  search?: string;
  city?: string;
  page?: number;
  limit?: number;
}

export interface ListingPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ListingListResponse {
  listings?: Listing[];
  data?: Listing[];
  pagination?: ListingPagination;
  total?: number;
  page?: number;
  limit?: number;
  totalPages?: number;
}

export interface RejectListingDTO {
  rejectionReason?: string;
}

export interface ClaimListingDTO {
  tenantId: string;
}

export interface UpdateListingDTO {
  name?: string;
  pgName?: string;
  ownerName?: string;
  contactMobile?: string;
  mobile?: string;
  mobileNumber?: string;
  email?: string;
  pgType?: PGType | string;
  address?: ListingAddress;
  city?: string;
  location?: string;
  startingRent?: number;
  minRent?: number;
  maxRent?: number;
  rentRange?: { min?: number; max?: number };
  roomSharingOptions?: ListingRoomSharingOption[];
  amenities?: string[];
  rules?: string[];
  description?: string;
  photos?: string[];
}

export interface ApproveListingResponseData {
  listing: Listing;
  whatsAppShareLink: string;
}

export interface ListingWhatsAppShareResponseData {
  whatsAppShareLink: string;
}

