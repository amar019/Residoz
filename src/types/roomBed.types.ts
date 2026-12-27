/**
 * TypeScript interfaces and DTOs for Residoz Room & Bed Management
 * (Buildings, Floors, Rooms, Beds, Allocation, Release, and History)
 */

export type EntityStatus = "ACTIVE" | "INACTIVE";

export type RoomStatus = "ACTIVE" | "INACTIVE" | "MAINTENANCE";

export type BedStatus = "AVAILABLE" | "OCCUPIED" | "RESERVED" | "MAINTENANCE";

// Standard room types supported by PG platforms
export type RoomType =
  | "SINGLE"
  | "DOUBLE"
  | "TRIPLE"
  | "FOUR_SHARING"
  | "FIVE_SHARING"
  | "DORMITORY"
  | "MIXED_SHARING"
  | string;

// Common Room Type Options for Selectors
export const COMMON_ROOM_TYPES = [
  { value: "SINGLE", label: "Single Sharing (1 Bed)", defaultCount: 1 },
  { value: "DOUBLE", label: "Double Sharing (2 Beds)", defaultCount: 2 },
  { value: "TRIPLE", label: "Triple Sharing (3 Beds)", defaultCount: 3 },
  { value: "FOUR_SHARING", label: "Four Sharing (4 Beds)", defaultCount: 4 },
  { value: "FIVE_SHARING", label: "Five Sharing (5 Beds)", defaultCount: 5 },
  { value: "DORMITORY", label: "Dormitory", defaultCount: 6 },
  { value: "MIXED_SHARING", label: "Mixed Sharing (Sections)", defaultCount: 6 },
] as const;

export const formatRoomTypeLabel = (type?: string, sharingCount?: number): string => {
  if (!type && !sharingCount) return "Standard Room";
  if (type) {
    const normalized = type.toUpperCase().replace(/\s+/g, "_");
    switch (normalized) {
      case "SINGLE":
        return "Single Sharing";
      case "DOUBLE":
        return "Double Sharing";
      case "TRIPLE":
        return "Triple Sharing";
      case "FOUR_SHARING":
        return "Four Sharing";
      case "FIVE_SHARING":
        return "Five Sharing";
      case "DORMITORY":
        return "Dormitory";
      case "MIXED_SHARING":
        return "Mixed Sharing";
      default:
        return type.replace(/_/g, " ");
    }
  }
  if (sharingCount === 1) return "Single Sharing";
  if (sharingCount === 2) return "Double Sharing";
  if (sharingCount === 3) return "Triple Sharing";
  if (sharingCount && sharingCount > 3) return `${sharingCount} Sharing`;
  return "Standard Room";
};

/**
 * Formats a bed identifier without double-prefixing "Bed Bed 5".
 */
export const formatBedLabel = (bedNumber?: string | null): string => {
  const raw = (bedNumber || "").trim();
  if (!raw) return "Bed";
  return /^bed\b/i.test(raw) ? raw : `Bed ${raw}`;
};

/**
 * Resolves the display label for a room, prioritizing nested sections when present
 * so a room with compartments never shows a misleading single sharing type (e.g. "Double Sharing").
 */
export const getEffectiveRoomSharingLabel = (
  room?: { roomType?: string; sharingCount?: number; sections?: RoomSection[] } | null,
  beds?: Bed[],
): string => {
  if (!room) return "Standard Room";
  const hasExplicitSections = Array.isArray(room.sections) && room.sections.length > 0;
  const uniqueBedSections = new Set(
    (beds || []).map((b) => b.sectionId || b.sectionName).filter(Boolean),
  );
  if (hasExplicitSections || uniqueBedSections.size > 1) {
    return "Mixed Sharing";
  }
  return formatRoomTypeLabel(room.roomType, room.sharingCount);
};

// Common Amenities Options
export const COMMON_AMENITIES = [
  "Air Conditioner (AC)",
  "Attached Bathroom",
  "High-Speed Wi-Fi",
  "Study Desk & Chair",
  "Wardrobe / Cupboard",
  "Geyser / Hot Water",
  "Balcony",
  "Television (TV)",
  "Mini Refrigerator",
  "Daily Housekeeping",
] as const;

// ==========================================
// 1. BUILDINGS
// ==========================================

export interface Building {
  _id: string;
  tenantId?: string;
  propertyId: string | { _id: string; name: string };
  name: string;
  description?: string;
  status: EntityStatus;
  createdAt?: string;
  updatedAt?: string;
  floorsCount?: number;
  roomsCount?: number;
  totalFloors?: number;
  totalRooms?: number;
}

export interface CreateBuildingDTO {
  propertyId: string;
  name: string;
  description?: string;
}

export interface UpdateBuildingDTO {
  name?: string;
  description?: string;
  propertyId?: string;
  status?: EntityStatus;
}

