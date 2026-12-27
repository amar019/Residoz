import React, { useMemo, useState } from "react";
import { BedDouble, User, Check } from "lucide-react";
import type { Bed, RoomSection } from "../../../types/roomBed.types";
import { formatBedLabel } from "../../../types/roomBed.types";

interface BedSelectionListProps {
  roomNumber: string;
  sharingType: string;
  beds: Bed[];
  sections?: RoomSection[];
  selectedBedId: string;
  onSelectBed: (bed: Bed) => void;
  getOccupantName: (bed: Bed) => string | null;
}

export const BedSelectionList: React.FC<BedSelectionListProps> = ({
  roomNumber,
  sharingType,
  beds,
  sections = [],
  selectedBedId,
  onSelectBed,
  getOccupantName,
}) => {
  const [activeSectionFilter, setActiveSectionFilter] = useState<string>("ALL");

  const sortBeds = React.useCallback((list: Bed[]) => {
    return [...list].sort((a, b) => {
      if (a.status === "AVAILABLE" && b.status !== "AVAILABLE") return -1;
      if (a.status !== "AVAILABLE" && b.status === "AVAILABLE") return 1;
      return (a.bedNumber || "").localeCompare(b.bedNumber || "", undefined, {
        numeric: true,
        sensitivity: "base",
      });
    });
  }, []);

  const sortedBeds = useMemo(() => sortBeds(beds), [beds, sortBeds]);

  // Group beds by section when room has sections or beds carry sectionId/sectionName
  const sectionGroups = useMemo(() => {
    const hasExplicitSections = Array.isArray(sections) && sections.length > 0;
    const hasBedSectionInfo = beds.some((b) => Boolean(b.sectionId || b.sectionName));
    if (!hasExplicitSections && !hasBedSectionInfo) return null;

    const groups: Array<{ id: string; name: string; capacity?: number; beds: Bed[] }> = [];
    const matchedIds = new Set<string>();

    if (hasExplicitSections) {
      for (const sec of sections) {
        const secBeds = sortBeds(beds.filter((b) => b.sectionId === sec._id));
        secBeds.forEach((b) => matchedIds.add(b._id));
        groups.push({
          id: sec._id,
          name: sec.name,
          capacity: sec.totalBeds ?? sec.sharingCount,
          beds: secBeds,
        });
      }
    } else {
      const byName = new Map<string, { id: string; name: string; capacity?: number; beds: Bed[] }>();
      for (const bed of beds) {
        const key = bed.sectionId || bed.sectionName || "__unassigned__";
        if (!byName.has(key)) {
          byName.set(key, {
            id: key,
            name: bed.sectionName || "General",
            capacity: bed.sectionSharingCount ?? undefined,
            beds: [],
          });
        }
        byName.get(key)!.beds.push(bed);
        matchedIds.add(bed._id);
      }
      for (const g of byName.values()) {
        groups.push({ ...g, beds: sortBeds(g.beds) });
      }
    }

    const leftovers = sortBeds(beds.filter((b) => !matchedIds.has(b._id)));
    if (leftovers.length > 0) {
      groups.push({ id: "__unassigned__", name: "Unassigned", beds: leftovers });
    }
    return groups;
  }, [sections, beds, sortBeds]);

  // Reset invalid filter when room changes
  const effectiveFilter = useMemo(() => {
    if (!sectionGroups || activeSectionFilter === "ALL") return "ALL";
    return sectionGroups.some((g) => g.id === activeSectionFilter)
      ? activeSectionFilter
      : "ALL";
  }, [sectionGroups, activeSectionFilter]);

  const visibleGroups = useMemo(() => {
    if (!sectionGroups) return null;
    if (effectiveFilter === "ALL") return sectionGroups;
    return sectionGroups.filter((g) => g.id === effectiveFilter);
  }, [sectionGroups, effectiveFilter]);

  const totalAvailable = beds.filter((b) => b.status === "AVAILABLE").length;

  const renderBedRow = (bed: Bed, isGrouped: boolean) => {
    const isSelected = bed._id === selectedBedId;
    const isOccupied = bed.status === "OCCUPIED";
    const isAvailable = bed.status === "AVAILABLE";
    const occupantName = isOccupied ? getOccupantName(bed) : null;
    const bedLabel = formatBedLabel(bed.bedNumber);
    const rent = bed.rentAmount ?? bed.allocation?.rentAmount;

    return (
      <button
        key={bed._id}
        type="button"
        onClick={() => onSelectBed(bed)}
        className={`w-full text-left px-3 py-2.5 rounded-xl transition-all flex items-center justify-between gap-2.5 select-none cursor-pointer ${
          isSelected
            ? isOccupied
              ? "bg-[#FDF2F2] border border-[#C97B7B] ring-1 ring-[#C97B7B]/35 shadow-2xs"
              : "bg-[#EAF4EF] border border-[#28513D] ring-1 ring-[#28513D] shadow-2xs"
            : isAvailable
              ? "bg-white border border-[#DCE4DE] hover:bg-[#F8FBF9] hover:border-[#28513D]/55"
              : isOccupied
                ? "bg-white border border-[#DCE4DE] hover:bg-[#FCF7F6] hover:border-[#DFB8B5]"
                : "bg-[#F4F5F4] border border-[#DFE2DF] hover:bg-[#ECEEEC] opacity-80"
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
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
            <BedDouble size={15} />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-bold text-[#17251D] text-xs">{bedLabel}</span>
              {isSelected ? (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-bold flex items-center gap-0.5 ${
                    isOccupied
                      ? "bg-[#8F3434] text-white"
                      : "bg-[#28513D] text-white"
                  }`}
                >
                  <Check size={9} strokeWidth={3} />
                  <span>Selected</span>
                </span>
              ) : isAvailable ? (
                <span className="px-1.5 py-0.5 rounded-full text-[9.5px] font-bold bg-[#EAF4EF] text-[#1F4A34] border border-[#C3DCCD]">
                  Available
                </span>
              ) : isOccupied ? (
                <span className="px-1.5 py-0.5 rounded-full text-[9.5px] font-bold bg-[#FDF2F2] text-[#9B2C2C] border border-[#EBCACA]">
                  Occupied
                </span>
              ) : (
                <span className="px-1.5 py-0.5 rounded-full text-[9.5px] font-bold bg-[#E9ECEF] text-slate-600">
                  {bed.status}
                </span>
              )}
            </div>

            {isOccupied ? (
              <div className="flex items-center gap-1 text-[11px] font-medium text-[#7A2E2E] mt-0.5 truncate">
                <User size={11} className="text-[#B3605B] shrink-0" />
                <span className="truncate">{occupantName || "Resident Occupied"}</span>
              </div>
            ) : !isGrouped ? (
              <p className="text-[10.5px] text-[#52635A] mt-0.5 truncate">
                Room {roomNumber} • {bed.sectionName || sharingType}
              </p>
            ) : rent && rent > 0 ? (
              <p className="text-[10.5px] text-[#52635A] mt-0.5 font-medium">
                ₹{Number(rent).toLocaleString("en-IN")}/mo
              </p>
            ) : null}
          </div>
        </div>

        {/* Right Action Indicator */}
        {isSelected ? (
          <div
            className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
              isOccupied ? "bg-[#F6E3E1] text-[#8F3434]" : "bg-[#28513D] text-white"
            }`}
          >
            <Check size={12} strokeWidth={3} />
          </div>
        ) : isAvailable ? (
          <span className="text-[10px] font-bold text-[#1F4A34] bg-[#F3F6F4] px-2 py-1 rounded-lg border border-[#DCE4DE] shrink-0">
            Select
          </span>
        ) : null}
      </button>
    );
  };

  return (
    <div className="flex flex-col justify-between h-full space-y-3">
      <div className="space-y-3">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-[#17251D] uppercase tracking-wider">
            Beds in Room {roomNumber}
          </h3>
          <span className="text-[11px] font-bold text-[#1F4A34] bg-[#EAF4EF] px-2 py-0.5 rounded-full border border-[#C3DCCD] shrink-0">
            {totalAvailable}/{beds.length} free
          </span>
        </div>

        {/* Quick Section Filter Pills */}
        {sectionGroups && sectionGroups.length > 1 && (
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveSectionFilter("ALL")}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer border ${
                effectiveFilter === "ALL"
                  ? "bg-[#28513D] text-white border-[#28513D]"
                  : "bg-[#F3F6F4] text-[#52635A] border-[#DCE4DE] hover:border-[#28513D]/40"
              }`}
            >
              All ({beds.length})
            </button>
            {sectionGroups.map((group) => {
              const isActive = effectiveFilter === group.id;
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => setActiveSectionFilter(group.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer border ${
                    isActive
                      ? "bg-[#28513D] text-white border-[#28513D]"
                      : "bg-white text-[#17251D] border-[#DCE4DE] hover:border-[#28513D]/40"
                  }`}
                >
                  {group.name} ({group.beds.length})
                </button>
              );
            })}
          </div>
        )}

        {/* Beds List */}
        {beds.length === 0 ? (
          <div className="p-5 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] text-center text-xs text-slate-500">
            No beds configured in this room.
          </div>
        ) : visibleGroups ? (
          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1 custom-scrollbar">
            {visibleGroups.map((group) => {
              const availInGroup = group.beds.filter((b) => b.status === "AVAILABLE").length;
              return (
                <div
                  key={group.id}
                  className="rounded-2xl border border-[#DCE4DE] bg-[#F8FAF8] p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 px-1">
                    <span className="text-[11px] font-extrabold text-[#17251D] truncate">
                      {group.name}
                    </span>
                    <span className="text-[10px] font-semibold text-[#52635A] shrink-0">
                      {availInGroup} avail{group.capacity ? ` / ${group.capacity} cap` : ""}
                    </span>
                  </div>

                  {group.beds.length === 0 ? (
                    <p className="text-[11px] text-slate-400 px-1 py-1">
                      No beds created in this section yet.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {group.beds.map((bed) => renderBedRow(bed, true))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1 custom-scrollbar">
            {sortedBeds.map((bed) => renderBedRow(bed, false))}
          </div>
        )}
      </div>

      {/* Clean Untruncated Legend */}
      <div className="pt-3 border-t border-[#E8EFEA] flex items-center justify-between flex-wrap gap-x-3 gap-y-1.5 text-[11px] text-[#52635A] font-medium">
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="w-2.5 h-2.5 rounded-full bg-[#6BA384] shrink-0" />
          <span>Available</span>
        </div>
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="w-2.5 h-2.5 rounded-full bg-[#28513D] shrink-0" />
          <span>Selected</span>
        </div>
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="w-2.5 h-2.5 rounded-full bg-[#E5C2BE] border border-[#C97B7B]/60 shrink-0" />
          <span>Occupied</span>
        </div>
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="w-2.5 h-2.5 rounded-full bg-[#94A3B8] shrink-0" />
          <span>Inactive</span>
        </div>
      </div>
    </div>
  );
};
