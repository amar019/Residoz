import React from "react";
import { useNavigate } from "react-router-dom";
import {
  BedDouble,
  Building as PropertyIcon,
  Layers,
  DoorOpen,
  ArrowRight,
  CheckCircle2,
  MousePointerClick,
  UserMinus,
  ShieldCheck,
  ArrowUpRight,
  UserCheck,
  ArrowLeftRight,
  Loader2,
  LayoutGrid,
} from "lucide-react";
import type { Bed } from "../../../types/roomBed.types";
import { formatBedLabel } from "../../../types/roomBed.types";
import type { PgResidentUser } from "../../../types/management.types";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";

interface BedLocationDetails {
  propertyName: string;
  buildingName: string;
  floorName: string;
  roomNumber: string;
  roomType: string;
}

export interface OccupantDetails {
  name: string;
  mobile?: string;
  user?: PgResidentUser | null;
}

interface SelectedBedSummaryPanelProps {
  selectedBed: Bed | null;
  bedDetails: BedLocationDetails | null;
  occupantDetails?: OccupantDetails | null;
  onProceedToResident: () => void;
  onOpenReleaseModal: (bed: Bed) => void;
  onOpenTransferModal?: (bed: Bed) => void;
  isReleasing?: boolean;
}

const getOrdinalSuffix = (day?: number | string | null): string => {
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

const formatDate = (isoString?: string | null): string => {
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

export const SelectedBedSummaryPanel: React.FC<SelectedBedSummaryPanelProps> = ({
  selectedBed,
  bedDetails,
  occupantDetails,
  onProceedToResident,
  onOpenReleaseModal,
  onOpenTransferModal,
  isReleasing = false,
}) => {
  const navigate = useNavigate();

  const isAvailable = selectedBed?.status === "AVAILABLE";
  const isOccupied = selectedBed?.status === "OCCUPIED";

  // Financial terms resolution for occupied or available bed
  const rent =
    occupantDetails?.user?.currentAllocation?.bed?.rentAmount ??
    selectedBed?.allocation?.rentAmount ??
    selectedBed?.rentAmount;
  const deposit =
    occupantDetails?.user?.currentAllocation?.bed?.depositAmount ??
    selectedBed?.allocation?.depositAmount ??
    selectedBed?.depositAmount;
  const dueDay =
    occupantDetails?.user?.currentAllocation?.bed?.dueDayOfMonth ??
    selectedBed?.allocation?.dueDayOfMonth ??
    selectedBed?.dueDayOfMonth;
  const allocatedAt =
    occupantDetails?.user?.currentAllocation?.bed?.allocatedAt ??
    selectedBed?.allocation?.allocatedAt ??
    (selectedBed as any)?.allocatedAt;

  return (
    <div className="bg-white rounded-3xl border border-[#DCE4DE] shadow-2xs flex flex-col justify-between overflow-hidden h-full">
      {/* Top Header (Deep Forest Hero Band when Available Bed is Selected) */}
      <div>
        <div
          className={`px-5 py-4 flex items-center justify-between gap-3 ${
            isAvailable
              ? "bg-gradient-to-br from-[#1B3D2C] via-[#28513D] to-[#142F22] text-white"
              : "border-b border-[#E8EFEA] bg-[#F7FAF8]"
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                !selectedBed
                  ? "bg-white text-slate-400 border border-[#DCE4DE]"
                  : isAvailable
                  ? "bg-white/15 text-white border border-white/20"
                  : isOccupied
                  ? "bg-[#FAF0EF] text-[#8F3434] border border-[#E5C2BE]"
                  : "bg-[#E9ECEF] text-slate-600"
              }`}
            >
              <BedDouble size={20} />
            </div>
            <div className="min-w-0">
              <h3
                className={`text-base font-bold tracking-tight leading-none truncate ${
                  isAvailable ? "text-white" : "text-[#17251D]"
                }`}
              >
                {selectedBed ? formatBedLabel(selectedBed.bedNumber) : "Bed Details"}
              </h3>
              {selectedBed && bedDetails ? (
                <p
                  className={`text-xs font-medium mt-1 truncate ${
                    isAvailable ? "text-emerald-100/80" : "text-[#52635A]"
                  }`}
                >
                  Room {bedDetails.roomNumber}
                  {selectedBed.sectionName
                    ? ` • ${selectedBed.sectionName}`
                    : bedDetails.roomType
                      ? ` • ${bedDetails.roomType}`
                      : ""}
                </p>
              ) : (
                <p className="text-xs text-[#52635A] mt-1">No bed chosen yet</p>
              )}
            </div>
          </div>

          {/* Status Badge */}
          {selectedBed && (
            <span
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold border shrink-0 uppercase tracking-wide ${
                isAvailable
                  ? "bg-white/15 text-emerald-50 border-white/25"
                  : isOccupied
                  ? "bg-[#FDF2F2] text-[#9B2C2C] border-[#EBCACA]"
                  : "bg-[#E9ECEF] text-slate-700 border-slate-300"
              }`}
            >
              {selectedBed.status}
            </span>
          )}
        </div>

        {/* Body Content */}
        <div className="p-5 space-y-3.5">
          {selectedBed && bedDetails ? (
            <div className="space-y-3.5 animate-in fade-in duration-200">
              {/* 1. Hierarchy Location List */}
              <div className="space-y-2 bg-[#F3F6F4] p-3.5 rounded-2xl border border-[#DCE5DF]">
                {/* Property & Building */}
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#52635A] flex items-center gap-1.5 font-medium">
                    <PropertyIcon size={13} className="text-[#28513D]" />
                    <span>Property</span>
                  </span>
                  <span className="font-bold text-[#17251D] truncate max-w-[160px]">
                    {bedDetails.propertyName}
                  </span>
                </div>

                {/* Building & Floor */}
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#52635A] flex items-center gap-1.5 font-medium">
                    <Layers size={13} className="text-[#28513D]" />
                    <span>Floor & Building</span>
                  </span>
                  <span className="font-bold text-[#17251D] truncate max-w-[160px]">
                    {bedDetails.floorName} • {bedDetails.buildingName}
                  </span>
                </div>

                {/* Room */}
                <div className="flex items-center justify-between text-xs pt-1.5 border-t border-[#DDE5DF]">
                  <span className="text-[#52635A] flex items-center gap-1.5 font-medium">
                    <DoorOpen size={13} className="text-[#28513D]" />
                    <span>Room</span>
                  </span>
                  <span className="font-bold text-[#17251D]">
                    Room {bedDetails.roomNumber}
                  </span>
                </div>

                {/* Section (when bed belongs to a nested sharing section) */}
                {selectedBed.sectionName && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#52635A] flex items-center gap-1.5 font-medium">
                      <LayoutGrid size={13} className="text-[#28513D]" />
                      <span>Section</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#EAF4EF] border border-[#C3DCCD] text-[#1F4A34] font-bold text-[11px]">
                      {selectedBed.sectionName}
                    </span>
                  </div>
                )}

                {/* Bed */}
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#52635A] flex items-center gap-1.5 font-medium">
                    <BedDouble size={13} className="text-[#28513D]" />
                    <span>Bed</span>
                  </span>
                  <span className="font-black text-[#1F4A34] text-xs">
                    {formatBedLabel(selectedBed.bedNumber)}
                  </span>
                </div>
              </div>

              {/* 2. CONTEXT-AWARE: OCCUPIED BED DETAILS */}
              {isOccupied && (
                <div className="space-y-3">
                  {/* Assigned Resident Dossier */}
                  <div className="p-3.5 rounded-2xl bg-[#F3F6F4] border border-[#DCE5DF] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#52635A]">
                        Assigned Resident
                      </span>
                      {occupantDetails?.name && occupantDetails.name !== "Resident" && (
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              `/residents?search=${encodeURIComponent(
                                occupantDetails.name.split(" ")[0] || occupantDetails.name
                              )}`
                            )
                          }
                          className="text-[10.5px] text-[#28513D] hover:underline font-bold inline-flex items-center gap-0.5 cursor-pointer"
                          title="View in Resident Directory"
                        >
                          <span>Resident Profile</span>
                          <ArrowUpRight size={11} />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-white text-[#28513D] border border-[#DCE4DE] flex items-center justify-center font-bold text-xs shrink-0">
                        {occupantDetails?.name?.[0] || "R"}
                      </div>
                      <div className="min-w-0">
                        <span className="font-bold text-[#17251D] block text-xs truncate">
                          {occupantDetails?.name || "Resident Occupied"}
                        </span>
                        {occupantDetails?.mobile && (
                          <span className="font-mono text-[11px] text-[#52635A] block">
                            {formatPhoneDisplay(occupantDetails.mobile)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Financial Terms Details */}
                  <div className="p-3.5 rounded-2xl bg-[#F3F6F4] border border-[#DCE5DF] space-y-2">
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#52635A] block">
                      Agreement Financial Terms
                    </span>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-[10px] text-[#6B7D73] block">Monthly Rent</span>
                        <span className="font-bold text-[#1F4A34]">
                          {rent !== undefined && rent !== null
                            ? `₹${Number(rent).toLocaleString()} / mo`
                            : "—"}
                        </span>
                      </div>

                      <div>
                        <span className="text-[10px] text-[#6B7D73] block">Security Deposit</span>
                        <span className="font-semibold text-[#17251D]">
                          {deposit !== undefined && deposit !== null
                            ? `₹${Number(deposit).toLocaleString()}`
                            : "—"}
                        </span>
                      </div>

                      <div>
                        <span className="text-[10px] text-[#6B7D73] block">Rent Due Day</span>
                        <span className="font-semibold text-[#8A5A12]">
                          {dueDay !== undefined && dueDay !== null ? `${getOrdinalSuffix(Number(dueDay))} of month` : "—"}
                        </span>
                      </div>

                      <div>
                        <span className="text-[10px] text-[#6B7D73] block">Allocated Date</span>
                        <span className="font-semibold text-[#17251D]">
                          {allocatedAt ? formatDate(allocatedAt) : "—"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Deposit Audit Note */}
                  <div className="p-3 rounded-xl bg-[#FFF9ED] border border-[#EED6A1] text-[#7A4F10] text-[11px] leading-relaxed space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-[#7A4F10]">
                      <ShieldCheck size={14} className="text-[#A46A13] shrink-0" />
                      <span>Deposit Audit Preservation</span>
                    </div>
                    <p className="text-[10.5px] text-[#7A4F10]/90">
                      Releasing this bed resets its status to Available. Historical security deposit records are preserved for move-out checkout under <b>Finance &rarr; Security Deposits</b>.
                    </p>
                  </div>
                </div>
              )}

              {/* 3. CONTEXT-AWARE: AVAILABLE BED DETAILS */}
              {isAvailable && (
                <div className="space-y-3">
                  {/* Baseline Terms Card */}
                  <div className="p-3.5 bg-[#F3F6F4] rounded-2xl border border-[#DCE5DF] space-y-2">
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#52635A] block">
                      Room Baseline Terms
                    </span>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-[10px] text-[#6B7D73] block">Default Rent</span>
                        <span className="font-bold text-[#1F4A34]">
                          {selectedBed.rentAmount && selectedBed.rentAmount > 0
                            ? `₹${selectedBed.rentAmount.toLocaleString()} / mo`
                            : "Customizable"}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#6B7D73] block">Default Deposit</span>
                        <span className="font-semibold text-[#17251D]">
                          {selectedBed.depositAmount && selectedBed.depositAmount > 0
                            ? `₹${selectedBed.depositAmount.toLocaleString()}`
                            : "Customizable"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Next Step Callout Box */}
                  <div className="p-3.5 bg-[#EAF4EF] rounded-2xl border border-[#C3DCCD] text-[#1F4A34] space-y-1">
                    <div className="flex items-center gap-2 font-bold text-xs text-[#173A29]">
                      <CheckCircle2 size={15} className="text-[#28513D] shrink-0" />
                      <span>Ready for Assignment</span>
                    </div>
                    <p className="text-[11px] text-[#2F5943] leading-relaxed pl-5">
                      Click below to select a resident, confirm lease rent terms, and initialize automated monthly invoicing.
                    </p>
                  </div>
                </div>
              )}

              {/* 4. CONTEXT-AWARE: MAINTENANCE / RESERVED */}
              {!isAvailable && !isOccupied && (
                <div className="p-4 bg-[#F4F5F4] rounded-2xl border border-[#DFE2DF] text-slate-700 text-xs space-y-1">
                  <p className="font-bold">Bed Under {selectedBed.status}</p>
                  <p className="text-[11px] text-slate-500">
                    This bed is currently marked as {selectedBed.status}. Clear maintenance status in Rooms & Beds to make it available for resident allocation.
                  </p>
                </div>
              )}
            </div>
          ) : (
            /* Empty State */
            <div className="p-8 bg-[#F7FAF8] rounded-2xl border border-dashed border-[#C3D3C9] text-center space-y-3 my-2">
              <div className="w-12 h-12 rounded-2xl bg-white text-[#28513D] flex items-center justify-center mx-auto border border-[#DCE4DE]">
                <MousePointerClick size={22} />
              </div>
              <div>
                <p className="text-xs font-bold text-[#17251D]">Select a bed to view or manage</p>
                <p className="text-[11px] text-[#52635A] mt-1 max-w-[220px] mx-auto">
                  Click any available (green) bed to assign a resident, or any occupied bed to inspect terms and release.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Dynamic Context-Aware Action Button */}
      <div className="px-5 pb-5 pt-1">
        {isOccupied ? (
          <div className="space-y-2">
            {onOpenTransferModal && (
              <button
                type="button"
                onClick={() => onOpenTransferModal(selectedBed!)}
                className="w-full py-3 px-4 rounded-2xl text-xs font-bold bg-[#28513D] hover:bg-[#1B3B2B] text-white shadow-sm shadow-[#28513D]/20 flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <ArrowLeftRight size={15} />
                <span>Transfer Bed (Room / PG)</span>
              </button>
            )}
            <button
              type="button"
              disabled={isReleasing}
              onClick={() => onOpenReleaseModal(selectedBed!)}
              className="w-full py-3 px-4 rounded-2xl text-xs font-bold bg-white hover:bg-[#FDF2F2] text-[#9B2C2C] border border-[#E7BABA] flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isReleasing ? (
                <>
                  <Loader2 size={15} className="animate-spin text-[#9B2C2C]" />
                  <span>Checking Checkout...</span>
                </>
              ) : (
                <>
                  <UserMinus size={15} className="text-[#9B2C2C]" />
                  <span>Release Bed (End Allocation)</span>
                </>
              )}
            </button>
          </div>
        ) : isAvailable ? (
          <button
            type="button"
            onClick={onProceedToResident}
            className="w-full py-3 px-4 rounded-2xl text-xs font-bold bg-[#28513D] hover:bg-[#1B3B2B] text-white shadow-sm shadow-[#28513D]/25 flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <UserCheck size={15} />
            <span>Assign Bed to Resident</span>
          </button>
        ) : (
          <button
            type="button"
            disabled
            className="w-full py-3 px-4 rounded-2xl text-xs font-semibold bg-[#EEF1EF] text-slate-400 cursor-not-allowed flex items-center justify-center gap-2"
          >
            <span>Select a Bed</span>
            <ArrowRight size={15} />
          </button>
        )}
      </div>
    </div>
  );
};
