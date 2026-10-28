import type { Gender } from "./management.types";
import type { RentBill, RentBillStatus } from "./rent.types";

/**
 * Resident Registration DTO
 * POST /api/resident/auth/register
 */
export interface ResidentRegisterDTO {
  propertyCode?: string;
  tenantCode?: string;
  mobile: string;
  password: string;
  firstName: string;
  lastName: string;
  joiningDate?: string;
}

export interface ResidentRegisterResponse {
  user: {
    _id: string;
    mobile: string;
    role: "PG_USER";
    tenantId: string;
    status: string;
  };
  profile: {
    firstName: string;
    lastName: string;
    joiningDate?: string;
  };
  property?: {
    propertyId: string;
    code: string;
  } | null;
  tenant?: {
    _id?: string;
    code: string;
    name: string;
  };
  accessToken?: string;
  refreshToken?: string;
  message?: string;
}

/**
 * Active Bed Assignment Details
 * Includes current room, bed, and financial terms configured during bed allocation
 */
export interface ActiveBedAssignment {
  bedId?: string;
  _id?: string;
  bedNumber: string;
  status: string;
  allocatedAt?: string;
  rentAmount?: number;
  depositAmount?: number;
  maintenanceAmount?: number;
  dueDayOfMonth?: number;
  financialTerms?: {
    rentAmount?: number;
    depositAmount?: number;
    maintenanceAmount?: number;
    dueDayOfMonth?: number;
  };
  room?: {
    _id: string;
    roomNumber: string;
    roomType?: string;
    sharingCount?: number;
    amenities?: string[];
  };
  floor?: {
    _id: string;
    name: string;
    floorNumber?: number;
  };
  building?: {
    _id: string;
    name: string;
  };
  property?: {
    _id: string;
    name: string;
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
  };
}

/**
 * Resident Dashboard Response Data
 * GET /api/resident/dashboard
 */
export interface ResidentDashboardData {
  user: {
    _id: string;
    mobile: string;
    role: "PG_USER";
    status: string;
    tenantId?: string;
  };
  profile: {
    firstName: string;
    lastName: string;
    gender?: Gender;
    dateOfBirth?: string;
    email?: string;
  };
  tenant?: {
    _id?: string;
    name: string;
    code: string;
    contactMobile?: string;
  };
  bedAssignment?: ActiveBedAssignment | null;
  activeAllocation?: ActiveBedAssignment | null;
  activeBed?: ActiveBedAssignment | null;
  currentStay?: ActiveBedAssignment | null;
  recentBills?: RentBill[];
  pendingDues?: number;
}

/**
 * Resident Rent Records Query Parameters
 * GET /api/resident/rent-records
 */
export interface ResidentRentRecordsQueryParams {
  status?: RentBillStatus | "ALL";
  monthPeriod?: string;
}
