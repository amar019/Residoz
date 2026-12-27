import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  BedDouble,
  Building2,
  CheckCircle2,
  DoorOpen,
  Info,
  Loader2,
  Search,
  ShieldCheck,
} from "lucide-react";
import { Modal } from "../../../components/common/Modal";
import type { Property } from "../../../types/property.types";
import type {
  Bed,
  Building,
  Floor,
  Room,
  TransferBedDTO,
} from "../../../types/roomBed.types";
import { formatBedLabel } from "../../../types/roomBed.types";
import {
  useGetBedsQuery,
  useTransferBedMutation,
} from "../../../Redux/services/residozApi";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastError, showToastSuccess } from "../../../lib/sweetalert";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";

interface TransferBedModalProps {
  isOpen: boolean;
  onClose: () => void;
  sourceBed: Bed | null;
  occupantName?: string;
  occupantMobile?: string;
  occupantUserId?: string;
  properties: Property[];
  buildings: Building[];
  floors: Floor[];
  rooms: Room[];
  onSuccess: () => void;
}

const ERROR_CODE_MESSAGES: Record<string, string> = {
  BED_NOT_OCCUPIED:
    "This source bed is no longer occupied. Please refresh and try again.",
  TARGET_BED_NOT_FOUND:
    "The selected target bed was not found in your organization.",
  TARGET_BED_NOT_AVAILABLE:
    "The selected target bed is no longer available or reserved. Pick another bed.",
  ROOM_NOT_ACTIVE:
    "The target room is inactive or under maintenance. Activate the room first.",
  PROPERTY_NOT_ACTIVE:
    "The target PG property is inactive. Activate the property before transferring.",
  SAME_BED_TRANSFER:
    "Source and target beds cannot be the same bed.",
};

const getId = (ref: string | { _id?: string } | null | undefined): string => {
  if (!ref) return "";
  return typeof ref === "object" ? ref._id || "" : ref;
};

const extractTransferErrorMessage = (err: unknown): string => {
  const errObj = err as {
    data?: { code?: string; error?: { code?: string; message?: string }; message?: string };
  };
  const code = errObj?.data?.error?.code || errObj?.data?.code || "";
  if (code && ERROR_CODE_MESSAGES[code]) {
    return ERROR_CODE_MESSAGES[code];
  }
  return extractApiErrorMessage(err, "Failed to transfer resident to the selected bed.");
};

