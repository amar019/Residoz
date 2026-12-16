export type PGType = "BOYS" | "GIRLS" | "CO_ED";

export type PropertyStatus = "ACTIVE" | "INACTIVE";

export interface PropertyAddress {
  street: string;
  city: string;
  state: string;
  zipCode: string;
}

export interface PropertyContact {
  phone: string;
  email?: string;
}

export interface Property {
  dashboard: any;
  _id: string;
  tenantId?: string;
  code?: string; // Auto-generated property code from backend (e.g. "SUNS4K2")
  propertyCode?: string; // Fallback / defensive alias
  name: string;
  pgType: PGType;
  address: PropertyAddress;
  contact: PropertyContact;
  photos: string[];
  amenities: string[];
  rules: string[];
  status: PropertyStatus;
  createdAt?: string;
  updatedAt?: string;
  totalBuildings?: number;
  totalFloors?: number;
  totalRooms?: number;
  totalBeds?: number;
  occupiedBeds?: number;
  availableBeds?: number;
  buildingsCount?: number;
  floorsCount?: number;
  roomsCount?: number;
  bedsCount?: number;
}

export interface PropertyLookupResult {
  _id: string;
  name: string;
  code?: string;
  propertyCode?: string;
  pgType: PGType;
  address?: PropertyAddress;
  contact?: PropertyContact;
  tenant?: {
    _id?: string;
    name?: string;
    code?: string;
  };
  photos?: string[];
  amenities?: string[];
}

export interface CreatePropertyDTO {
  name: string;
  pgType: PGType;
  address: PropertyAddress;
  contact: PropertyContact;
  photos?: string[];
  amenities: string[];
  rules: string[];
  files?: File[];
}

export interface UpdatePropertyDTO {
  name?: string;
  pgType?: PGType;
  address?: Partial<PropertyAddress>;
  contact?: Partial<PropertyContact>;
  photos?: string[];
  addPhotos?: string[];
  removePhotos?: string[];
  amenities?: string[];
  rules?: string[];
  newFiles?: File[];
}

export interface UpdatePropertyStatusDTO {
  status: PropertyStatus;
}

export interface PropertyQueryParams {
  status?: PropertyStatus | "ALL";
  pgType?: PGType | "ALL";
}

export interface PropertyDashboardStats {
  propertyId: string;
  propertyName?: string;
  totalRooms: number;
  occupiedRooms?: number;
  totalBeds: number;
  occupiedBeds: number;
  availableBeds: number;
  occupancyRate: number;
  totalResidents: number;
  monthlyRevenue?: number;
  collectedRevenue?: number;
  pendingDues?: number;
  openMaintenanceTickets?: number;
  checkInsThisMonth?: number;
  recentActivity?: Array<{
    id: string;
    type: string;
    title: string;
    timestamp: string;
  }>;
}
