/**
 * TypeScript interfaces and DTOs for Residoz Security Deposit Management
 *
 * Endpoint Base: /api/pg/deposits
 * Required Role: PG_ADMIN
 * Tenant Isolation: Strictly isolated to caller's tenant (req.user.tenantId)
 */

export type DepositStatus =
  | "PENDING"
  | "PARTIALLY_PAID"
  | "PAID"
  | "REFUNDED"
  | "DEDUCTED"
  | "CANCELLED";

export type DepositPaymentMethod =
  | "UPI"
  | "CASH"
  | "BANK_TRANSFER"
  | "CARD"
  | "CHEQUE"
  | "NET_BANKING"
  | string;

export interface DepositPropertyRef {
  _id: string;
  name: string;
  code?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    zipCode?: string;
  };
}

export interface DepositBuildingRef {
  _id: string;
  name: string;
}

export interface DepositRoomRef {
  _id: string;
  roomNumber: string;
  roomType?: string;
  sharingCount?: number;
}

export interface DepositBedRef {
  _id: string;
  bedNumber: string;
}

export interface DepositResidentProfile {
  firstName?: string;
  lastName?: string;
  gender?: string;
  email?: string;
  profilePhoto?: string;
}

export interface DepositResidentRef {
  _id: string;
  mobile: string;
  fullName?: string;
  email?: string;
  profile?: DepositResidentProfile;
}

export interface DepositRecord {
  _id: string;
  tenantId?: string;
  property?: DepositPropertyRef | string;
  building?: DepositBuildingRef | string;
  room?: DepositRoomRef | string;
  bed?: DepositBedRef | string;
  resident?: DepositResidentRef;
  residentName?: string;
  residentFullName?: string;
  userId?: DepositResidentRef | string;
  
  depositAmount: number;
  paidAmount: number;
  pendingAmount: number;
  refundAmount?: number;
  deductionAmount?: number;
  
  status: DepositStatus;
  
  paymentMethod?: DepositPaymentMethod;
  paymentDate?: string;
  receiptNumber?: string;
  referenceNumber?: string;
  notes?: string;
  
  refundPaymentMethod?: DepositPaymentMethod;
  refundReferenceNumber?: string;
  refundReason?: string;
  deductionReason?: string;
  refundDate?: string;
  refundProcessedBy?: string | {
    _id: string;
    mobile?: string;
    role?: string;
    fullName?: string;
    profile?: { firstName?: string; lastName?: string };
  };
  recordedBy?: string | {
    _id: string;
    mobile?: string;
    role?: string;
    fullName?: string;
    profile?: { firstName?: string; lastName?: string };
  };

  createdAt: string;
  updatedAt?: string;
}

export interface DepositSummary {
  totalCount: number;
  totalDepositAmount: number;
  totalPaidAmount: number;
  totalPendingAmount: number;
  totalRefundedAmount: number;
  pendingCount: number;
  paidCount: number;
  refundedCount: number;
  partiallyPaidCount?: number;
  deductedCount?: number;
}

export interface DepositPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface DepositListResponse {
  deposits: DepositRecord[];
  summary?: DepositSummary;
  pagination?: DepositPagination;
}

export interface DepositQueryParams {
  propertyId?: string;
  userId?: string;
  status?: DepositStatus | "ALL";
  search?: string;
  page?: number;
  limit?: number;
}

export interface RecordDepositPaymentDTO {
  amount: number;
  paymentMethod: DepositPaymentMethod;
  referenceNumber?: string;
  paymentDate: string;
  notes?: string;
}

export interface ProcessDepositRefundDTO {
  refundAmount: number;
  deductionAmount: number;
  refundReason?: string;
  deductionReason?: string;
  paymentMethod?: DepositPaymentMethod;
  referenceNumber?: string;
  notes?: string;
}