export const TransferBedModal: React.FC<TransferBedModalProps> = ({
  isOpen,
  onClose,
  sourceBed,
  occupantName,
  occupantMobile,
  occupantUserId,
  properties,
  buildings,
  floors,
  rooms,
  onSuccess,
}) => {
  const { data: allBedsRes, isLoading: isLoadingBeds } = useGetBedsQuery(undefined, {
    skip: !isOpen || !sourceBed,
  });

  const [transferBed, { isLoading: isSubmitting }] = useTransferBedMutation();

  // Resolve current resident financial defaults from source bed
  const sourceRent = sourceBed?.allocation?.rentAmount ?? sourceBed?.rentAmount;
  const sourceMaintenance =
    sourceBed?.allocation?.maintenanceAmount ?? sourceBed?.maintenanceAmount;
  const sourceDeposit =
    sourceBed?.allocation?.depositAmount ?? sourceBed?.depositAmount;
  const sourceDueDay =
    sourceBed?.allocation?.dueDayOfMonth ?? sourceBed?.dueDayOfMonth;

  // Lookup maps
  const propertyMap = useMemo(
    () => new Map(properties.map((p) => [p._id, p])),
    [properties],
  );
  const buildingMap = useMemo(
    () => new Map(buildings.map((b) => [b._id, b])),
    [buildings],
  );
  const floorMap = useMemo(() => new Map(floors.map((f) => [f._id, f])), [floors]);
  const roomMap = useMemo(() => new Map(rooms.map((r) => [r._id, r])), [rooms]);

  const resolveBedMeta = (bed: Bed | null) => {
    if (!bed) return null;
    const roomId = getId(bed.roomId);
    const room =
      (roomId ? roomMap.get(roomId) : undefined) ||
      (typeof bed.roomId === "object" ? (bed.roomId as unknown as Partial<Room>) : undefined);

    const floorId = getId(bed.floorId) || getId(room?.floorId);
    const floor =
      (floorId ? floorMap.get(floorId) : undefined) ||
      (typeof bed.floorId === "object" ? (bed.floorId as unknown as Partial<Floor>) : undefined);

    const buildingId =
      getId(bed.buildingId) || getId(room?.buildingId) || getId(floor?.buildingId);
    const building =
      (buildingId ? buildingMap.get(buildingId) : undefined) ||
      (typeof bed.buildingId === "object"
        ? (bed.buildingId as unknown as Partial<Building>)
        : undefined);

    const propertyId =
      getId(bed.propertyId) ||
      getId(room?.propertyId) ||
      getId(floor?.propertyId) ||
      getId(building?.propertyId);
    const property =
      (propertyId ? propertyMap.get(propertyId) : undefined) ||
      (typeof bed.propertyId === "object"
        ? (bed.propertyId as unknown as Partial<Property>)
        : undefined);

    return {
      propertyId: propertyId || "",
      propertyName: property?.name || "PG Property",
      propertyStatus: property?.status || "ACTIVE",
      buildingName: building?.name || "",
      floorName:
        floor?.name ||
        (floor?.floorNumber !== undefined ? `Floor ${floor.floorNumber}` : ""),
      roomId: roomId || "",
      roomNumber: room?.roomNumber ? String(room.roomNumber) : "—",
      roomType: room?.roomType ? String(room.roomType).replace(/_/g, " ") : "",
      roomStatus: room?.status || "ACTIVE",
    };
  };

  const sourceMeta = useMemo(
    () => resolveBedMeta(sourceBed),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sourceBed, propertyMap, buildingMap, floorMap, roomMap],
  );

  // Active properties for filter dropdown
  const activeProperties = useMemo(
    () => properties.filter((p) => p.status !== "INACTIVE"),
    [properties],
  );

  // Form states (initialized fresh because parent passes key={sourceBed._id})
  const [propertyFilterId, setPropertyFilterId] = useState<string>(
    sourceMeta?.propertyId || "ALL",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [targetBedId, setTargetBedId] = useState<string>("");

  const [rentInput, setRentInput] = useState<string>("");
  const [maintenanceInput, setMaintenanceInput] = useState<string>("");
  const [depositInput, setDepositInput] = useState<string>("");
  const [dueDayInput, setDueDayInput] = useState<string>("");
  const [updateCurrentMonthRent, setUpdateCurrentMonthRent] = useState(false);
  const [remarks, setRemarks] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  // Eligible target beds: AVAILABLE or RESERVED, ACTIVE room & property, not source bed
  const eligibleBeds = useMemo(() => {
    const raw: Bed[] =
      allBedsRes?.success && Array.isArray(allBedsRes.data) ? allBedsRes.data : [];

    return raw
      .filter((bed) => {
        if (!sourceBed || bed._id === sourceBed._id) return false;
        if (bed.status !== "AVAILABLE" && bed.status !== "RESERVED") return false;
        const meta = resolveBedMeta(bed);
        if (!meta) return false;
        if (meta.roomStatus !== "ACTIVE" || meta.propertyStatus !== "ACTIVE") {
          return false;
        }
        return true;
      })
      .map((bed) => ({ bed, meta: resolveBedMeta(bed)! }))
      .sort((a, b) => {
        const samePropA = a.meta.propertyId === sourceMeta?.propertyId ? 0 : 1;
        const samePropB = b.meta.propertyId === sourceMeta?.propertyId ? 0 : 1;
        if (samePropA !== samePropB) return samePropA - samePropB;
        const roomCmp = a.meta.roomNumber.localeCompare(b.meta.roomNumber, undefined, {
          numeric: true,
        });
        if (roomCmp !== 0) return roomCmp;
        return a.bed.bedNumber.localeCompare(b.bed.bedNumber, undefined, {
          numeric: true,
        });
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allBedsRes, sourceBed, sourceMeta?.propertyId, propertyMap, buildingMap, floorMap, roomMap]);

  const filteredTargetBeds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return eligibleBeds.filter(({ bed, meta }) => {
      if (propertyFilterId !== "ALL" && meta.propertyId !== propertyFilterId) {
        return false;
      }
      if (!q) return true;
      return (
        bed.bedNumber.toLowerCase().includes(q) ||
        (bed.sectionName || "").toLowerCase().includes(q) ||
        meta.roomNumber.toLowerCase().includes(q) ||
        meta.roomType.toLowerCase().includes(q) ||
        meta.floorName.toLowerCase().includes(q) ||
        meta.buildingName.toLowerCase().includes(q) ||
        meta.propertyName.toLowerCase().includes(q)
      );
    });
  }, [eligibleBeds, propertyFilterId, searchQuery]);

  const selectedTarget = useMemo(
    () => eligibleBeds.find((item) => item.bed._id === targetBedId) || null,
    [eligibleBeds, targetBedId],
  );

  const isCrossPg = Boolean(
    selectedTarget &&
      sourceMeta?.propertyId &&
      selectedTarget.meta.propertyId &&
      selectedTarget.meta.propertyId !== sourceMeta.propertyId,
  );

  const hasCustomFinancials = Boolean(
    rentInput.trim() ||
      maintenanceInput.trim() ||
      depositInput.trim() ||
      dueDayInput.trim(),
  );

  if (!isOpen || !sourceBed) return null;

  const resolvedUserId =
    occupantUserId ||
    getId(sourceBed.allocation?.userId) ||
    getId(sourceBed.allocatedTo) ||
    getId(sourceBed.userId) ||
    undefined;

  const resolvedOccupantName =
    occupantName ||
    sourceBed.residentFullName ||
    sourceBed.residentName ||
    "Resident";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!targetBedId) {
      setFormError("Please select a target AVAILABLE or RESERVED bed.");
      return;
    }

    if (targetBedId === sourceBed._id) {
      setFormError(ERROR_CODE_MESSAGES.SAME_BED_TRANSFER);
      return;
    }

    const payload: TransferBedDTO = {
      targetBedId,
      ...(resolvedUserId ? { userId: resolvedUserId } : {}),
      updateCurrentMonthRent,
    };

    if (rentInput.trim() !== "") {
      const val = Number(rentInput);
      if (Number.isNaN(val) || val < 0) {
        setFormError("Rent amount must be a valid non-negative number.");
        return;
      }
      payload.rentAmount = val;
    }

    if (maintenanceInput.trim() !== "") {
      const val = Number(maintenanceInput);
      if (Number.isNaN(val) || val < 0) {
        setFormError("Maintenance amount must be a valid non-negative number.");
        return;
      }
      payload.maintenanceAmount = val;
    }

    if (depositInput.trim() !== "") {
      const val = Number(depositInput);
      if (Number.isNaN(val) || val < 0) {
        setFormError("Deposit amount must be a valid non-negative number.");
        return;
      }
      payload.depositAmount = val;
    }

    if (dueDayInput.trim() !== "") {
      const val = Number(dueDayInput);
      if (!Number.isInteger(val) || val < 1 || val > 31) {
        setFormError("Due day of month must be an integer between 1 and 31.");
        return;
      }
      payload.dueDayOfMonth = val;
    }

    if (remarks.trim()) {
      payload.remarks = remarks.trim();
    }

    try {
      const res = await transferBed({
        bedId: sourceBed._id,
        payload,
      }).unwrap();

      const transferType = res?.data?.transferType;
      const targetLabel = selectedTarget
        ? `Room ${selectedTarget.meta.roomNumber} • Bed ${selectedTarget.bed.bedNumber}`
        : "new bed";

      showToastSuccess(
        transferType === "CROSS_PG"
          ? "Cross-PG Transfer Complete"
          : "Bed Transfer Complete",
        `${resolvedOccupantName} moved to ${targetLabel}.`,
      );
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = extractTransferErrorMessage(err);
      setFormError(msg);
      showToastError("Transfer Failed", msg);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      preventClose={isSubmitting}
      maxWidth="max-w-3xl"
      icon={ArrowLeftRight}
      title="Transfer Resident Bed"
      subtitle={`Move ${resolvedOccupantName} from ${formatBedLabel(sourceBed.bedNumber)} to another room or PG`}
      contentClassName="p-5 sm:p-6 space-y-5 bg-[#FDFCF8]"
      footer={
        <div className="flex items-center justify-between w-full gap-3 flex-wrap">
          <div className="text-[11px] text-[#5C6960] hidden sm:flex items-center gap-1.5">
            <ShieldCheck size={14} className="text-[#28513D]" />
            <span>Deposits &amp; audit trail carried forward atomically</span>
          </div>
          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-xs font-semibold text-[#17251D] transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="transfer-bed-form"
              disabled={isSubmitting || !targetBedId}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] disabled:opacity-50 text-white text-xs font-bold shadow-sm transition cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Transferring...</span>
                </>
              ) : (
                <>
                  <ArrowLeftRight size={14} />
                  <span>
                    {isCrossPg ? "Confirm Cross-PG Transfer" : "Confirm Transfer"}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      }
    >
      <form id="transfer-bed-form" onSubmit={handleSubmit} className="space-y-5">
        {formError && (
          <div
            role="alert"
            className="rounded-2xl border border-rose-200 bg-rose-50 p-3.5 flex items-start gap-2.5 text-xs text-rose-800"
          >
            <AlertTriangle size={15} className="text-rose-600 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        {/* Source -> Target Summary Banner */}
        <div className="rounded-2xl border border-[#D9DED7] bg-white p-4 grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 items-center">
          {/* Source */}
          <div className="space-y-1 min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full inline-block">
              Current Bed
            </span>
            <p className="text-sm font-bold text-[#17251D] truncate">
              {resolvedOccupantName}
            </p>
            <p className="text-xs text-[#4F5D54] truncate">
              {formatBedLabel(sourceBed.bedNumber)} • Room {sourceMeta?.roomNumber}
              {sourceMeta?.propertyName ? ` • ${sourceMeta.propertyName}` : ""}
            </p>
            {occupantMobile && (
              <p className="text-[11px] font-mono text-[#5C6960]">
                {formatPhoneDisplay(occupantMobile)}
              </p>
            )}
          </div>

          <div className="flex justify-center">
            <div className="w-8 h-8 rounded-full bg-[#E8EEE7] text-[#28513D] flex items-center justify-center">
              <ArrowRight size={16} />
            </div>
          </div>

          {/* Target */}
          <div className="space-y-1 min-w-0">
            <span
              className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full inline-block border ${
                selectedTarget
                  ? isCrossPg
                    ? "text-[#2B5B84] bg-[#EAF2FA] border-[#C8DCEB]"
                    : "text-emerald-800 bg-emerald-50 border-emerald-200"
                  : "text-slate-500 bg-slate-100 border-slate-200"
              }`}
            >
              {selectedTarget
                ? isCrossPg
                  ? "Target • Cross-PG"
                  : "Target • Same PG"
                : "Select Target"}
            </span>
            {selectedTarget ? (
              <>
                <p className="text-sm font-bold text-[#17251D] truncate">
                  {formatBedLabel(selectedTarget.bed.bedNumber)} • Room {selectedTarget.meta.roomNumber}
                </p>
                <p className="text-xs text-[#4F5D54] truncate">
                  {[
                    selectedTarget.meta.floorName,
                    selectedTarget.meta.buildingName,
                    selectedTarget.meta.propertyName,
                  ]
                    .filter(Boolean)
                    .join(" • ")}
                </p>
                <p className="text-[11px] text-[#5C6960]">
                  Status:{" "}
                  <strong className="text-[#28513D]">{selectedTarget.bed.status}</strong>
                  {selectedTarget.meta.roomType ? ` • ${selectedTarget.meta.roomType}` : ""}
                </p>
              </>
            ) : (
              <p className="text-xs text-slate-400 pt-1">
                Choose an AVAILABLE or RESERVED bed below.
              </p>
            )}
          </div>
        </div>

        {/* Cross-PG Warning Banner */}
        {isCrossPg && (
          <div className="rounded-2xl border border-[#C8DCEB] bg-[#EAF2FA] p-3.5 flex items-start gap-2.5 text-xs text-[#1F3F5B]">
            <Building2 size={16} className="text-[#2B5B84] shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <p className="font-bold">Cross-PG Transfer Detected</p>
              <p className="mt-0.5">
                Moving this resident to{" "}
                <strong>{selectedTarget?.meta.propertyName}</strong> will
                automatically update their profile&apos;s assigned property, carry
                forward any active security deposit, and re-link any unpaid
                current-month rent bill.
              </p>
            </div>
          </div>
        )}

        {/* Step 1: Select Target Bed */}
        <div className="rounded-2xl border border-[#D9DED7] bg-white p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#253449]">
              1. Choose Target Bed <span className="text-[#A64A42]">*</span>
            </h3>
            <span className="text-[11px] font-medium text-[#5C6960]">
              {filteredTargetBeds.length} eligible bed
              {filteredTargetBeds.length === 1 ? "" : "s"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="relative">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search room, bed, floor, or PG..."
                className="w-full pl-8.5 pr-3 py-2 rounded-xl border border-[#D9DED7] bg-[#FBF9F3] focus:bg-white text-xs text-[#17251D] placeholder:text-slate-400 focus:outline-none focus:border-[#28513D]"
              />
            </div>

            <select
              aria-label="Filter target beds by property"
              value={propertyFilterId}
              onChange={(e) => setPropertyFilterId(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#D9DED7] bg-white text-xs font-semibold text-[#17251D] focus:outline-none focus:border-[#28513D]"
            >
              <option value="ALL">All Active PGs (Same &amp; Cross-PG)</option>
              {activeProperties.map((prop) => (
                <option key={prop._id} value={prop._id}>
                  {prop.name}
                  {prop._id === sourceMeta?.propertyId ? " (Current PG)" : " (Cross-PG)"}
                </option>
              ))}
            </select>
          </div>

          {isLoadingBeds ? (
            <div className="py-8 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 size={16} className="animate-spin text-[#28513D]" />
              <span>Loading available &amp; reserved beds...</span>
            </div>
          ) : filteredTargetBeds.length === 0 ? (
            <div className="py-8 text-center rounded-xl bg-[#FBF9F3] border border-dashed border-[#D9DED7] space-y-1">
              <BedDouble size={20} className="text-slate-400 mx-auto" />
              <p className="text-xs font-semibold text-[#17251D]">
                No eligible beds found
              </p>
              <p className="text-[11px] text-[#5C6960]">
                Try switching to &quot;All Active PGs&quot; or clearing your search.
              </p>
            </div>
          ) : (
            <div className="max-h-56 overflow-y-auto custom-scrollbar grid grid-cols-1 sm:grid-cols-2 gap-2 pr-1">
              {filteredTargetBeds.map(({ bed, meta }) => {
                const isSelected = bed._id === targetBedId;
                const isReserved = bed.status === "RESERVED";
                const bedIsCrossPg =
                  Boolean(sourceMeta?.propertyId) &&
                  meta.propertyId !== sourceMeta?.propertyId;

                return (
                  <button
                    key={bed._id}
                    type="button"
                    onClick={() => {
                      setTargetBedId(bed._id);
                      setFormError(null);
                    }}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? "border-[#28513D] bg-[#E8EEE7]/70 ring-1 ring-[#28513D]/30"
                        : "border-[#D9DED7] bg-[#FBF9F3]/60 hover:bg-[#F5F1E8]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <DoorOpen
                          size={14}
                          className={
                            isSelected ? "text-[#28513D] shrink-0" : "text-slate-500 shrink-0"
                          }
                        />
                        <span className="text-xs font-bold text-[#17251D] truncate">
                          Room {meta.roomNumber}
                          {bed.sectionName ? ` • ${bed.sectionName}` : ""} • {formatBedLabel(bed.bedNumber)}
                        </span>
                      </div>
                      {isSelected ? (
                        <CheckCircle2 size={15} className="text-[#28513D] shrink-0" />
                      ) : (
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-bold border shrink-0 ${
                            isReserved
                              ? "bg-amber-50 text-amber-800 border-amber-200"
                              : "bg-emerald-50 text-emerald-700 border-emerald-200"
                          }`}
                        >
                          {bed.status}
                        </span>
                      )}
                    </div>

                    <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-[#5C6960]">
                      <span className="truncate">
                        {meta.propertyName}
                        {meta.floorName ? ` • ${meta.floorName}` : ""}
                      </span>
                      {bedIsCrossPg && (
                        <span className="px-1.5 py-0.5 rounded bg-[#EAF2FA] text-[#2B5B84] border border-[#C8DCEB] text-[9.5px] font-semibold shrink-0">
                          Cross-PG
                        </span>
                      )}
                    </div>

                    {bed.rentAmount && bed.rentAmount > 0 ? (
                      <p className="mt-1 text-[10.5px] font-semibold text-[#28513D]">
                        Base Rent: ₹{Number(bed.rentAmount).toLocaleString("en-IN")}/mo
                      </p>
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Step 2: Optional Financial Term Overrides */}
        <div className="rounded-2xl border border-[#D9DED7] bg-white p-4 space-y-3.5">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#253449]">
              2. Financial Terms (Optional — Leave Blank to Carry Forward)
            </h3>
            <p className="text-[11px] text-[#5C6960] mt-0.5">
              Omitted fields automatically keep the resident&apos;s current bed terms.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label
                htmlFor="transfer-rent"
                className="block text-[11px] font-semibold text-[#253449] mb-1"
              >
                Monthly Rent (₹)
              </label>
              <input
                id="transfer-rent"
                type="number"
                min={0}
                value={rentInput}
                onChange={(e) => setRentInput(e.target.value)}
                placeholder={
                  sourceRent !== undefined ? `${sourceRent}` : "Carry forward"
                }
                className="w-full px-3 py-2 rounded-xl border border-[#D9DED7] text-xs font-mono text-[#17251D] placeholder:text-slate-400 focus:outline-none focus:border-[#28513D]"
              />
            </div>

            <div>
              <label
                htmlFor="transfer-maintenance"
                className="block text-[11px] font-semibold text-[#253449] mb-1"
              >
                Maintenance (₹)
              </label>
              <input
                id="transfer-maintenance"
                type="number"
                min={0}
                value={maintenanceInput}
                onChange={(e) => setMaintenanceInput(e.target.value)}
                placeholder={
                  sourceMaintenance !== undefined
                    ? `${sourceMaintenance}`
                    : "Carry forward"
                }
                className="w-full px-3 py-2 rounded-xl border border-[#D9DED7] text-xs font-mono text-[#17251D] placeholder:text-slate-400 focus:outline-none focus:border-[#28513D]"
              />
            </div>

            <div>
              <label
                htmlFor="transfer-deposit"
                className="block text-[11px] font-semibold text-[#253449] mb-1"
              >
                Deposit (₹)
              </label>
              <input
                id="transfer-deposit"
                type="number"
                min={0}
                value={depositInput}
                onChange={(e) => setDepositInput(e.target.value)}
                placeholder={
                  sourceDeposit !== undefined ? `${sourceDeposit}` : "Carry forward"
                }
                className="w-full px-3 py-2 rounded-xl border border-[#D9DED7] text-xs font-mono text-[#17251D] placeholder:text-slate-400 focus:outline-none focus:border-[#28513D]"
              />
            </div>

            <div>
              <label
                htmlFor="transfer-due-day"
                className="block text-[11px] font-semibold text-[#253449] mb-1"
              >
                Due Day (1–31)
              </label>
              <input
                id="transfer-due-day"
                type="number"
                min={1}
                max={31}
                value={dueDayInput}
                onChange={(e) => setDueDayInput(e.target.value)}
                placeholder={
                  sourceDueDay !== undefined ? `${sourceDueDay}` : "Carry forward"
                }
                className="w-full px-3 py-2 rounded-xl border border-[#D9DED7] text-xs font-mono text-[#17251D] placeholder:text-slate-400 focus:outline-none focus:border-[#28513D]"
              />
            </div>
          </div>

          <label className="flex items-start gap-2.5 p-3 rounded-xl border border-[#E5EBE7] bg-[#FBF9F3] cursor-pointer">
            <input
              type="checkbox"
              checked={updateCurrentMonthRent}
              onChange={(e) => setUpdateCurrentMonthRent(e.target.checked)}
              className="mt-0.5 accent-[#28513D]"
            />
            <div className="text-xs text-[#2F3D34] leading-relaxed">
              <span className="font-semibold text-[#17251D]">
                Recalculate current-month unpaid rent bill
              </span>
              <p className="text-[11px] text-[#5C6960]">
                {hasCustomFinancials
                  ? "Enabled: updates the amount on any existing unpaid rent bill for this month and re-links it to the new bed."
                  : "Unpaid current-month rent bills are always re-linked to the new bed. Check this only if you are changing rent/maintenance above."}
              </p>
            </div>
          </label>

          <div>
            <label
              htmlFor="transfer-remarks"
              className="block text-[11px] font-semibold text-[#253449] mb-1"
            >
              Transfer Remarks <span className="text-[#5C6960] font-normal">(Optional)</span>
            </label>
            <input
              id="transfer-remarks"
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g., Upgraded to single sharing"
              className="w-full px-3 py-2 rounded-xl border border-[#D9DED7] text-xs text-[#17251D] placeholder:text-slate-400 focus:outline-none focus:border-[#28513D]"
            />
          </div>
        </div>

        {/* Continuity Info Strip */}
        <div className="rounded-2xl border border-[#D9DED7] bg-[#F5F1E8]/70 p-3.5 flex items-start gap-2.5 text-[11.5px] text-[#4F5D54] leading-relaxed">
          <Info size={14} className="text-[#28513D] shrink-0 mt-0.5" />
          <p>
            Original check-in date (<code>allocatedAt</code>) is preserved, room
            occupancy counts update atomically, active deposit records carry
            forward, and <code>BED_TRANSFER</code> audit logs are created on both
            source and target beds.
          </p>
        </div>
      </form>
    </Modal>
  );
};

export default TransferBedModal;
