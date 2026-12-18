/**
 * TypeScript interfaces and DTOs for Residoz Rent & Payment Management
 *
 * Endpoint Base: /api/pg/rents
 * Required Role: PG_ADMIN
 * Tenant Isolation: Strictly isolated to caller's tenant (req.user.tenantId)
 */

export type RentBillStatus =
  | "PENDING"
  | "PAID"
  | "PARTIAL"
  | "PARTIALLY_PAID"
  | "OVERDUE"
  | "CANCELLED";

export type PaymentMethod =
  | "CASH"
  | "UPI"
  | "CARD"
  | "BANK_TRANSFER"
  | "CHEQUE"
  | "NET_BANKING"
  | string;

export type PaymentTransactionStatus =
  | "COMPLETED"
  | "REVERSED"
  | "FAILED"
  | "PENDING";

export interface PaymentTransaction {
  _id: string;
  billId?: string | RentBill;
  tenantId?: string;
  propertyId?: string | { _id: string; name: string };
  userId?:
    | string
    | {
        _id: string;
        mobile?: string;
        email?: string;
        fullName?: string;
        profile?: { firstName?: string; lastName?: string };
      };
  amount: number;
  paymentMethod: PaymentMethod;
  referenceNumber?: string;
  paymentDate: string;
  status: PaymentTransactionStatus;
  reversalReason?: string;
  reversedAt?: string;
  reversedBy?: string;
  receiptId?: string | PaymentReceipt;
  receiptNumber?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PaymentReceipt {
  _id: string;
  receiptNumber: string;
  tenantId?: string;
  propertyId?:
  | string
  | {
    _id: string;
    name: string;
    address?: { street?: string; city?: string; state?: string; zipCode?: string };
    contact?: { phone?: string; email?: string };
  };
  userId?:
  | string
  | {
    _id: string;
    mobile?: string;
    email?: string;
    profile?: { firstName?: string; lastName?: string };
  };
  billId?:
  | string
  | {
    _id: string;
    billNumber?: string;
    monthPeriod?: string;
    totalAmount?: number;
    paidAmount?: number;
    outstandingAmount?: number;
  };
  paymentId?: string | PaymentTransaction;
  amount: number;
  paymentMethod: PaymentMethod;
  referenceNumber?: string;
  paymentDate: string;
  status: PaymentTransactionStatus;
  notes?: string;
  tenant?: {
    name?: string;
    code?: string;
    contactMobile?: string;
  };
  property?: {
    _id?: string;
    name?: string;
    address?: { street?: string; city?: string; state?: string; zipCode?: string };
    contact?: { phone?: string; email?: string };
  };
  resident?: {
    _id?: string;
    firstName?: string;
    lastName?: string;
    mobile?: string;
    email?: string;
    roomNumber?: string;
    bedNumber?: string;
  };
  bill?: {
    _id?: string;
    billNumber?: string;
    monthPeriod?: string;
    totalAmount?: number;
    paidAmount?: number;
    remainingBalance?: number;
    outstandingAmount?: number;
  };
  roomNumber?: string;
  bedNumber?: string;
  pdfUrl?: string;
  receiptPdfUrl?: string;
  downloadUrl?: string;
  receiptUrl?: string;
  shareUrl?: string;
  fileUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type RentReceipt = PaymentReceipt;
export type RentPayment = PaymentTransaction | RentPaymentRecord;

export interface RentPaymentRecord {
  _id?: string;
  paymentId?: string;
  receiptId?: string;
  receiptNumber?: string;
  amount: number;
  paymentMode?: PaymentMethod;
  paymentMethod?: PaymentMethod;
  transactionReference?: string;
  referenceNumber?: string;
  paidAt?: string;
  paymentDate?: string;
  status?: PaymentTransactionStatus;
  notes?: string;
  recordedBy?: string;
  reversalReason?: string;
  reversedAt?: string;
}

export interface RentBill {
  dueDayOfMonth?: number;
  _id: string;
  tenantId?: string;
  billNumber?: string;
  monthPeriod: string; // "YYYY-MM", e.g., "2026-10"
  propertyId:
  | string
  | {
    _id: string;
    name: string;
    address?: { street?: string; city?: string; state?: string; zipCode?: string };
    contact?: { phone?: string; email?: string };
  };
  buildingId?: string | { _id: string; name: string };
  floorId?: string | { _id: string; name: string; floorNumber?: number };
  roomId:
  | string
  | {
    _id: string;
    roomNumber: string;
    roomType?: string;
  };
  bedId:
  | string
  | {
    _id: string;
    bedNumber: string;
  };
  userId:
  | string
  | {
    _id: string;
    mobile?: string;
    email?: string;
    role?: string;
    fullName?: string;
    name?: string;
    profile?: {
      firstName?: string;
      lastName?: string;
      gender?: string;
      joiningDate?: string;
      profilePhoto?: string;
    };
  };
  residentName?: string;
  residentFullName?: string;
  baseRent: number;
  maintenanceAmount?: number;
  maintenanceFee?: number;
  utilityFee?: number;
  additionalCharges?: number;
  additionalChargesReason?: string;
  discountAmount?: number;
  discountReason?: string;
  lateFee?: number;
  subtotal?: number;
  totalAmount: number;
  paidAmount: number;
  balanceAmount?: number;
  outstandingAmount?: number; // totalAmount - paidAmount
  dueDate: string;
  status: RentBillStatus;
  isOverdue?: boolean;
  overdueDays?: number;
  overdueNotified?: boolean;
  overdueNotifiedAt?: string;
  notes?: string;
  paymentHistory?: RentPaymentRecord[];
  payments?: PaymentTransaction[];
  createdAt?: string;
  updatedAt?: string;
}

export interface RentReminderItem {
  _id: string;
  billId?: string;
  billNumber?: string;
  monthPeriod: string;
  dueDate: string;
  overdueDays: number;
  baseRent?: number;
  maintenanceAmount?: number;
  lateFee?: number;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  outstandingAmount?: number;
  status: RentBillStatus;
  property?: {
    _id: string;
    name: string;
  };
  room?: {
    _id: string;
    roomNumber: string;
  };
  bed?: {
    _id: string;
    bedNumber: string;
  };
  user: {
    _id: string;
    mobile?: string;
    email?: string;
    profile?: {
      firstName?: string;
      lastName?: string;
    };
  };
}

export interface GenerateRentBillsDTO {
  monthPeriod: string; // e.g. "2026-10"
  propertyId?: string;
  userId?: string;
}

export interface GenerateRentBillsResponse {
  generatedCount?: number;
  skippedCount?: number;
  bills?: RentBill[];
  message?: string;
  summary?: {
    totalOccupiedBeds?: number;
    newlyGenerated?: number;
    alreadyGenerated?: number;
  };
}

export interface RentBillQueryParams {
  propertyId?: string;
  userId?: string;
  roomId?: string;
  bedId?: string;
  monthPeriod?: string;
  status?: RentBillStatus | "ALL";
  isOverdue?: boolean | string;
  unpaidOnly?: boolean | string;
  groupBy?: "resident";
}

export interface ResidentGroupedDuesQueryParams {
  propertyId?: string;
  status?: RentBillStatus | "ALL";
  unpaidOnly?: boolean;
  search?: string;
}

export interface ResidentGroupedDues {
  _id?: string;
  userId?:
    | string
    | {
        _id: string;
        mobile?: string;
        email?: string;
        fullName?: string;
        name?: string;
        profile?: {
          firstName?: string;
          lastName?: string;
          profilePhoto?: string;
        };
      };
  user?: {
    _id: string;
    mobile?: string;
    email?: string;
    fullName?: string;
    name?: string;
    profile?: {
      firstName?: string;
      lastName?: string;
      profilePhoto?: string;
    };
  };
  residentName?: string;
  residentFullName?: string;
  mobile?: string;
  property?: { _id?: string; name?: string };
  propertyId?: string | { _id?: string; name?: string };
  room?: { _id?: string; roomNumber?: string };
  bed?: { _id?: string; bedNumber?: string };
  totalOutstanding: number;
  totalInvoiced?: number;
  totalPaid?: number;
  unpaidMonthsCount: number;
  overdueCount: number;
  oldestDueDate?: string | null;
  bills: RentBill[];
}

export interface RecordResidentPaymentDTO {
  amount: number;
  paymentMethod: PaymentMethod;
  propertyId?: string;
  referenceNumber?: string;
  paymentDate?: string;
  notes?: string;
}

export interface ResidentPaymentSettlement {
  billId: string;
  billNumber?: string;
  monthPeriod?: string;
  appliedAmount?: number;
  amountPaid?: number;
  amount?: number;
  remainingBalance?: number;
  outstandingAmount?: number;
  status?: RentBillStatus;
  paymentId?: string;
  payment?: PaymentTransaction;
  receiptId?: string;
  receiptNumber?: string;
  receipt?: PaymentReceipt;
}

export interface RecordResidentPaymentResponse {
  totalPaid: number;
  remainingOutstanding: number;
  settledCount: number;
  settlements: ResidentPaymentSettlement[];
  message?: string;
}

export interface PaymentHistoryQueryParams {
  billId?: string;
  userId?: string;
  propertyId?: string;
  status?: PaymentTransactionStatus | "ALL";
}

export interface UpdateBillChargesDTO {
  additionalCharges?: number;
  additionalChargesReason?: string;
  discountAmount?: number;
  discountReason?: string;
  lateFee?: number;
  notes?: string;
}

export interface RecordPaymentDTO {
  amount: number;
  paymentMethod: PaymentMethod;
  referenceNumber?: string;
  paymentDate?: string;
  notes?: string;
}

export interface RecordPaymentResponse {
  payment?: PaymentTransaction;
  receipt?: PaymentReceipt;
  receiptId?: string;
  pdfUrl?: string;
  receiptPdfUrl?: string;
  downloadUrl?: string;
  receiptUrl?: string;
  shareUrl?: string;
  bill?: RentBill;
  message?: string;
}

export interface CancelPaymentDTO {
  reason: string;
}

export interface CancelPaymentResponse {
  payment?: PaymentTransaction;
  bill?: RentBill;
  message?: string;
}
