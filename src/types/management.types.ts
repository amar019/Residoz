import type { AuthUser } from "../modules/auth/auth.types";

export type Gender = "MALE" | "FEMALE" | "OTHER";

export type UserStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED" | "PENDING" | "DISABLED";

export type IdProofStatus = "NOT_UPLOADED" | "PENDING" | "VERIFIED" | "REJECTED";

export type IdDocumentType =
  | "AADHAAR"
  | "PAN"
  | "PASSPORT"
  | "VOTER_ID"
  | "DRIVING_LICENSE"
  | "OTHER";

export interface ResidentIdProof {
  documentType?: IdDocumentType | string;
  documentNumber?: string;
  documentUrl?: string;
  documentBackUrl?: string;
  status: IdProofStatus;
  uploadedAt?: string;
  verifiedAt?: string;
  verifiedBy?: string;
  rejectionReason?: string | null;
}

export interface VerifyResidentIdProofDTO {
  status: "VERIFIED" | "REJECTED";
  rejectionReason?: string;
}

export interface Address {
  street?: string;
  city?: string;
  state?: string;
  zipCode?: string;
}

export interface EmergencyContact {
  name?: string;
  phone?: string;
  relationship?: string;
}

export interface UserProfileDetails {
  firstName: string;
  lastName: string;
  gender?: Gender;
  dateOfBirth?: string;
  joiningDate?: string;
  address?: Address;
  emergencyContact?: EmergencyContact;
  profilePhoto?: string;
  propertyCode?: string;
  propertyId?: string;
  idProof?: ResidentIdProof;
}

export interface TenantSubscriptionInfo {
  status?: "TRIAL" | "ACTIVE" | "PENDING_VERIFICATION" | "GRACE_PERIOD" | "EXPIRED";
  daysRemaining?: number;
  trialStartDate?: string;
  trialEndDate?: string;
  currentPeriodStart?: string | null;
  currentPeriodEnd?: string | null;
  planId?: any;
}

export interface TenantDetails {
  _id?: string;
  code: string;
  name: string;
  contactMobile?: string;
  status?: "ACTIVE" | "INACTIVE" | "SUSPENDED";
  subscription?: TenantSubscriptionInfo;
  daysRemaining?: number;
  trialStartDate?: string;
  trialEndDate?: string;
  createdAt?: string;
  updatedAt?: string;
}

// 3. Current User & Profile Responses & DTOs
export interface CurrentUserResponseData {
  user: AuthUser;
  profile: UserProfileDetails;
  tenant?: TenantDetails | null;
}

export interface UpdateProfileDTO {
  firstName?: string;
  lastName?: string;
  gender?: Gender;
  dateOfBirth?: string;
  joiningDate?: string;
  address?: Address;
  emergencyContact?: EmergencyContact;
  profilePhoto?: string;
}

// 4. PG Admin Management DTOs
export interface UpdatePgTenantDTO {
  name?: string;
  contactMobile?: string;
}

export interface CreatePgUserDTO {
  mobile: string;
  password?: string;
  firstName: string;
  lastName: string;
  gender?: Gender;
  dateOfBirth?: string;
  joiningDate?: string;
  propertyCode?: string;
  propertyId?: string;
}

export interface OnboardPgUserResponseData {
  user: PgResidentUser;
  profile: UserProfileDetails & {
    userId: string;
    tenantId: string;
    propertyId?: string | null;
    joiningDate?: string;
    _id?: string;
    createdAt?: string;
    updatedAt?: string;
  };
  credentials?: {
    plainPassword: string;
    whatsAppShareLink?: string;
  };
}

export interface ResidentBedAllocation {
  _id: string;
  bedNumber: string;
  rentAmount: number;
  depositAmount: number;
  maintenanceAmount?: number;
  dueDayOfMonth: number;
  allocatedAt: string;
}

export interface ResidentRoomAllocation {
  _id: string;
  roomNumber: string;
  roomType?: string;
  sharingCount?: number;
}

export interface ResidentCurrentAllocation {
  bed: ResidentBedAllocation;
  room: ResidentRoomAllocation;
}

export interface ResidentCurrentProperty {
  _id: string;
  name: string;
  pgType?: string;
}

export interface ResidentCurrentPg {
  _id: string;
  name: string;
}

export interface PgResidentUser {
  _id: string;
  mobile: string;
  role: string;
  status: UserStatus;
  tenantId: string;
  joiningDate?: string;
  propertyCode?: string;
  propertyId?: string;
  profile?: UserProfileDetails;
  currentProperty?: ResidentCurrentProperty;
  currentPg?: ResidentCurrentPg;
  currentBuilding?: {
    _id: string;
    name: string;
  };
  building?: {
    _id: string;
    name: string;
  };
  currentAllocation?: ResidentCurrentAllocation | null;
  bedAllocation?: ResidentCurrentAllocation | null;
  depositRecord?: any;
  deposit?: {
    _id?: string;
    depositAmount?: number;
    amount?: number;
    status?: string;
    paidAt?: string;
  };
  lastLoginAt?: string | null;
  idProof?: ResidentIdProof;
  createdAt?: string;
  updatedAt?: string;
}

export interface GetPgUsersQueryParams {
  status?: UserStatus | "ALL" | string;
  unallocated?: boolean;
}

export interface UpdateUserStatusDTO {
  status: UserStatus;
}

// 5. Super Admin Platform DTOs
export interface CreateTenantDTO {
  code: string;
  name: string;
  contactMobile: string;
}

export interface UpdateAdminTenantDTO {
  name?: string;
  contactMobile?: string;
  status?: "ACTIVE" | "INACTIVE" | "SUSPENDED";
}

export interface CreateTenantAdminDTO {
  mobile: string;
  password?: string;
  firstName: string;
  lastName: string;
}

export interface TenantAdminUser {
  _id: string;
  mobile: string;
  role: "PG_ADMIN" | string;
  status: UserStatus;
  tenantId: string;
  profile?: {
    firstName: string;
    lastName: string;
  };
  createdAt?: string;
}

export interface CreateTenantAdminResponse {
  user?: TenantAdminUser;
  profile?: {
    userId?: string;
    tenantId?: string;
    propertyId?: string | null;
    firstName: string;
    lastName: string;
    profilePhoto?: string;
    _id?: string;
    createdAt?: string;
    updatedAt?: string;
  };
  credentials?: {
    plainPassword: string;
    whatsAppShareLink?: string;
  };
}