export interface BuildingQueryParams {
  propertyId?: string;
  status?: EntityStatus | "ALL";
}

// ==========================================
// 2. FLOORS
// ==========================================

export interface Floor {
  _id: string;
  tenantId?: string;
  propertyId: string | { _id: string; name: string };
  buildingId: string | { _id: string; name: string };
  floorNumber: number;
  name: string;
  status: EntityStatus;
  createdAt?: string;
  updatedAt?: string;
  roomsCount?: number;
  totalRooms?: number;
}

export interface CreateFloorDTO {
  propertyId: string;
  buildingId: string;
  floorNumber: number;
  name: string;
}

export interface UpdateFloorDTO {
  propertyId?: string;
  buildingId?: string;
  floorNumber?: number;
  name?: string;
  status?: EntityStatus;
}

export interface FloorQueryParams {
  propertyId?: string;
  buildingId?: string;
  status?: EntityStatus | "ALL";
}

// ==========================================
// 3. ROOMS
// ==========================================

export interface RoomSectionInput {
  _id?: string;
  name: string;
  sharingCount: number;
}

export interface RoomSection {
  _id: string;
  name: string;
  sharingCount: number;
  totalBeds?: number;
  createdBeds?: number;
  occupancyCount?: number;
  beds?: Bed[];
}

