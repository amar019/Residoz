import React, { useState, useRef, useEffect } from "react";
import {
  DoorClosed,
  BedDouble,
  Plus,
  MoreVertical,
  AlertTriangle,
  Edit,
  Trash2,
  History,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import type { Room, Bed, Floor } from "../../../types/roomBed.types";
import {
  formatBedLabel,
  getEffectiveRoomSharingLabel,
} from "../../../types/roomBed.types";

interface RoomCardProps {
  room: Room;
  floorTitle?: string;
  floorNumber?: number;
  beds: Bed[];
  floors?: Floor[];
  getBedOccupantName: (bed: Bed) => string | null;
  onAllocateBed: (bed: Bed) => void;
  onSelectBed?: (bed: Bed, room: Room) => void;
  onReleaseBed: (bed: Bed) => void;
  onTransferBed?: (bed: Bed) => void;
  onUpdateBedStatus: (bed: Bed) => void;
  onEditBed?: (bed: Bed) => void;
  onDeleteBed?: (bed: Bed) => void;
  onAddBed: (room: Room, sectionId?: string) => void;
  onUpdateRoomStatus: (room: Room) => void;
  onEditRoom: (room: Room) => void;
  onDeleteRoom: (room: Room) => void;
  onViewHistory: (room: Room) => void;
  onQuickMoveFloor?: (room: Room, floorId: string, floorName: string) => void;
}

// Uniform compact tile grid so 1, 2, 3, 4, or 5+ beds ALWAYS keep the exact same small card size
const UNIFORM_BED_GRID_CLASS =
  "grid gap-2.5 [grid-template-columns:repeat(auto-fill,minmax(148px,176px))]";
const SECTION_BED_FLEX_CLASS = "flex flex-wrap gap-2.5";
const UNIFORM_TILE_WIDTH_CLASS = "w-[152px] sm:w-[168px]";
const UNIFORM_TILE_HEIGHT_CLASS = "h-[108px]";

export const RoomCard: React.FC<RoomCardProps> = ({
  room,
  floorTitle,
  floorNumber,
  beds,
  floors = [],
  getBedOccupantName,
  onAllocateBed,
  onSelectBed,
  onUpdateBedStatus,
  onEditBed,
  onDeleteBed,
  onAddBed,
  onUpdateRoomStatus,
  onEditRoom,
  onDeleteRoom,
  onViewHistory,
  onQuickMoveFloor,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [openBedMenuId, setOpenBedMenuId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const bedMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen && !openBedMenuId) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (menuOpen && menuRef.current && !menuRef.current.contains(target)) {
        setMenuOpen(false);
      }
      if (openBedMenuId && bedMenuRef.current && !bedMenuRef.current.contains(target)) {
        setOpenBedMenuId(null);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setOpenBedMenuId(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [menuOpen, openBedMenuId]);

  const sections = Array.isArray(room.sections) ? room.sections : [];
  const hasSections = sections.length > 0;

  // Occupancy & capacity metrics
  // For non-sectioned rooms, fall back to Math.max(totalBeds, sharingCount) so legacy rooms
  // whose API totalBeds reflects created bed count (e.g. Triple Sharing with 1 bed -> totalBeds: 1, sharingCount: 3)
  // still show the real remaining capacity and the "+ Add Bed" card.
  const totalCapacity = hasSections
    ? (room.totalBeds ??
      sections.reduce((sum, s) => sum + (s.totalBeds ?? s.sharingCount ?? 0), 0))
    : Math.max(room.totalBeds ?? 0, room.sharingCount ?? 0, 1);
  const createdBedsCount = room.createdBeds ?? beds.length;
  const isRoomFull = createdBedsCount >= totalCapacity;
  const occupiedCount =
    room.occupiedBeds ?? beds.filter((b) => b.status === "OCCUPIED").length;
  const hasOccupiedBeds = occupiedCount > 0;
  const displayDenominator = Math.max(totalCapacity, beds.length, 1);
  const isAllOccupied =
    beds.length > 0 && occupiedCount >= displayDenominator;

  // Sort beds strictly ascending numerically (e.g. 1, 2, 3, 4, 10)
  const sortBeds = (list: Bed[]) =>
    [...list].sort((a, b) => {
      const aStr = (a.bedNumber || "").trim();
      const bStr = (b.bedNumber || "").trim();
      const aNumMatch = aStr.match(/\d+/);
      const bNumMatch = bStr.match(/\d+/);
      if (aNumMatch && bNumMatch) {
        const aNum = parseInt(aNumMatch[0], 10);
        const bNum = parseInt(bNumMatch[0], 10);
        if (aNum !== bNum) return aNum - bNum;
      }
      return aStr.localeCompare(bStr, undefined, {
        numeric: true,
        sensitivity: "base",
      });
    });

  // Sharing label pill
  const sharingLabel = hasSections
    ? `Mixed (${sections.length} Sections)`
    : getEffectiveRoomSharingLabel(room, beds);

  // Optional floor mismatch check (kept non-intrusive)
  const currentFloorNum =
    floorNumber ??
    (typeof room.floorId === "object" ? room.floorId?.floorNumber : undefined);
  const roomNumMatch = room.roomNumber.match(/^(\d)/);
  const leadingDigit = roomNumMatch ? parseInt(roomNumMatch[1], 10) : null;
  const suggestedFloor =
    leadingDigit !== null &&
      currentFloorNum !== undefined &&
      leadingDigit !== currentFloorNum
      ? floors.find((f) => {
        const bId =
          typeof f.buildingId === "object" ? f.buildingId._id : f.buildingId;
        const roomBldgId =
          typeof room.buildingId === "object"
            ? room.buildingId._id
            : room.buildingId;
        return (
          (!roomBldgId || bId === roomBldgId) && f.floorNumber === leadingDigit
        );
      })
      : null;

  // Option 2: Available bed -> open AssignResidentModal directly (1 click); others -> BedDetailsModal
  const handleTileClick = (bed: Bed) => {
    if (bed.status === "AVAILABLE") {
      onAllocateBed(bed);
    } else if (onSelectBed) {
      onSelectBed(bed, room);
    }
  };

  const renderBedTile = (bed: Bed) => {
    const isOccupied = bed.status === "OCCUPIED";
    const isAvailable = bed.status === "AVAILABLE";
    const isMaintenance = bed.status === "MAINTENANCE";
    const bedLabel = formatBedLabel(bed.bedNumber);
    const isMenuOpen = openBedMenuId === bed._id;

    const occupantName = isOccupied
      ? getBedOccupantName?.(bed) ||
      bed.residentFullName ||
      bed.residentName ||
      (typeof bed.allocatedTo === "object"
        ? bed.allocatedTo?.fullName
        : null) ||
      "Occupied Resident"
      : "";

    const tileButton = isAvailable ? (
      <button
        type="button"
        onClick={() => handleTileClick(bed)}
        title={`Assign resident to ${bedLabel}`}
        className={`group/tile w-full ${UNIFORM_TILE_HEIGHT_CLASS} rounded-xl border border-[#BFE3CB] bg-[#F1FAF4] hover:bg-[#E5F6EB] hover:border-[#28513D]/60 px-3 py-2.5 flex flex-col items-center justify-center gap-1.5 text-center transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#28513D]/35`}
      >
        <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#17251D] max-w-full pr-3">
          <BedDouble size={13} className="text-[#1F6A43] shrink-0" />
          <span className="truncate">{bedLabel}</span>
        </span>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#DCF2E3] text-[#1F6A43] text-[10px] font-bold leading-none">
          <span className="w-1.5 h-1.5 rounded-full bg-[#15803D]" />
          <span>Available</span>
        </span>
      </button>
    ) : isOccupied ? (
      <button
        type="button"
        onClick={() => handleTileClick(bed)}
        title={`View ${occupantName} details & actions`}
        className={`group/tile w-full ${UNIFORM_TILE_HEIGHT_CLASS} rounded-xl border border-[#F1CACA] bg-[#FDF2F2] hover:bg-[#FCEAEA] hover:border-[#DFA0A0] px-3 py-2.5 flex flex-col items-center justify-center gap-1 text-center transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B42318]/25`}
      >
        <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#17251D] max-w-full pr-3">
          <BedDouble size={13} className="text-[#1F6A43] shrink-0" />
          <span className="truncate">{bedLabel}</span>
        </span>
        <span className="text-[11.5px] font-medium text-[#2A332E] truncate max-w-full">
          {occupantName}
        </span>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FADADA] text-[#B42318] text-[10px] font-bold leading-none">
          <span className="w-1.5 h-1.5 rounded-full bg-[#D92D20]" />
          <span>Occupied</span>
        </span>
      </button>
    ) : isMaintenance ? (
      <button
        type="button"
        onClick={() => handleTileClick(bed)}
        title="Bed under maintenance — click to manage"
        className={`group/tile w-full ${UNIFORM_TILE_HEIGHT_CLASS} rounded-xl border border-[#F5DDA0] bg-[#FFFBEB] hover:bg-[#FEF3C7] hover:border-[#D9A73E] px-3 py-2.5 flex flex-col items-center justify-center gap-1 text-center transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/40`}
      >
        <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#17251D] max-w-full pr-3">
          <BedDouble size={13} className="text-[#9A6700] shrink-0" />
          <span className="truncate">{bedLabel}</span>
        </span>
        <span className="text-[10.5px] font-medium text-[#7A5200] truncate max-w-full">
          {bed.remarks || "Unavailable"}
        </span>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FCEAB3] text-[#9A6700] text-[10px] font-bold leading-none">
          <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]" />
          <span>Maintenance</span>
        </span>
      </button>
    ) : (
      <button
        type="button"
        onClick={() => handleTileClick(bed)}
        title="Reserved bed — click to manage"
        className={`group/tile w-full ${UNIFORM_TILE_HEIGHT_CLASS} rounded-xl border border-[#DDD6FE] bg-[#F5F3FF] hover:bg-[#ECE8FF] hover:border-[#A78BFA] px-3 py-2.5 flex flex-col items-center justify-center gap-1 text-center transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/40`}
      >
        <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#17251D] max-w-full pr-3">
          <BedDouble size={13} className="text-[#5B3CC4] shrink-0" />
          <span className="truncate">{bedLabel}</span>
        </span>
        <span className="text-[10.5px] font-medium text-[#4C2FA8] truncate max-w-full">
          {bed.remarks || "Held"}
        </span>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E5DFFE] text-[#5B3CC4] text-[10px] font-bold leading-none">
          <span className="w-1.5 h-1.5 rounded-full bg-[#6D28D9]" />
          <span>{bed.status}</span>
        </span>
      </button>
    );

    return (
      <div
        key={bed._id}
        ref={isMenuOpen ? bedMenuRef : undefined}
        className={`relative ${UNIFORM_TILE_WIDTH_CLASS} shrink-0 ${isMenuOpen ? "z-30" : ""}`}
      >
        {tileButton}

        {/* Quick ⋮ Actions Menu on Bed Tile */}
        <button
          type="button"
          aria-label={`${bedLabel} actions`}
          aria-haspopup="menu"
          aria-expanded={isMenuOpen}
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen(false);
            setOpenBedMenuId((prev) => (prev === bed._id ? null : bed._id));
          }}
          className={`absolute top-1.5 right-1.5 w-6 h-6 rounded-md flex items-center justify-center transition cursor-pointer ${
            isMenuOpen
              ? "bg-black/10 text-[#17251D]"
              : "text-[#5C6B62]/75 hover:bg-black/5 hover:text-[#17251D]"
          }`}
        >
          <MoreVertical size={13} />
        </button>

        {isMenuOpen && (
          <div
            role="menu"
            onClick={(e) => e.stopPropagation()}
            className="absolute right-1 top-8 w-40 bg-white rounded-xl border border-[#D9DED7] shadow-lg shadow-slate-900/12 py-1 z-40 animate-in fade-in zoom-in-95 duration-100"
          >
            {onEditBed && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpenBedMenuId(null);
                  onEditBed(bed);
                }}
                className="w-full px-3 py-1.5 text-left text-xs font-medium text-[#17251D] hover:bg-[#F5F1E8] flex items-center gap-2 transition cursor-pointer"
              >
                <Edit size={12} className="text-[#5C6B62]" />
                <span>Edit Bed</span>
              </button>
            )}

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpenBedMenuId(null);
                onUpdateBedStatus(bed);
              }}
              className="w-full px-3 py-1.5 text-left text-xs font-medium text-[#17251D] hover:bg-[#F5F1E8] flex items-center gap-2 transition cursor-pointer"
            >
              <SlidersHorizontal size={12} className="text-[#5C6B62]" />
              <span>Change Status</span>
            </button>

            {onDeleteBed && !isOccupied && (
              <>
                <div className="my-1 border-t border-[#EEF2EE]" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpenBedMenuId(null);
                    onDeleteBed(bed);
                  }}
                  className="w-full px-3 py-1.5 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2 transition cursor-pointer"
                >
                  <Trash2 size={12} />
                  <span>Delete Bed</span>
                </button>
              </>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderAddBedSlotTile = (sectionId?: string) => (
    <div
      key={`add-slot-${sectionId || "flat"}`}
      onClick={() => onAddBed(room, sectionId)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onAddBed(room, sectionId);
        }
      }}
      className={`${UNIFORM_TILE_WIDTH_CLASS} ${UNIFORM_TILE_HEIGHT_CLASS} rounded-xl border-2 border-dashed border-[#D4B98C] hover:border-[#B08A52] bg-[#FBF6EE] hover:bg-[#F5ECDD] px-2.5 py-2 flex flex-col items-center justify-center gap-1 text-center transition-all duration-150 cursor-pointer shrink-0 group/add`}
    >
      {/* Bed-plus icon (Warm Brass) */}
      <div className="relative flex items-center justify-center text-[#B08A52] group-hover/add:scale-105 transition-transform">
        <BedDouble size={20} strokeWidth={2} />
        <span className="absolute -right-2 -bottom-0.5 w-3.5 h-3.5 rounded-full bg-[#B08A52] text-white flex items-center justify-center ring-2 ring-[#FBF6EE] group-hover/add:ring-[#F5ECDD]">
          <Plus size={9} strokeWidth={3} />
        </span>
      </div>

      <div className="space-y-0.5">
        <p className="text-[11px] font-extrabold text-[#17251D] leading-tight">
          Add Bed
        </p>
        <p className="text-[9px] text-[#5C6B62] leading-tight">
          Create a new bed in this room
        </p>
      </div>

      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#846431] group-hover/add:bg-[#6E5227] text-white text-[9.5px] font-bold leading-none shadow-2xs transition-colors">
        <Plus size={9} strokeWidth={3} />
        <span>Add Bed</span>
      </span>
    </div>
  );

  return (
    <section
      aria-label={`Room ${room.roomNumber}`}
      className="bg-white rounded-2xl border border-[#DFE6E1] shadow-[0_1px_2px_rgba(23,37,29,0.03)] px-4 py-3.5 space-y-3"
    >
      {/* Compact Room Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
          <div className="w-8 h-8 rounded-lg bg-[#1E6042] text-white flex items-center justify-center shrink-0 shadow-2xs">
            <DoorClosed size={15} />
          </div>

          <h3 className="text-[15px] font-extrabold text-[#17251D] tracking-tight leading-none">
            Room {room.roomNumber}
          </h3>

          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E5F6EC] text-[#1F6A43] text-[11px] font-bold">
            <Users size={11} className="shrink-0" />
            <span>{sharingLabel}</span>
          </span>

          {room.status !== "ACTIVE" && (
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${room.status === "MAINTENANCE"
                ? "bg-[#FFFBEB] text-[#9A6700] border-[#F5DDA0]"
                : "bg-[#FDF2F2] text-[#B42318] border-[#F1CACA]"
                }`}
            >
              {room.status}
            </span>
          )}

          {suggestedFloor && onQuickMoveFloor && (
            <button
              type="button"
              onClick={() =>
                onQuickMoveFloor(room, suggestedFloor._id, suggestedFloor.name)
              }
              title={`Room ${room.roomNumber} starts with ${leadingDigit} — click to move to ${suggestedFloor.name}`}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-[10px] font-bold transition cursor-pointer"
            >
              <AlertTriangle size={10} />
              <span>Move to {suggestedFloor.name}</span>
            </button>
          )}
        </div>

        {/* Right: Occupancy Counter + Three-Dot Menu */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span
            title={
              floorTitle
                ? `${floorTitle} • ${occupiedCount} occupied out of ${displayDenominator} capacity`
                : `${occupiedCount} occupied out of ${displayDenominator} capacity`
            }
            className={`px-2.5 py-1 rounded-full text-xs font-extrabold tabular-nums leading-none ${isAllOccupied
              ? "bg-[#FDECEC] text-[#B42318]"
              : occupiedCount > 0
                ? "bg-[#E5F6EC] text-[#1F6A43]"
                : "bg-[#F1F4F2] text-[#5C6B62]"
              }`}
          >
            {occupiedCount}/{displayDenominator}
          </span>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              aria-label={`Room ${room.roomNumber} actions`}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
              className="w-8 h-8 rounded-lg hover:bg-[#F2F6F3] text-[#5C6B62] hover:text-[#17251D] flex items-center justify-center transition cursor-pointer"
            >
              <MoreVertical size={17} />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full mt-1 w-44 bg-white rounded-xl border border-[#D9DED7] shadow-lg shadow-slate-900/10 py-1.5 z-40 animate-in fade-in zoom-in-95 duration-100"
              >
                <button
                  type="button"
                  role="menuitem"
                  disabled={isRoomFull}
                  onClick={() => {
                    setMenuOpen(false);
                    onAddBed(room);
                  }}
                  className="w-full px-3 py-2 text-left text-xs font-semibold text-[#1F6A43] hover:bg-[#F1FAF4] disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2 transition cursor-pointer"
                >
                  <Plus size={14} />
                  <span>{isRoomFull ? `Room Full (${createdBedsCount}/${totalCapacity})` : "Add Bed"}</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onEditRoom(room);
                  }}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-[#17251D] hover:bg-[#F5F1E8] flex items-center gap-2 transition cursor-pointer"
                >
                  <Edit size={13} className="text-[#5C6B62]" />
                  <span>Edit Room</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onUpdateRoomStatus(room);
                  }}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-[#17251D] hover:bg-[#F5F1E8] flex items-center gap-2 transition cursor-pointer"
                >
                  <SlidersHorizontal size={13} className="text-[#5C6B62]" />
                  <span>Change Status</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onViewHistory(room);
                  }}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-[#17251D] hover:bg-[#F5F1E8] flex items-center gap-2 transition cursor-pointer"
                >
                  <History size={13} className="text-[#5C6B62]" />
                  <span>Room History</span>
                </button>

                <div className="my-1 border-t border-[#EEF2EE]" />

                <button
                  type="button"
                  role="menuitem"
                  disabled={hasOccupiedBeds}
                  onClick={() => {
                    setMenuOpen(false);
                    onDeleteRoom(room);
                  }}
                  title={
                    hasOccupiedBeds
                      ? "Cannot delete while beds are occupied"
                      : "Delete Room"
                  }
                  className="w-full px-3 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2 transition cursor-pointer"
                >
                  <Trash2 size={13} />
                  <span>Delete Room</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bed Tiles Grid */}
      {hasSections ? (
        <div className="flex flex-wrap gap-2.5">
          {(() => {
            const matchedIds = new Set<string>();
            return (
              <>
                {sections.map((sec) => {
                  const matched = beds.filter((b) => b.sectionId === sec._id);
                  const secBeds = sortBeds(
                    matched.length > 0
                      ? matched
                      : Array.isArray(sec.beds)
                        ? sec.beds
                        : [],
                  );
                  secBeds.forEach((b) => matchedIds.add(b._id));

                  const secCap = sec.totalBeds ?? sec.sharingCount ?? 1;
                  const secCreated = sec.createdBeds ?? secBeds.length;
                  const secOcc =
                    sec.occupancyCount ??
                    secBeds.filter((b) => b.status === "OCCUPIED").length;
                  const secHasSlot = secCreated < secCap && !isRoomFull;

                  return (
                    <div
                      key={sec._id}
                      className="rounded-xl bg-[#F8FAF8] border border-[#E6ECE7] p-2.5 space-y-2 w-fit max-w-full"
                    >
                      <div className="flex items-center justify-between gap-3 px-0.5">
                        <span className="text-[11px] font-bold text-[#17251D] whitespace-nowrap">
                          {sec.name}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[10.5px] font-semibold text-[#5C6B62] tabular-nums whitespace-nowrap">
                            {secOcc}/{secCap}
                          </span>
                          {secHasSlot && (
                            <button
                              type="button"
                              onClick={() => onAddBed(room, sec._id)}
                              className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-[#1F6A43] hover:underline cursor-pointer"
                            >
                              <Plus size={11} />
                              <span>Add</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div className={SECTION_BED_FLEX_CLASS}>
                        {secBeds.map(renderBedTile)}
                        {secHasSlot && renderAddBedSlotTile(sec._id)}
                      </div>
                    </div>
                  );
                })}

                {(() => {
                  const unassigned = sortBeds(
                    beds.filter((b) => !matchedIds.has(b._id)),
                  );
                  if (unassigned.length === 0) return null;
                  return (
                    <div className="rounded-xl bg-amber-50/40 border border-dashed border-amber-300 p-2.5 space-y-2 w-fit max-w-full">
                      <span className="text-[11px] font-bold text-amber-800 px-0.5 block">
                        Unassigned Beds ({unassigned.length})
                      </span>
                      <div className={SECTION_BED_FLEX_CLASS}>
                        {unassigned.map(renderBedTile)}
                      </div>
                    </div>
                  );
                })()}
              </>
            );
          })()}
        </div>
      ) : (
        <div className={UNIFORM_BED_GRID_CLASS}>
          {sortBeds(beds).map(renderBedTile)}
          {!isRoomFull && renderAddBedSlotTile()}
        </div>
      )}
    </section>
  );
};
