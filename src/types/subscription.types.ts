export type SubscriptionStatus =
  | "TRIAL"
  | "ACTIVE"
  | "PENDING_VERIFICATION"
  | "GRACE_PERIOD"
  | "EXPIRED";

export type BillingCycle = "MONTHLY" | "QUARTERLY" | "ANNUAL";

export type SubscriptionPaymentStatus = "PENDING_VERIFICATION" | "APPROVED" | "REJECTED";

export interface SubscriptionPlan {
  _id: string;
  slug: string;
  name: string;
  description?: string;
  maxBeds: number;
  maxProperties: number;
  price: number;
  billingCycle: BillingCycle;
  durationDays: number;
  features: string[];
  isActive?: boolean;
  displayOrder?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface SubscriptionUsage {
  configuredBeds: number;
  activeProperties: number;
}

export interface PendingPaymentSummary {
  _id: string;
  amount: number;
  utrNumber?: string | null;
  paymentMethod?: string;
  paymentDate?: string;
  paymentScreenshotUrl?: string;
  status: SubscriptionPaymentStatus;
  createdAt: string;
}

export interface SubscriptionStatusData {
  status: SubscriptionStatus;
  daysRemaining: number;
  trialStartDate?: string | null;
  trialEndDate?: string | null;
  currentPeriodStart?: string | null;
  currentPeriodEnd?: string | null;
  currentPlan?: SubscriptionPlan | null;
  usage: SubscriptionUsage;
  recommendedPlan?: SubscriptionPlan | null;
  pendingPayment?: PendingPaymentSummary | null;
}

export interface SubscriptionProrationDetails {
  isUpgrade: boolean;
  isSamePlanRenewal: boolean;
  daysRemaining: number;
  unusedCredit: number;
  originalPrice: number;
  payableAmount: number;
  currentPlan?: {
    id?: string;
    _id?: string;
    name: string;
    slug: string;
  } | null;
}

export interface PaymentDetails {
  upiId: string;
  payeeName: string;
  amount: number;
  transactionNote: string;
  upiUri: string;
  staticQrImageUrl?: string | null;
}

export interface PaymentIntentData {
  plan: {
    id?: string;
    _id?: string;
    slug: string;
    name: string;
    price: number;
    originalPrice?: number;
    durationDays: number;
    billingCycle: BillingCycle;
    maxBeds: number;
    maxProperties: number;
  };
  proration?: SubscriptionProrationDetails;
  paymentDetails: PaymentDetails;
  instructions: string[];
}

export interface SubmitPaymentDTO {
  planId: string;
  utrNumber?: string;
  paymentDate?: string;
  notes?: string;
  screenshot?: File;
}

export interface SubmitPaymentResponseData {
  _id: string;
  tenantId: string;
  planId: string;
  amount: number;
  originalAmount?: number;
  unusedCredit?: number;
  isUpgrade?: boolean;
  paymentMethod: string;
  utrNumber?: string | null;
  paymentScreenshotUrl?: string | null;
  status: SubscriptionPaymentStatus;
  createdAt: string;
}

export interface SubscriptionPaymentHistoryItem {
  _id: string;
  amount: number;
  originalAmount?: number;
  unusedCredit?: number;
  isUpgrade?: boolean;
  utrNumber?: string | null;
  paymentMethod?: string;
  paymentScreenshotUrl?: string;
  paymentDate?: string;
  notes?: string;
  status: SubscriptionPaymentStatus;
  planId: {
    _id?: string;
    name: string;
    slug: string;
    durationDays: number;
    price?: number;
  };
  verifiedBy?: {
    _id?: string;
    mobile: string;
    firstName: string;
    lastName?: string;
  } | null;
  verifiedAt?: string | null;
  adminNotes?: string | null;
  rejectionReason?: string | null;
  createdAt: string;
}

// ==========================================
// Super Admin Specific Types (Section 15)
// ==========================================

export interface AdminSubscriptionSummary {
  activeSubscriptions: number;
  trialSubscriptions: number;
  pendingVerifications: number;
  expiredSubscriptions: number;
  activePlansCount: number;
}

export interface AdminPendingPaymentItem {
  _id: string;
  amount: number;
  originalAmount?: number;
  unusedCredit?: number;
  isUpgrade?: boolean;
  paymentMethod?: string;
  utrNumber?: string | null;
  paymentDate: string;
  paymentScreenshotUrl?: string | null;
  status: SubscriptionPaymentStatus;
  notes?: string;
  subscriptionId?: string;
  tenantId: {
    _id?: string;
    code: string;
    name: string;
    status?: string;
    contactMobile?: string;
  };
  planId: {
    _id?: string;
    name: string;
    slug: string;
    durationDays: number;
    price: number;
    maxBeds?: number;
    maxProperties?: number;
  };
  submittedBy?: {
    _id?: string;
    mobile?: string;
    firstName?: string;
    lastName?: string;
  };
  verifiedBy?: any;
  verifiedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface AdminPendingPaymentsResponseData {
  payments: AdminPendingPaymentItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface VerifyAndActivatePaymentDTO {
  adminNotes?: string;
}

export interface VerifyAndActivateResponseData {
  payment: {
    _id: string;
    status: "APPROVED";
    verifiedBy: string;
    verifiedAt: string;
  };
  newPeriodEnd: string;
}

export interface RejectPaymentDTO {
  rejectionReason: string;
}

export interface CreatePlanDTO {
  slug: string;
  name: string;
  description?: string;
  maxBeds: number;
  maxProperties: number;
  price: number;
  billingCycle: BillingCycle;
  durationDays: number;
  features: string[];
  displayOrder?: number;
  isActive?: boolean;
}

export interface UpdatePlanDTO extends Partial<CreatePlanDTO> {}

export interface BedLimitExceededDetails {
  currentBeds: number;
  maxAllowedBeds: number;
  recommendedPlan?: {
    id: string;
    name: string;
    slug: string;
    price: number;
    maxBeds: number;
  } | null;
}

export interface PropertyLimitExceededDetails {
  currentProperties: number;
  maxAllowedProperties: number;
}

export interface TenantSubscriptionInspectionData {
  status: SubscriptionStatus;
  daysRemaining: number;
  trialStartDate: string | null;
  trialEndDate: string | null;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  currentPlan: SubscriptionPlan | null;
  usage: {
    configuredBeds: number;
    activeProperties: number;
  };
  recommendedPlan?: SubscriptionPlan | null;
  pendingPayment?: PendingPaymentSummary | null;
  payments: SubscriptionPaymentHistoryItem[];
}

