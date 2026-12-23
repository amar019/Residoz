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
} from "lucide-react";
import type { Bed } from "../../../types/roomBed.types";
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
    <div className="bg-[#F5F1E8] rounded-3xl border border-[#D9DED7] p-5 shadow-xs flex flex-col justify-between space-y-5 h-full">
      {/* Top Header */}
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-3.5 border-b border-[#D9DED7]">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-sm shadow-2xs transition-colors shrink-0 ${
                !selectedBed
                  ? "bg-white text-slate-400 border border-[#D9DED7]"
                  : isAvailable
                  ? "bg-[#28513D] text-white"
                  : isOccupied
                  ? "bg-rose-100 text-rose-700 border border-rose-200"
                  : "bg-slate-200 text-slate-600"
              }`}
            >
              <BedDouble size={22} />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#17251D] tracking-tight leading-none">
                {selectedBed ? `Bed ${selectedBed.bedNumber}` : "Bed Details"}
              </h3>
              {selectedBed && bedDetails ? (
                <p className="text-xs text-slate-500 font-medium mt-1 truncate">
                  Room {bedDetails.roomNumber}
                  {bedDetails.roomType ? ` • ${bedDetails.roomType}` : ""}
                </p>
              ) : (
                <p className="text-xs text-slate-500 mt-1">No bed chosen yet</p>
              )}
            </div>
          </div>

          {/* Status Badge */}
          {selectedBed && (
            <span
              className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold border shrink-0 ${
                isAvailable
                  ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                  : isOccupied
                  ? "bg-rose-100 text-rose-800 border-rose-200"
                  : "bg-slate-100 text-slate-700 border-slate-200"
              }`}
            >
              {selectedBed.status}
            </span>
          )}
        </div>

        {/* Selected Bed Details or Empty State */}
        {selectedBed && bedDetails ? (
          <div className="space-y-3.5 animate-in fade-in duration-200">
            {/* 1. Hierarchy Location List */}
            <div className="space-y-2 bg-white p-3.5 rounded-2xl border border-[#D9DED7]">
              {/* Property & Building */}
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 flex items-center gap-1.5 font-medium">
                  <PropertyIcon size={13} className="text-[#28513D]" />
                  <span>Property</span>
                </span>
                <span className="font-bold text-[#17251D] truncate max-w-[160px]">
                  {bedDetails.propertyName}
                </span>
              </div>

              {/* Building & Floor */}
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500 flex items-center gap-1.5 font-medium">
                  <Layers size={13} className="text-[#28513D]" />
                  <span>Floor & Building</span>
                </span>
                <span className="font-bold text-[#17251D] truncate max-w-[160px]">
                  {bedDetails.floorName} • {bedDetails.buildingName}
                </span>
              </div>

              {/* Room & Bed */}
              <div className="flex items-center justify-between text-xs pt-1 border-t border-[#F5F1E8]">
                <span className="text-slate-500 flex items-center gap-1.5 font-medium">
                  <DoorOpen size={13} className="text-[#28513D]" />
                  <span>Room & Bed</span>
                </span>
                <span className="font-black text-[#28513D] text-xs truncate max-w-[160px]">
                  Room {bedDetails.roomNumber} • Bed {selectedBed.bedNumber}
                </span>
              </div>
            </div>

            {/* 2. CONTEXT-AWARE: OCCUPIED BED DETAILS */}
            {isOccupied && (
              <div className="space-y-3">
                {/* Assigned Resident Dossier */}
                <div className="p-3.5 rounded-2xl bg-white border border-[#D9DED7] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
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
                    <div className="w-9 h-9 rounded-xl bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7] flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                      {occupantDetails?.name?.[0] || "R"}
                    </div>
                    <div className="min-w-0">
                      <span className="font-bold text-slate-900 block text-xs truncate">
                        {occupantDetails?.name || "Resident Occupied"}
                      </span>
                      {occupantDetails?.mobile && (
                        <span className="font-mono text-[11px] text-slate-500 block">
                          {formatPhoneDisplay(occupantDetails.mobile)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Financial Terms Details */}
                <div className="p-3.5 rounded-2xl bg-white border border-[#D9DED7] space-y-2">
                  <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 block">
                    Agreement Financial Terms
                  </span>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Monthly Rent</span>
                      <span className="font-bold text-emerald-700">
                        {rent !== undefined && rent !== null
                          ? `₹${Number(rent).toLocaleString()} / mo`
                          : "—"}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 block">Security Deposit</span>
                      <span className="font-semibold text-slate-800">
                        {deposit !== undefined && deposit !== null
                          ? `₹${Number(deposit).toLocaleString()}`
                          : "—"}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 block">Rent Due Day</span>
                      <span className="font-semibold text-amber-800">
                        {dueDay !== undefined && dueDay !== null ? `${getOrdinalSuffix(Number(dueDay))} of month` : "—"}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 block">Allocated Date</span>
                      <span className="font-semibold text-slate-700">
                        {allocatedAt ? formatDate(allocatedAt) : "—"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Deposit Audit Note */}
                <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200/90 text-amber-950 text-[11px] leading-relaxed space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-amber-900">
                    <ShieldCheck size={14} className="text-amber-700 shrink-0" />
                    <span>Deposit Audit Preservation</span>
                  </div>
                  <p className="text-[10.5px] text-amber-800/90">
                    Releasing this bed resets its status to Available. Historical security deposit records are preserved for move-out checkout under <b>Finance &rarr; Security Deposits</b>.
                  </p>
                </div>
              </div>
            )}

            {/* 3. CONTEXT-AWARE: AVAILABLE BED DETAILS */}
            {isAvailable && (
              <div className="space-y-3">
                {/* Baseline Terms Card */}
                <div className="p-3.5 bg-white rounded-2xl border border-[#D9DED7] space-y-2">
                  <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 block">
                    Room Baseline Terms
                  </span>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Default Rent</span>
                      <span className="font-bold text-emerald-800">
                        {selectedBed.rentAmount && selectedBed.rentAmount > 0
                          ? `₹${selectedBed.rentAmount.toLocaleString()} / mo`
                          : "Customizable"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Default Deposit</span>
                      <span className="font-semibold text-slate-800">
                        {selectedBed.depositAmount && selectedBed.depositAmount > 0
                          ? `₹${selectedBed.depositAmount.toLocaleString()}`
                          : "Customizable"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Next Step Callout Box */}
                <div className="p-3.5 bg-emerald-50/80 rounded-2xl border border-emerald-200/90 text-emerald-950 space-y-1 shadow-2xs">
                  <div className="flex items-center gap-2 font-bold text-xs text-emerald-900">
                    <CheckCircle2 size={15} className="text-emerald-700 shrink-0" />
                    <span>Ready for Assignment</span>
                  </div>
                  <p className="text-[11px] text-emerald-800/90 leading-relaxed pl-5">
                    Click below to select a resident, confirm lease rent terms, and initialize automated monthly invoicing.
                  </p>
                </div>
              </div>
            )}

            {/* 4. CONTEXT-AWARE: MAINTENANCE / RESERVED */}
            {!isAvailable && !isOccupied && (
              <div className="p-4 bg-slate-100 rounded-2xl border border-slate-200 text-slate-700 text-xs space-y-1">
                <p className="font-bold">Bed Under {selectedBed.status}</p>
                <p className="text-[11px] text-slate-500">
                  This bed is currently marked as {selectedBed.status}. Clear maintenance status in Rooms & Beds to make it available for resident allocation.
                </p>
              </div>
            )}
          </div>
        ) : (
          /* Empty State */
          <div className="p-8 bg-white rounded-2xl border border-dashed border-[#D6CEBF] text-center space-y-3 my-4">
            <div className="w-12 h-12 rounded-2xl bg-[#F5F1E8] text-slate-400 flex items-center justify-center mx-auto border border-[#D9DED7]">
              <MousePointerClick size={22} className="text-[#28513D]" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-700">Select a bed to view or manage</p>
              <p className="text-[11px] text-slate-400 mt-1 max-w-[220px] mx-auto">
                Click any available (green) bed to assign a resident, or any occupied (red) bed to inspect terms and release.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Dynamic Context-Aware Action Button */}
      <div className="pt-2">
        {isOccupied ? (
          <div className="space-y-2">
            {onOpenTransferModal && (
              <button
                type="button"
                onClick={() => onOpenTransferModal(selectedBed!)}
                className="w-full py-3 px-4 rounded-2xl text-xs font-bold bg-[#28513D] hover:bg-[#19382A] text-white shadow-md shadow-[#28513D]/20 flex items-center justify-center gap-2 transition-all cursor-pointer hover:scale-[1.01] active:scale-[0.99]"
              >
                <ArrowLeftRight size={15} />
                <span>Transfer Bed (Room / PG)</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenReleaseModal(selectedBed!)}
              className="w-full py-3 px-4 rounded-2xl text-xs font-bold bg-rose-50 hover:bg-rose-100 active:bg-rose-200 text-rose-700 border border-rose-300 shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer hover:scale-[1.01] active:scale-[0.99]"
            >
              <UserMinus size={15} className="text-rose-600" />
              <span>Release Bed (End Allocation)</span>
            </button>
          </div>
        ) : isAvailable ? (
          <button
            type="button"
            onClick={onProceedToResident}
            className="w-full py-3 px-4 rounded-2xl text-xs font-bold bg-[#28513D] hover:bg-[#19382A] active:bg-[#19382A] text-white shadow-md shadow-[#28513D]/25 flex items-center justify-center gap-2 transition-all cursor-pointer hover:scale-[1.01] active:scale-[0.99]"
          >
            <UserCheck size={15} />
            <span>Assign Bed to Resident</span>
          </button>
        ) : (
          <button
            type="button"
            disabled
            className="w-full py-3 px-4 rounded-2xl text-xs font-semibold bg-slate-200 text-slate-400 shadow-none cursor-not-allowed opacity-70 flex items-center justify-center gap-2"
          >
            <span>Select a Bed</span>
            <ArrowRight size={15} />
          </button>
        )}
      </div>
    </div>
  );
};
