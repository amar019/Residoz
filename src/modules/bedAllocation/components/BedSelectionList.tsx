import React from "react";
import { BedDouble, User, Check } from "lucide-react";
import type { Bed } from "../../../types/roomBed.types";

interface BedSelectionListProps {
  roomNumber: string;
  sharingType: string;
  beds: Bed[];
  selectedBedId: string;
  onSelectBed: (bed: Bed) => void;
  getOccupantName: (bed: Bed) => string | null;
}

export const BedSelectionList: React.FC<BedSelectionListProps> = ({
  roomNumber,
  sharingType,
  beds,
  selectedBedId,
  onSelectBed,
  getOccupantName,
}) => {
  // By default, display AVAILABLE beds 1st at the top of the list, followed by OCCUPIED / other beds
  const sortedBeds = React.useMemo(() => {
    return [...beds].sort((a, b) => {
      // 1. Available beds always come first
      if (a.status === "AVAILABLE" && b.status !== "AVAILABLE") return -1;
      if (a.status !== "AVAILABLE" && b.status === "AVAILABLE") return 1;
      // 2. Alphanumeric secondary sort on bed number
      return (a.bedNumber || "").localeCompare(b.bedNumber || "", undefined, {
        numeric: true,
        sensitivity: "base",
      });
    });
  }, [beds]);

  return (
    <div className="flex flex-col justify-between h-full space-y-4">
      <div className="space-y-3">
        {/* Section Header */}
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            Beds in this room
          </h3>
          <span className="text-[11px] font-bold text-[#28513D]">
            {beds.filter((b) => b.status === "AVAILABLE").length} available of {beds.length}
          </span>
        </div>

        {/* List of Beds */}
        {beds.length === 0 ? (
          <div className="p-5 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] text-center text-xs text-slate-500">
            No beds configured in this room.
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
            {sortedBeds.map((bed) => {
              const isSelected = bed._id === selectedBedId;
              const isOccupied = bed.status === "OCCUPIED";
              const isAvailable = bed.status === "AVAILABLE";
              const occupantName = isOccupied ? getOccupantName(bed) : null;

              return (
                <button
                  key={bed._id}
                  type="button"
                  onClick={() => onSelectBed(bed)}
                  className={`w-full text-left p-3.5 rounded-2xl transition-all flex items-start justify-between gap-3 select-none cursor-pointer ${
                    isSelected
                      ? isOccupied
                        ? "bg-rose-50/80 border-2 border-rose-300 shadow-xs ring-2 ring-rose-200/50"
                        : "bg-[#EAF4EF]/70 border-2 border-[#28513D] shadow-xs ring-2 ring-[#28513D]/15"
                      : isAvailable
                      ? "bg-white border border-emerald-300/80 hover:bg-emerald-50/40 hover:border-emerald-500 shadow-2xs"
                      : isOccupied
                      ? "bg-white border border-rose-200/80 hover:bg-rose-50/50 hover:border-rose-300 shadow-2xs"
                      : "bg-slate-50 border border-slate-200 hover:bg-slate-100 opacity-70"
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    {/* Bed Icon Circle */}
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                        isSelected
                          ? isOccupied
                            ? "bg-rose-100 text-rose-700 border border-rose-200"
                            : "bg-[#28513D] text-white"
                          : isAvailable
                          ? "bg-[#EAF4EF] text-[#28513D]"
                          : isOccupied
                          ? "bg-rose-50 text-rose-600 border border-rose-100"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      <BedDouble size={18} />
                    </div>

                    {/* Bed details */}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-[#17251D] text-sm">
                          {bed.bedNumber}
                        </span>
                        {/* Status pill badge */}
                        {isSelected ? (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 shadow-2xs ${
                              isOccupied
                                ? "bg-rose-100 text-rose-700 border border-rose-200"
                                : "bg-[#28513D] text-white"
                            }`}
                          >
                            <Check size={10} strokeWidth={3} />
                            <span>Selected</span>
                          </span>
                        ) : isAvailable ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            Available
                          </span>
                        ) : isOccupied ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            Occupied
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-700">
                            {bed.status}
                          </span>
                        )}
                      </div>

                      {/* Assigned resident when occupied */}
                      {isOccupied && (
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-800 mt-1 truncate">
                          <User size={13} className="text-rose-500 shrink-0" />
                          <span className="truncate">{occupantName || "Resident Occupied"}</span>
                        </div>
                      )}

                      {/* Room & Sharing context */}
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Room {roomNumber} • {sharingType}
                      </p>
                    </div>
                  </div>

                  {/* Right side check or action hint */}
                  {isSelected && (
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 shadow-xs ${
                        isOccupied ? "bg-rose-200 text-rose-800" : "bg-[#28513D] text-white"
                      }`}
                    >
                      <Check size={14} strokeWidth={3} />
                    </div>
                  )}
                  {isAvailable && !isSelected && (
                    <span className="text-[10px] font-bold text-[#28513D] bg-[#EAF4EF] px-2 py-1 rounded-lg border border-[#D5E5DC] shrink-0">
                      Select
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Status Legend at Bottom (exact match to reference image) */}
      <div className="pt-3 border-t border-[#D9DED7]">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-slate-600">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0" />
            <span className="truncate">Available <span className="text-slate-400 text-[10px]">(Click)</span></span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#28513D] shrink-0" />
            <span className="truncate">Selected <span className="text-slate-400 text-[10px]">(Choice)</span></span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-200 border border-rose-300 shrink-0" />
            <span className="truncate">Occupied <span className="text-slate-400 text-[10px]">(Resident)</span></span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-400 shrink-0" />
            <span className="truncate">Inactive <span className="text-slate-400 text-[10px]">(Locked)</span></span>
          </div>
        </div>
      </div>
    </div>
  );
};