export interface Room {
  _id: string;
  tenantId?: string;
  propertyId: string | { _id: string; name: string };
  buildingId: string | { _id: string; name: string };
  floorId: string | { _id: string; name: string; floorNumber?: number };
  roomNumber: string;
  roomType: RoomType;
  sharingCount: number;
  amenities: string[];
  status: RoomStatus;
  remarks?: string;
  totalBeds?: number;
  createdBeds?: number;
  occupiedBeds?: number;
  availableBeds?: number;
  reservedBeds?: number;
  sections?: RoomSection[];
  beds?: Bed[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateRoomDTO {
  propertyId: string;
  buildingId: string;
  floorId: string;
  roomNumber: string;
  roomType: string;
  sharingCount?: number;
  totalBeds?: number;
  sections?: RoomSectionInput[];
  amenities: string[];
}

export interface UpdateRoomDTO {
  propertyId?: string;
  buildingId?: string;
  floorId?: string;
  roomNumber?: string;
  roomType?: string;
  sharingCount?: number;
  totalBeds?: number;
  sections?: RoomSectionInput[];
  amenities?: string[];
}

export interface UpdateRoomStatusDTO {
  status: RoomStatus;
  remarks?: string;
}

export interface RoomQueryParams {
  propertyId?: string;
  buildingId?: string;
  floorId?: string;
  status?: RoomStatus | "ALL";
  roomType?: string;
}

// Floor-wise grouped structure
export interface FloorWiseData {
  _id?: string;
  floorId?: string;
  floorNumber?: number;
  floorName?: string;
  buildingId?: string;
  buildingName?: string;
  floor?: Floor;
  rooms: Room[];
}

// ==========================================
// 4. BEDS
// ==========================================

export interface BedAllocationDetails {
  userId?: string | {
    _id: string;
    mobile?: string;
    role?: string;
    profile?: {
      firstName?: string;
      lastName?: string;
      gender?: string;
    };
  };
  allocatedAt?: string;
  rentAmount?: number;
  depositAmount?: number;
  maintenanceAmount?: number;
  dueDayOfMonth?: number;
  remarks?: string;
}

export interface Bed {
  _id: string;
  tenantId?: string;
  propertyId?: string | { _id: string; name: string };
  buildingId?: string | { _id: string; name: string };
  floorId?: string | { _id: string; name: string; floorNumber?: number };
  roomId: string | {
    _id: string;
    roomNumber: string;
    roomType?: string;
    sharingCount?: number;
    propertyId?: string;
    buildingId?: string;
    floorId?: string;
  };
  bedNumber: string;
  sectionId?: string | null;
  sectionName?: string | null;
  sectionSharingCount?: number | null;
  status: BedStatus;
  userId?: string | {
    _id: string;
    mobile?: string;
    role?: string;
    profile?: {
      firstName?: string;
      lastName?: string;
    };
  };
  allocatedTo?: string | {
    _id: string;
    mobile?: string;
    role?: string;
    fullName?: string;
    profile?: {
      firstName?: string;
      lastName?: string;
    };
  };
  rentAmount?: number;
  depositAmount?: number;
  maintenanceAmount?: number;
  dueDayOfMonth?: number;
  allocation?: BedAllocationDetails;
  remarks?: string;
  residentName?: string;
  residentFullName?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateBedDTO {
  roomId: string;
  bedNumber: string;
  sectionId?: string;
}

export interface UpdateBedDTO {
  bedNumber?: string;
  sectionId?: string;
}

export interface UpdateBedStatusDTO {
  status: BedStatus;
  remarks?: string;
}

export interface BedQueryParams {
  propertyId?: string;
  buildingId?: string;
  floorId?: string;
  roomId?: string;
  sectionId?: string;
  status?: BedStatus | "ALL";
}

export interface AvailableBedsQueryParams {
  propertyId?: string;
  buildingId?: string;
  floorId?: string;
  roomId?: string;
  roomType?: string;
}

// ==========================================
// 5. BED ALLOCATION AND RELEASE
// ==========================================

export interface AllocateBedDTO {
  userId: string;
  rentAmount: number;
  depositAmount: number;
  maintenanceAmount: number;
  dueDayOfMonth: number;
  remarks?: string;
  depositStatus?: "PENDING" | "PAID" | "PARTIALLY_PAID";
  depositPaidAmount?: number;
  depositPaymentMethod?: string;
  depositReferenceNumber?: string;
  depositNotes?: string;
}

import type {
  DepositRecord,
  DepositResidentRef,
  DepositRoomRef,
  DepositPropertyRef,
  DepositResidentProfile,
} from "./deposit.types";

export interface ReleaseBedDTO {
  remarks?: string;
  settleDeposit?: boolean;
  refundAmount?: number;
  deductionAmount?: number;
  paymentMethod?: string;
  referenceNumber?: string;
  refundReason?: string;
  deductionReason?: string;
  notes?: string;
}

export interface ReleaseBedResponseData {
  bed?: Bed;
  requiresDepositSettlement?: boolean;
  depositSettlementRedirectUrl?: string;
  deposit?: DepositRecord;
  message?: string;
  settled?: boolean;
  [key: string]: unknown;
}

export interface BedCheckoutSummary {
  hasActiveDeposit: boolean;
  deposit?: DepositRecord | null;
  depositId?: string;
  depositAmount?: number;
  paidAmount?: number;
  pendingAmount?: number;
  refundAmount?: number;
  deductionAmount?: number;
  resident?: DepositResidentRef | {
    _id: string;
    fullName?: string;
    name?: string;
    mobile?: string;
    email?: string;
    profile?: DepositResidentProfile;
  };
  bed?: Bed | {
    _id: string;
    bedNumber: string;
    room?: DepositRoomRef | string;
    roomId?: string;
    roomNumber?: string;
  };
  room?: DepositRoomRef | {
    _id: string;
    roomNumber: string;
  };
  property?: DepositPropertyRef | {
    _id: string;
    name: string;
  };
  requiresDepositSettlement?: boolean;
  depositSettlementRedirectUrl?: string;
  message?: string;
}

export interface BedAllocationResponse {
  bed: Bed;
  message?: string;
  financialSetupCreated?: boolean;
  initialBillGenerated?: boolean;
}

export type BedTransferType = "SAME_PROPERTY" | "CROSS_PG" | string;

export interface TransferBedDTO {
  targetBedId: string;
  userId?: string;
  rentAmount?: number;
  maintenanceAmount?: number;
  depositAmount?: number;
  dueDayOfMonth?: number;
  updateCurrentMonthRent?: boolean;
  remarks?: string;
}

export interface TransferBedResponseData {
  transferType?: BedTransferType;
  sourceBed?: Bed;
  targetBed?: Bed;
  depositCarriedForward?: boolean;
  rentBillRelinked?: boolean;
  rentBillUpdated?: boolean;
  message?: string;
  [key: string]: unknown;
}

// ==========================================
// 6. ROOM & BED HISTORY
// ==========================================

export interface RoomBedHistoryItem {
  _id: string;
  tenantId?: string;
  propertyId?: string | { _id: string; name: string };
  buildingId?: string | { _id: string; name: string };
  floorId?: string | { _id: string; name: string; floorNumber?: number };
  roomId?: string | { _id: string; roomNumber: string };
  bedId?: string | { _id: string; bedNumber: string };
  userId?: string | {
    _id: string;
    mobile?: string;
    role?: string;
    status?: string;
    fullName?: string;
    name?: string;
    profile?: {
      firstName?: string;
      lastName?: string;
      gender?: string;
      profilePhoto?: string;
    };
  };
  residentName?: string;
  residentFullName?: string;
  action: string;
  previousStatus?: string;
  newStatus?: string;
  remarks?: string;
  details?: Record<string, unknown>;
  performedBy?: string | {
    _id: string;
    mobile?: string;
    role?: string;
    profile?: {
      firstName?: string;
      lastName?: string;
    };
  };
  createdAt: string;
  updatedAt?: string;
}

export interface HistoryQueryParams {
  propertyId?: string;
  roomId?: string;
  bedId?: string;
  userId?: string;
  action?: string;
}
