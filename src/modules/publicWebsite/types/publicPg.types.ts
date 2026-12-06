export type PGType = "BOYS" | "GIRLS" | "CO_LIVING";

export type ListingSource = "VERIFIED_PARTNER" | "FREE_LISTING" | string;

export interface PublicPgAddress {
  street?: string;
  city: string;
  state: string;
  zipCode?: string;
  country?: string;
  landmark?: string;
  location?: string;
  fullAddress?: string;
}

export interface PublicPgContact {
  phone?: string;
  email?: string;
  ownerName?: string;
  contactMobile?: string;
  mobile?: string;
  alternateMobile?: string;
}

export interface PublicPgPricing {
  startingRent: number;
  maxRent?: number;
  deposit?: number;
  securityDeposit?: number;
  rent?: number;
}

export interface PublicPgOccupancy {
  totalBeds?: number;
  availableBeds?: number;
}

export interface PublicPgTenant {
  _id: string;
  name: string;
  code: string;
  contactMobile?: string;
}

export interface PublicPgRoomSharingOption {
  sharingType: "SINGLE" | "DOUBLE" | "TRIPLE" | "FOUR" | "OTHER" | string;
  rent?: number;
  deposit?: number;
  availableBeds?: number;
  totalBeds?: number;
}

export interface PublicPgRoomOptions {
  roomTypes: string[];
  sharingOptions: number[];
  totalRooms?: number;
}

/**
 * Public PG Listing summary for unified catalog and search results
 * Merges both VERIFIED_PARTNER and FREE_LISTING sources.
 */
export interface PublicPgListing {
  _id: string;
  id?: string;
  name: string;
  pgName?: string;
  pgType: PGType | string;
  address: PublicPgAddress;
  contact?: PublicPgContact;
  photos: string[];
  images?: string[];
  description?: string;
  amenities: string[];
  rules?: string[];
  checkInTime?: string;
  checkOutTime?: string;
  pricing: PublicPgPricing;
  occupancy?: PublicPgOccupancy;
  tenant?: PublicPgTenant;
  source?: ListingSource;
  isVerified?: boolean;
  verified?: boolean;
  ownerName?: string;
  contactMobile?: string;
  mobile?: string;
  mobileNumber?: string;
  alternateMobile?: string;
  roomSharingOptions?: PublicPgRoomSharingOption[];
  createdAt: string;
}

/**
 * Public PG Details including complete room sharing options
 */
export interface PublicPgDetail extends PublicPgListing {
  roomOptions?: PublicPgRoomOptions;
  roomSharingOptions?: PublicPgRoomSharingOption[];
  deposit?: number;
  securityDeposit?: number;
}

export interface PublicPgPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PublicPgListingsResponseData {
  pgs: PublicPgListing[];
  pagination: PublicPgPagination;
  filtersApplied?: Record<string, any>;
}

export interface PublicPgQueryParams {
  location?: string;
  city?: string;
  state?: string;
  pgType?: "BOYS" | "GIRLS" | "CO_LIVING" | string;
  search?: string;
  minRent?: number;
  maxRent?: number;
  amenities?: string;
  page?: number;
  limit?: number;
  sortBy?: "createdAt" | "name" | "startingRent" | string;
  sortOrder?: "asc" | "desc";
}

export interface PopularLocationItem {
  city: string;
  state: string;
  activePgCount?: number;
  count?: number;
}

export interface PublicLocationsResponseData {
  cities: string[];
  states?: string[];
  popularLocations: PopularLocationItem[];
}

export interface PropertyLookupResult {
  propertyId: string;
  code: string;
  name: string;
  pgType: PGType | string;
  address: {
    city: string;
    state: string;
  };
  tenant: {
    _id: string;
    name: string;
    code: string;
  };
}

/**
 * DTO for submitting a free PG listing
 */
export interface FreeListingSubmitDTO {
  name: string;
  pgType: "BOYS" | "GIRLS" | "CO_LIVING";
  startingRent: number;
  maxRent?: number;
  description?: string;
  rules?: string[];
  ownerName: string;
  mobile: string;
  contactMobile?: string;
  mobileNumber?: string;
  phone?: string;
  alternateMobile?: string;
  street: string;
  city: string;
  state: string;
  zipCode: string;
  landmark?: string;
  roomTypes: string[];
  sharingOptions: number[];
  amenities: string[];
  photos?: File[];
}

/**
 * State passed to /listing-submitted upon successful submission
 */
export interface SubmissionLocationState {
  pgName?: string;
  city?: string;
  state?: string;
  ownerName?: string;
  mobile?: string;
  contactMobile?: string;
  listingId?: string;
  startingRent?: number | string;
  maxRent?: number | string;
  description?: string;
  rules?: string[];
}

/**
 * Response for submitting a free PG listing
 */
export interface FreeListingSubmitResponse {
  success?: boolean;
  message?: string;
  isExistingOwner?: boolean;
  listingId?: string;
  data?: {
    _id?: string;
    name?: string;
    pgName?: string;
    status?: string;
    isExistingOwner?: boolean;
    [key: string]: any;
  };
}
