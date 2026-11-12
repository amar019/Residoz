import type { PublicPgListing, PublicPgDetail } from "../types/publicPg.types";

export interface BedAvailabilityStatus {
  hasData: boolean;
  availableBeds: number;
  totalBeds?: number;
  isAvailable: boolean;
  isUrgent: boolean; // Fast filling: 1 to 3 beds remaining
  statusLabel: string;
  subLabel?: string;
  badgeTone: "urgent" | "available" | "soldOut" | "unspecified";
}

/**
 * Resolves available beds count from multiple backend data structures:
 * - pg.occupancy?.availableBeds
 * - pg.availableBeds
 * - sum of availableBeds across pg.roomSharingOptions
 */
export function resolveAvailableBeds(
  pg?: PublicPgListing | PublicPgDetail | any
): { availableBeds: number | null; totalBeds?: number } {
  if (!pg) return { availableBeds: null };

  // 1. Direct occupancy field
  if (typeof pg.occupancy?.availableBeds === "number") {
    return {
      availableBeds: pg.occupancy.availableBeds,
      totalBeds: pg.occupancy.totalBeds,
    };
  }

  // 2. Direct top-level availableBeds
  if (typeof pg.availableBeds === "number") {
    return {
      availableBeds: pg.availableBeds,
      totalBeds: pg.totalBeds,
    };
  }

  // 3. Sum of availableBeds in roomSharingOptions
  if (Array.isArray(pg.roomSharingOptions) && pg.roomSharingOptions.length > 0) {
    let sum = 0;
    let total = 0;
    let found = false;

    for (const r of pg.roomSharingOptions) {
      if (typeof r.availableBeds === "number") {
        sum += r.availableBeds;
        found = true;
      }
      if (typeof r.totalBeds === "number") {
        total += r.totalBeds;
      }
    }

    if (found) {
      return {
        availableBeds: sum,
        totalBeds: total > 0 ? total : undefined,
      };
    }
  }

  return { availableBeds: null };
}

/**
 * Computes availability status, tone, labels, and urgency indicators.
 */
export function getBedAvailabilityStatus(
  pg?: PublicPgListing | PublicPgDetail | any
): BedAvailabilityStatus {
  const { availableBeds, totalBeds } = resolveAvailableBeds(pg);

  if (availableBeds === null) {
    return {
      hasData: false,
      availableBeds: 0,
      isAvailable: false,
      isUrgent: false,
      statusLabel: "Inquire for Vacancy",
      subLabel: "Contact host for current availability",
      badgeTone: "unspecified",
    };
  }

  if (availableBeds <= 0) {
    return {
      hasData: true,
      availableBeds: 0,
      totalBeds,
      isAvailable: false,
      isUrgent: false,
      statusLabel: "Fully Occupied",
      subLabel: "Waitlist open for next vacancy",
      badgeTone: "soldOut",
    };
  }

  if (availableBeds <= 3) {
    return {
      hasData: true,
      availableBeds,
      totalBeds,
      isAvailable: true,
      isUrgent: true,
      statusLabel: availableBeds === 1 ? "Only 1 Bed Left!" : `Only ${availableBeds} Beds Left!`,
      subLabel: "Fast filling • Immediate move-in",
      badgeTone: "urgent",
    };
  }

  return {
    hasData: true,
    availableBeds,
    totalBeds,
    isAvailable: true,
    isUrgent: false,
    statusLabel: `${availableBeds} Beds Vacant`,
    subLabel: "Immediate move-in available",
    badgeTone: "available",
  };
}

