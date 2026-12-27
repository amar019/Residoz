import type { Bed } from "../../../types/roomBed.types";
import type { PgResidentUser } from "../../../types/management.types";

export interface ResidentAllocationData {
  isAllocated: boolean;
  bedId?: string;
  bedNumber?: string;
  roomNumber?: string;
  roomType?: string;
  sharingCount?: number;
  rentAmount?: number;
  depositAmount?: number;
  maintenanceAmount?: number;
  dueDayOfMonth?: number;
  allocatedAt?: string;
  propertyName?: string;
  pgName?: string;
}

export type ResidentBedMapEntry = {
  bed: Bed;
  roomNumber: string;
  rent?: number;
  dueDay?: number;
  propertyId?: string;
};

export const getResidentId = (resident: PgResidentUser): string =>
  resident._id || (resident as any).id || (resident as any).userId || "";

export const getResidentDisplayName = (resident: PgResidentUser): string => {
  const first =
    resident.profile?.firstName || (resident as any).firstName || "";
  const last = resident.profile?.lastName || (resident as any).lastName || "";
  const full = `${first} ${last}`.trim();
  return (
    full || (resident as any).name || (resident as any).fullName || "Resident"
  );
};

export const getResidentAvatarLetter = (resident: PgResidentUser): string => {
  const first =
    resident.profile?.firstName || (resident as any).firstName || "";
  const last = resident.profile?.lastName || (resident as any).lastName || "";
  const name = getResidentDisplayName(resident);
  return (first?.[0] || last?.[0] || name?.[0] || "R").toUpperCase();
};

export const getResidentIdProofStatus = (resident: PgResidentUser): string =>
  (
    resident.idProof?.status ||
    (resident.profile as any)?.idProof?.status ||
    "NOT_UPLOADED"
  ).toUpperCase();

export const hasResidentIdProofDoc = (resident: PgResidentUser): boolean =>
  Boolean(
    resident.idProof?.documentUrl ||
      (resident.profile as any)?.idProof?.documentUrl,
  );

export const getResidentIdProofRejectionReason = (
  resident: PgResidentUser,
): string | undefined =>
  resident.idProof?.rejectionReason ||
  (resident.profile as any)?.idProof?.rejectionReason;

export const getResidentAllocation = (
  resident: PgResidentUser,
  residentBedMap?: Map<string, ResidentBedMapEntry>,
): ResidentAllocationData => {
  // 1. Direct currentAllocation from API response
  if (resident.currentAllocation?.bed) {
    const { bed, room } = resident.currentAllocation;
    const rawRoomNum = room?.roomNumber ? String(room.roomNumber).trim() : "";
    const displayRoomNum = rawRoomNum
      ? rawRoomNum.toLowerCase().startsWith("room")
        ? rawRoomNum
        : `Room ${rawRoomNum}`
      : "";

    return {
      isAllocated: true,
      bedId: bed._id,
      bedNumber: bed.bedNumber,
      roomNumber: displayRoomNum || "Room",
      roomType: room?.roomType,
      sharingCount: room?.sharingCount,
      rentAmount: bed.rentAmount,
      depositAmount: bed.depositAmount,
      maintenanceAmount: bed.maintenanceAmount,
      dueDayOfMonth: bed.dueDayOfMonth,
      allocatedAt: bed.allocatedAt,
      propertyName: resident.currentProperty?.name,
      pgName: resident.currentPg?.name,
    };
  }

  // 2. Secondary fallback: check residentBedMap
  const resId = getResidentId(resident);
  if (residentBedMap && resId && residentBedMap.has(String(resId))) {
    const fallback = residentBedMap.get(String(resId))!;
    const rawBed = fallback.bed;
    return {
      isAllocated: true,
      bedId: rawBed._id,
      bedNumber: rawBed.bedNumber,
      roomNumber: fallback.roomNumber,
      roomType: (rawBed as any).roomType,
      sharingCount: undefined,
      rentAmount: fallback.rent ?? rawBed.rentAmount,
      depositAmount: rawBed.allocation?.depositAmount ?? rawBed.depositAmount,
      maintenanceAmount:
        rawBed.allocation?.maintenanceAmount ?? rawBed.maintenanceAmount,
      dueDayOfMonth: fallback.dueDay ?? rawBed.dueDayOfMonth,
      allocatedAt:
        rawBed.allocation?.allocatedAt ?? (rawBed as any).allocatedAt,
      propertyName: undefined,
      pgName: undefined,
    };
  }

  return { isAllocated: false };
};

export const getOrdinalSuffix = (day?: number | string | null): string => {
  if (day === undefined || day === null || day === "") return "—";
  const n = typeof day === "string" ? parseInt(day, 10) : day;
  if (isNaN(n)) return String(day);
  const j = n % 10;
  const k = n % 100;
  if (j === 1 && k !== 11) return `${n}st`;
  if (j === 2 && k !== 12) return `${n}nd`;
  if (j === 3 && k !== 13) return `${n}rd`;
  return `${n}th`;
};

export const formatRoomType = (type?: string): string => {
  if (!type) return "";
  switch (type.toUpperCase()) {
    case "SINGLE":
      return "Single";
    case "DOUBLE_SHARING":
      return "2-Sharing";
    case "TRIPLE_SHARING":
      return "3-Sharing";
    case "FOUR_SHARING":
      return "4-Sharing";
    default:
      return type.replace(/_/g, " ").toLowerCase();
  }
};

export const formatDate = (isoString?: string | null): string => {
  if (!isoString) return "—";
  try {
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "—";
  }
};

export const getStatusBadgeClass = (status: string): string => {
  switch (status) {
    case "ACTIVE":
      return "bg-[#EEF5F0] text-[#1E6042] border-[#CBEAD6]";
    case "INACTIVE":
      return "bg-slate-100 text-slate-600 border-slate-200";
    case "SUSPENDED":
      return "bg-rose-50 text-rose-700 border-rose-200";
    case "PENDING":
      return "bg-amber-50 text-amber-800 border-amber-200";
    default:
      return "bg-slate-100 text-slate-600 border-slate-200";
  }
};

export const formatStatusLabel = (status: string): string => {
  switch (status) {
    case "ACTIVE":
      return "Active";
    case "INACTIVE":
      return "Inactive";
    case "SUSPENDED":
      return "Suspended";
    case "PENDING":
      return "Pending";
    default:
      return status;
  }
};
