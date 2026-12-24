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
                        ? "bg-[#FDF2F2] border border-[#C97B7B] ring-1 ring-[#C97B7B]/40 shadow-2xs"
                        : "bg-[#EAF4EF] border border-[#28513D] ring-1 ring-[#28513D] shadow-2xs"
                      : isAvailable
                      ? "bg-white border border-[#DCE4DE] hover:bg-[#F8FBF9] hover:border-[#28513D]/55"
                      : isOccupied
                      ? "bg-white border border-[#DCE4DE] hover:bg-[#FCF7F6] hover:border-[#DFB8B5]"
                      : "bg-[#F4F5F4] border border-[#DFE2DF] hover:bg-[#ECEEEC] opacity-75"
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    {/* Bed Icon Circle */}
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                        isSelected
                          ? isOccupied
                            ? "bg-[#F6E3E1] text-[#8F3434] border border-[#E5C2BE]"
                            : "bg-[#28513D] text-white"
                          : isAvailable
                          ? "bg-[#EAF4EF] text-[#28513D]"
                          : isOccupied
                          ? "bg-[#FAF0EF] text-[#9B2C2C] border border-[#EBCACA]"
                          : "bg-slate-200/70 text-slate-500"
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
                                ? "bg-[#8F3434] text-white"
                                : "bg-[#28513D] text-white"
                            }`}
                          >
                            <Check size={10} strokeWidth={3} />
                            <span>Selected</span>
                          </span>
                        ) : isAvailable ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EAF4EF] text-[#1F4A34] border border-[#C3DCCD]">
                            Available
                          </span>
                        ) : isOccupied ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FDF2F2] text-[#9B2C2C] border border-[#EBCACA]">
                            Occupied
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E9ECEF] text-slate-600">
                            {bed.status}
                          </span>
                        )}
                      </div>

                      {/* Assigned resident when occupied */}
                      {isOccupied && (
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#7A2E2E] mt-1 truncate">
                          <User size={13} className="text-[#B3605B] shrink-0" />
                          <span className="truncate">{occupantName || "Resident Occupied"}</span>
                        </div>
                      )}

                      {/* Room & Sharing context */}
                      <p className="text-[11px] text-[#52635A] mt-0.5">
                        Room {roomNumber} • {sharingType}
                      </p>
                    </div>
                  </div>

                  {/* Right side check or action hint */}
                  {isSelected && (
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 shadow-2xs ${
                        isOccupied ? "bg-[#F6E3E1] text-[#8F3434]" : "bg-[#28513D] text-white"
                      }`}
                    >
                      <Check size={14} strokeWidth={3} />
                    </div>
                  )}
                  {isAvailable && !isSelected && (
                    <span className="text-[10px] font-bold text-[#1F4A34] bg-[#F3F6F4] px-2 py-1 rounded-lg border border-[#DCE4DE] shrink-0">
                      Select
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Status Legend at Bottom */}
      <div className="pt-3 border-t border-[#E8EFEA]">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-[#52635A]">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#69A383] shrink-0" />
            <span className="truncate">Available <span className="text-slate-400 text-[10px]">(Click)</span></span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#28513D] shrink-0" />
            <span className="truncate">Selected <span className="text-slate-400 text-[10px]">(Choice)</span></span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#E5C2BE] border border-[#C97B7B]/60 shrink-0" />
            <span className="truncate">Occupied <span className="text-slate-400 text-[10px]">(Resident)</span></span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#94A3B8] shrink-0" />
            <span className="truncate">Inactive <span className="text-slate-400 text-[10px]">(Locked)</span></span>
          </div>
        </div>
      </div>
    </div>
  );
};
