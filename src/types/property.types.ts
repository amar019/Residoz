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
  email: string;
}

export interface Property {
  _id: string;
  tenantId?: string;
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
