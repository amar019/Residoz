/**
 * TypeScript definitions for Residoz PG Admin Dashboard Analytics
 * Endpoint: GET /api/pg/analytics
 */

export interface AnalyticsBedsOverview {
  total: number;
  occupied: number;
  available: number;
  reserved: number;
  maintenance: number;
  occupancyRate: number;
}

export interface AnalyticsResidentsOverview {
  total: number;
  allocated: number;
  unallocated: number;
}

export interface AnalyticsOverview {
  totalProperties: number;
  totalRooms: number;
  beds?: AnalyticsBedsOverview;
  residents?: AnalyticsResidentsOverview;
  // Flat fallbacks
  totalBeds?: number;
  occupiedBeds?: number;
  availableBeds?: number;
  reservedBeds?: number;
  maintenanceBeds?: number;
  occupancyRate?: number;
  totalResidents?: number;
}

export interface AnalyticsRentInvoices {
  total: number;
  paid: number;
  partiallyPaid: number;
  pending: number;
  overdue: number;
}

export interface AnalyticsRentOverdue {
  totalAmount: number;
  invoicesCount: number;
  residentsCount: number;
}

export interface AnalyticsRent {
  month?: string;
  expected?: number;
  expectedRent?: number;
  collected?: number;
  collectedRent?: number;
  pending?: number;
  pendingRent?: number;
  collectionRate: number;
  invoices?: AnalyticsRentInvoices;
  overallOverdue?: AnalyticsRentOverdue;
  // Flat fallbacks
  totalInvoices?: number;
  paidInvoices?: number;
  partiallyPaidInvoices?: number;
  pendingInvoices?: number;
  overdueInvoices?: number;
  overdueAmount?: number;
  overdueInvoicesCount?: number;
  overdueResidentsCount?: number;
}

export interface AnalyticsSecurityDeposits {
  totalExpected: number;
  totalCollected: number;
  totalPending: number;
  totalRefunded: number;
  pendingCount: number;
}

export interface AnalyticsComplaints {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  urgent: number;
}

export interface AnalyticsActionItems {
  vacantBeds: number;
  unallocatedResidents: number;
  overdueRentInvoices: number;
  pendingComplaints: number;
}

export interface AnalyticsFilter {
  month?: string; // "YYYY-MM"
  propertyId?: string | null;
}

export interface DashboardAnalyticsData {
  filter?: AnalyticsFilter;
  month?: string; // "YYYY-MM"
  propertyId?: string | null;
  propertyName?: string;
  overview?: AnalyticsOverview;
  propertyOverview?: AnalyticsOverview;
  occupancy?: AnalyticsOverview;
  rent?: AnalyticsRent;
  rentAndCollections?: AnalyticsRent;
  deposits?: AnalyticsSecurityDeposits;
  securityDeposits?: AnalyticsSecurityDeposits;
  complaints?: AnalyticsComplaints;
  actionItems?: AnalyticsActionItems;

  // Flattened field fallbacks
  totalProperties?: number;
  totalRooms?: number;
  totalBeds?: number;
  occupiedBeds?: number;
  availableBeds?: number;
  reservedBeds?: number;
  maintenanceBeds?: number;
  occupancyRate?: number;
  totalResidents?: number;
  expectedRent?: number;
  collectedRent?: number;
  pendingRent?: number;
  collectionRate?: number;
}

export interface DashboardAnalyticsQueryParams {
  propertyId?: string;
  month?: string; // "YYYY-MM"
}
