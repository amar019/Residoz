import type { AuthUser } from "../modules/auth/auth.types";

export type Gender = "MALE" | "FEMALE" | "OTHER";

export type UserStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED" | "PENDING" | "DISABLED";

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
  address?: Address;
  emergencyContact?: EmergencyContact;
  profilePhoto?: string;
}

export interface TenantDetails {
  _id?: string;
  code: string;
  name: string;
  contactMobile?: string;
  status?: "ACTIVE" | "INACTIVE" | "SUSPENDED";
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
}

export interface PgResidentUser {
  _id: string;
  mobile: string;
  role: string;
  status: UserStatus;
  tenantId: string;
  profile?: UserProfileDetails;
  createdAt?: string;
  updatedAt?: string;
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
