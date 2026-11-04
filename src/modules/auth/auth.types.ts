export type UserRole =
    | "SUPER_ADMIN"
    | "PG_ADMIN"
    | "PG_USER"
    | "RESIDENT";

export type AccountStatus =
    | "ACTIVE"
    | "DISABLED"
    | "INACTIVE"
    | "SUSPENDED";

export interface AuthUser {
    _id: string;
    mobile: string;
    role: UserRole;
    status: AccountStatus;
    tenantId?: string | null;
    lastLoginAt?: string;
}

export interface UserProfile {
    firstName: string;
    lastName: string;
    gender?: "MALE" | "FEMALE" | "OTHER";
    dateOfBirth?: string;
}

export interface LoginCredentials {
    mobile: string;
    password: string;
}

export interface LoginResponseData {
    user: AuthUser;
    profile: UserProfile;
    accessToken?: string;
    refreshToken?: string;
}

export interface RefreshResponseData {
    accessToken: string;
    refreshToken: string;
}

export interface LogoutPayload {
    refreshToken?: string;
}
