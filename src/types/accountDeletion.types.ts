export type DeletionRequestRole = "PG_USER" | "PG_ADMIN";

export type DeletionScope = "ACCOUNT_ONLY" | "ENTIRE_ORGANIZATION";

export type AccountDeletionStatus =
  | "PENDING"
  | "VERIFIED"
  | "COMPLETED"
  | "REJECTED";

export interface CreateAccountDeletionRequestDTO {
  mobile: string;
  fullName: string;
  role: DeletionRequestRole;
  propertyOrTenantCode: string;
  deletionScope?: DeletionScope;
  contactEmail?: string;
  reason?: string;
  confirmed: boolean;
  honeypot?: string;
}

export interface CreateAccountDeletionRequestResponseData {
  referenceId: string;
  status: AccountDeletionStatus;
  submittedAt: string;
}

export interface PopulatedDeletionUser {
  _id: string;
  mobile?: string;
  role?: string;
  status?: string;
  email?: string;
  fullName?: string;
  firstName?: string;
  lastName?: string;
  profile?: {
    firstName?: string;
    lastName?: string;
    email?: string;
    gender?: string;
  };
}

export interface PopulatedDeletionTenant {
  _id: string;
  name?: string;
  code?: string;
  status?: string;
  contactMobile?: string;
}

export interface AccountDeletionRequest {
  _id: string;
  mobile: string;
  fullName: string;
  role: DeletionRequestRole;
  propertyOrTenantCode: string;
  deletionScope: DeletionScope;
  contactEmail?: string;
  reason?: string;
  confirmed: boolean;
  status: AccountDeletionStatus;
  matchedUserId: PopulatedDeletionUser | string | null;
  matchedTenantId: PopulatedDeletionTenant | string | null;
  hasActiveBed: boolean;
  adminNotes?: string;
  processedBy: PopulatedDeletionUser | string | null;
  processedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AccountDeletionSummary {
  total: number;
  pending: number;
  verified: number;
  completed: number;
  rejected: number;
}

export interface AccountDeletionPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AccountDeletionListResponse {
  requests: AccountDeletionRequest[];
  summary: AccountDeletionSummary;
  pagination: AccountDeletionPagination;
}

export interface AccountDeletionQueryParams {
  status?: AccountDeletionStatus | "ALL" | "";
  role?: DeletionRequestRole | "ALL" | "";
  search?: string;
  page?: number;
  limit?: number;
}

export interface UpdateAccountDeletionStatusDTO {
  status: AccountDeletionStatus;
  adminNotes?: string;
}
