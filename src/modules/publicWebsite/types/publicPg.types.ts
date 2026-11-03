export type PGType = "BOYS" | "GIRLS" | "CO_LIVING";

export interface PublicPgAddress {
  street?: string;
  city: string;
  state: string;
  zipCode?: string;
  country?: string;
}

export interface PublicPgContact {
  phone?: string;
  email?: string;
}

export interface PublicPgPricing {
  startingRent: number;
  maxRent?: number;
}

export interface PublicPgOccupancy {
  totalBeds: number;
  availableBeds: number;
}

export interface PublicPgTenant {
  _id: string;
  name: string;
  code: string;
  contactMobile?: string;
}

export interface PublicPgRoomOptions {
  roomTypes: string[];
  sharingOptions: number[];
  totalRooms: number;
}

/**
 * Public PG Listing summary for catalog and search results
 */
export interface PublicPgListing {
  _id: string;
  name: string;
  pgType: PGType | string;
  address: PublicPgAddress;
  contact?: PublicPgContact;
  photos: string[];
  description?: string;
  amenities: string[];
  rules: string[];
  checkInTime?: string;
  checkOutTime?: string;
  pricing: PublicPgPricing;
  occupancy: PublicPgOccupancy;
  tenant: PublicPgTenant;
  createdAt: string;
}

/**
 * Public PG Details including complete room sharing options
 */
export interface PublicPgDetail extends PublicPgListing {
  roomOptions?: PublicPgRoomOptions;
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
  sortBy?: "createdAt" | "name" | "price" | "startingRent" | string;
  sortOrder?: "asc" | "desc";
}

export interface PopularLocationItem {
  city: string;
  state: string;
  activePgCount: number;
}

export interface PublicLocationsResponseData {
  cities: string[];
  states: string[];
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

