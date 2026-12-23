import React, { useState } from "react";
import {
  DoorClosed,
  BedDouble,
  Plus,
  AlertTriangle,
  Edit,
  Trash2,
  History,
  UserCheck,
  UserMinus,
  ArrowLeftRight,
  SlidersHorizontal,
  Sparkles,
  Wifi,
  Wind,
  Bath,
  Tv,
  User,
} from "lucide-react";
import type { Room, Bed, Floor, BedStatus } from "../../../types/roomBed.types";

interface RoomCardProps {
  room: Room;
  floorTitle?: string;
  floorNumber?: number;
  beds: Bed[];
  floors?: Floor[];
  getBedOccupantName: (bed: Bed) => string | null;
  onAllocateBed: (bed: Bed) => void;
  onReleaseBed: (bed: Bed) => void;
  onTransferBed?: (bed: Bed) => void;
  onUpdateBedStatus: (bed: Bed) => void;
  onEditBed?: (bed: Bed) => void;
  onDeleteBed?: (bed: Bed) => void;
  onAddBed: (room: Room) => void;
  onUpdateRoomStatus: (room: Room) => void;
  onEditRoom: (room: Room) => void;
  onDeleteRoom: (room: Room) => void;
  onViewHistory: (room: Room) => void;
  onQuickMoveFloor?: (room: Room, floorId: string, floorName: string) => void;
}

export const RoomCard: React.FC<RoomCardProps> = ({
  room,
  floorTitle,
  floorNumber,
  beds,
  floors = [],
  getBedOccupantName,
  onAllocateBed,
  onReleaseBed,
  onTransferBed,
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
  const [showAllAmenities, setShowAllAmenities] = useState(false);

  // Occupancy calculations
  const totalCapacity = room.sharingCount || 1;
  const occupiedCount =
    room.occupiedBeds ?? beds.filter((b) => b.status === "OCCUPIED").length;
  const availableCount = beds.filter((b) => b.status === "AVAILABLE").length;
  const hasOccupiedBeds = occupiedCount > 0;
  const occupancyPercentage = Math.min(
    100,
    Math.round((occupiedCount / totalCapacity) * 100),
  );

  // Floor resolution
  const currentFloorNum =
    floorNumber ??
    (typeof room.floorId === "object" ? room.floorId?.floorNumber : undefined);
  const currentFloorName =
    floorTitle ||
    (typeof room.floorId === "object" ? room.floorId?.name : undefined) ||
    (currentFloorNum !== undefined ? `Floor ${currentFloorNum}` : "Floor 1");

  // Check if room number suggests a different floor (e.g. Room 201 on Floor 1)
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

  // Amenity icon helper
  const getAmenityIcon = (amenity: string) => {
    const lower = amenity.toLowerCase();
    if (lower.includes("wifi") || lower.includes("wi-fi") || lower.includes("internet"))
      return <Wifi size={11} className="text-emerald-600 shrink-0" />;
    if (lower.includes("ac") || lower.includes("air") || lower.includes("cooler"))
      return <Wind size={11} className="text-sky-600 shrink-0" />;
    if (lower.includes("bath") || lower.includes("geyser") || lower.includes("shower") || lower.includes("hot water"))
      return <Bath size={11} className="text-teal-600 shrink-0" />;
    if (lower.includes("tv") || lower.includes("television"))
      return <Tv size={11} className="text-indigo-600 shrink-0" />;
    return <Sparkles size={11} className="text-emerald-500 shrink-0" />;
  };

  // Render bed status badge
  const renderBedBadge = (status: BedStatus) => {
    switch (status) {
      case "AVAILABLE":
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            AVAILABLE
          </span>
        );
      case "OCCUPIED":
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            OCCUPIED
          </span>
        );
      case "RESERVED":
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
            RESERVED
          </span>
        );
      case "MAINTENANCE":
        return (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
            MAINTENANCE
          </span>
        );
      default:
        return (
          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
            {status}
          </span>
        );
    }
  };

  const amenitiesList = Array.isArray(room.amenities) ? room.amenities : [];
  const initialVisibleCount = 3;
  const visibleAmenities = showAllAmenities
    ? amenitiesList
    : amenitiesList.slice(0, initialVisibleCount);
  const remainingAmenitiesCount = amenitiesList.length - initialVisibleCount;

  return (
    <div className="group relative flex flex-col justify-between bg-white rounded-2xl border border-[#D9DED7] hover:border-[#28513D]/50 hover:shadow-md transition-all duration-200 overflow-hidden shadow-2xs">
      {/* 1. Header & Occupancy & Amenities Section */}
      <div className="p-4 space-y-3 border-b border-[#D9DED7]">
        {/* Room Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7] flex items-center justify-center shrink-0">
              <DoorClosed size={16} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 className="text-sm font-extrabold text-[#17251D] tracking-tight leading-none">
                  Room {room.roomNumber}
                </h3>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#F5F1E8] text-slate-700 border border-[#D9DED7] uppercase">
                  {room.roomType || "Standard"}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-1 truncate">
                {currentFloorName} • {totalCapacity} Bed Sharing
              </p>
            </div>
          </div>

          {/* Room Status Badge */}
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
              room.status === "ACTIVE"
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : room.status === "MAINTENANCE"
                  ? "bg-amber-50 text-amber-700 border-amber-200"
                  : "bg-rose-50 text-rose-700 border-rose-200"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                room.status === "ACTIVE"
                  ? "bg-emerald-500"
                  : room.status === "MAINTENANCE"
                    ? "bg-amber-500"
                    : "bg-rose-500"
              }`}
            />
            {room.status}
          </span>
        </div>

        {/* Floor Mismatch Warning Banner */}
        {suggestedFloor && onQuickMoveFloor && (
          <div className="flex items-center justify-between p-2 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-900 text-[11px] animate-in fade-in">
            <div className="flex items-center gap-1.5 font-medium min-w-0 truncate">
              <AlertTriangle size={13} className="text-amber-600 shrink-0" />
              <span className="truncate">Move to {suggestedFloor.name}?</span>
            </div>
            <button
              type="button"
              onClick={() =>
                onQuickMoveFloor(room, suggestedFloor._id, suggestedFloor.name)
              }
              className="px-2 py-0.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[10px] transition cursor-pointer shrink-0"
            >
              Move
            </button>
          </div>
        )}

        {/* 2. Occupancy Section */}
        <div className="space-y-1.5 pt-0.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">
              Occupancy{" "}
              <strong className="text-[#17251D] font-bold">
                {occupiedCount} / {totalCapacity} occupied
              </strong>
            </span>
            <span className="font-semibold text-[#28513D] text-[11px]">
              {availableCount} beds available
            </span>
          </div>

          {/* Thin Accurate Progress Bar */}
          <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#28513D] transition-all duration-300"
              style={{ width: `${occupancyPercentage}%` }}
            />
          </div>
        </div>

        {/* 3. Amenities Section */}
        {amenitiesList.length > 0 && (
          <div className="pt-0.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              {visibleAmenities.map((amenity, idx) => (
                <span
                  key={idx}
                  title={amenity}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F5F1E8] border border-[#D9DED7] text-[10px] font-medium text-slate-700 max-w-[140px] truncate"
                >
                  {getAmenityIcon(amenity)}
                  <span className="truncate">{amenity}</span>
                </span>
              ))}

              {remainingAmenitiesCount > 0 && !showAllAmenities && (
                <button
                  type="button"
                  onClick={() => setShowAllAmenities(true)}
                  className="text-[10px] font-bold text-[#28513D] hover:underline px-1 py-0.5 rounded transition cursor-pointer"
                >
                  +{remainingAmenitiesCount} more
                </button>
              )}

              {showAllAmenities && remainingAmenitiesCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowAllAmenities(false)}
                  className="text-[10px] font-bold text-slate-500 hover:text-slate-700 px-1 py-0.5 rounded transition cursor-pointer"
                >
                  Show less
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 4. Beds Section */}
      <div className="p-4 space-y-2.5 flex-1 bg-white">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#17251D] flex items-center gap-1.5">
            <BedDouble size={14} className="text-[#28513D]" />
            <span>Beds ({beds.length})</span>
          </span>
          <button
            type="button"
            onClick={() => onAddBed(room)}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#28513D] hover:bg-[#F5F1E8] px-2 py-0.5 rounded-lg border border-[#D9DED7] transition cursor-pointer"
          >
            <Plus size={12} />
            <span>Add Bed</span>
          </button>
        </div>

        {/* Bed Cards List */}
        <div className="space-y-2">
          {beds.length === 0 ? (
            <div className="p-3.5 rounded-xl border border-dashed border-[#D9DED7] bg-[#F5F1E8] text-center space-y-1.5">
              <p className="text-xs font-semibold text-slate-600">
                No beds configured in this room
              </p>
              <button
                type="button"
                onClick={() => onAddBed(room)}
                className="px-2.5 py-1 rounded-lg bg-[#28513D] hover:bg-[#19382A] text-white font-bold text-[11px] transition cursor-pointer shadow-xs"
              >
                + Add Bed
              </button>
            </div>
          ) : (
            beds.map((bed) => {
              const occupantName =
                getBedOccupantName?.(bed) ||
                (bed as any).residentFullName ||
                (bed as any).residentName ||
                (typeof bed.allocatedTo === "object" ? (bed.allocatedTo as any)?.fullName : null) ||
                (typeof bed.userId === "object" ? (bed.userId as any)?.fullName : null) ||
                "";
              const rent = bed.rentAmount ?? bed.allocation?.rentAmount ?? (bed as any).rent;
              const isAvailable = bed.status === "AVAILABLE";
              const isOccupied = bed.status === "OCCUPIED";

              return (
                <div
                  key={bed._id}
                  className={`p-2.5 rounded-xl border transition-all duration-150 space-y-1.5 ${
                    isOccupied
                      ? "bg-[#F5F1E8] border-[#D9DED7]"
                      : isAvailable
                        ? "bg-[#F5F1E8]/30 border-[#D9DED7] hover:border-[#28513D]/40"
                        : "bg-slate-50/40 border-[#D9DED7]"
                  }`}
                >
                  {/* Top Row: Bed identity & Status on Left, Actions on Right */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 border ${
                          isOccupied
                            ? "bg-slate-100 text-[#17251D] border-[#D9DED7]"
                            : isAvailable
                              ? "bg-[#F5F1E8] text-[#28513D] border-[#D9DED7]"
                              : "bg-slate-100 text-slate-600 border-[#D9DED7]"
                        }`}
                      >
                        <BedDouble size={13} />
                      </div>
                      <span className="text-xs font-bold text-[#17251D] truncate">
                        {bed.bedNumber}
                      </span>
                      {renderBedBadge(bed.status)}
                    </div>

                    {/* Compact Utilities: Status, Edit, Delete */}
                    <div className="flex items-center gap-0.5 shrink-0 text-slate-400">
                      <button
                        type="button"
                        onClick={() => onUpdateBedStatus(bed)}
                        title="Change Bed Status"
                        className="p-1 rounded hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                      >
                        <SlidersHorizontal size={12} />
                      </button>

                      {onEditBed && (
                        <button
                          type="button"
                          onClick={() => onEditBed(bed)}
                          title="Edit Bed Number"
                          className="p-1 rounded hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                        >
                          <Edit size={12} />
                        </button>
                      )}

                      {onDeleteBed && !isOccupied && (
                        <button
                          type="button"
                          onClick={() => onDeleteBed(bed)}
                          title="Delete Bed"
                          className="p-1 rounded text-rose-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Bottom Row: Occupant / Vacant label & Rent on Left, Primary Allocate/Release on Right */}
                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#D9DED7]">
                    <div className="text-[11px] min-w-0 text-slate-600 font-medium flex-1">
                      {isOccupied ? (
                        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                          <span
                            className="flex items-center gap-1 font-bold text-[#17251D] truncate"
                            title={occupantName || "Occupied Resident"}
                          >
                            <User size={13} className="text-slate-500 shrink-0" />
                            <span className="truncate">
                              {occupantName || "Occupied Resident"}
                            </span>
                          </span>

                          {rent !== undefined && rent !== null && Number(rent) > 0 && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-[#F0D8C0]/50 text-[#28513D] border border-[#D9DED7] font-bold text-[10.5px] shrink-0 shadow-2xs">
                              ₹{Number(rent).toLocaleString()}/mo
                            </span>
                          )}
                        </div>
                      ) : isAvailable ? (
                        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                          <span className="inline-flex items-center gap-1 text-[#28513D] font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#28513D]" />
                            <span>Vacant</span>
                          </span>
                          {rent !== undefined && rent !== null && Number(rent) > 0 && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-[#F5F1E8] text-slate-700 border border-[#D9DED7] font-semibold text-[10px] shrink-0">
                              ₹{Number(rent).toLocaleString()}/mo
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-500 capitalize">
                          {bed.status.toLowerCase()}
                        </span>
                      )}
                    </div>

                    {/* Primary Action Button */}
                    {isAvailable && (
                      <button
                        type="button"
                        onClick={() => onAllocateBed(bed)}
                        title="Allocate Bed to Resident"
                        className="px-2.5 py-1 rounded-lg bg-[#28513D] hover:bg-[#19382A] text-white font-bold text-[11px] flex items-center gap-1 shadow-2xs transition cursor-pointer shrink-0"
                      >
                        <UserCheck size={12} />
                        <span>Allocate</span>
                      </button>
                    )}

                    {isOccupied && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        {onTransferBed && (
                          <button
                            type="button"
                            onClick={() => onTransferBed(bed)}
                            title="Transfer Bed (Same PG or Cross-PG)"
                            className="px-2 py-1 rounded-lg bg-[#E8EEE7] hover:bg-[#DCE6DE] text-[#19382A] border border-[#C5D3C7] font-semibold text-[11px] flex items-center gap-1 transition cursor-pointer shrink-0"
                          >
                            <ArrowLeftRight size={12} />
                            <span>Transfer</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onReleaseBed(bed)}
                          title="Release Bed"
                          className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold text-[11px] flex items-center gap-1 transition cursor-pointer shrink-0"
                        >
                          <UserMinus size={12} />
                          <span>Release</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 5. Footer Actions */}
      <div className="px-4 py-2.5 bg-[#F5F1E8] border-t border-[#D9DED7] flex items-center justify-between gap-2">
        {/* Left: Status & History */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onUpdateRoomStatus(room)}
            className="h-7 px-2.5 rounded-lg border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                room.status === "ACTIVE"
                  ? "bg-emerald-500"
                  : room.status === "MAINTENANCE"
                    ? "bg-amber-500"
                    : "bg-rose-500"
              }`}
            />
            <span>Status</span>
          </button>

          <button
            type="button"
            onClick={() => onViewHistory(room)}
            title="Room History"
            className="h-7 w-7 rounded-lg border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-slate-600 hover:text-[#17251D] flex items-center justify-center transition cursor-pointer shadow-2xs"
          >
            <History size={13} />
          </button>
        </div>

        {/* Right: Edit & Delete */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onEditRoom(room)}
            title="Edit Room"
            className="h-7 px-2.5 rounded-lg border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-slate-700 text-xs font-semibold flex items-center gap-1 transition cursor-pointer shadow-2xs"
          >
            <Edit size={12} className="text-slate-500" />
            <span>Edit</span>
          </button>

          <button
            type="button"
            onClick={() => onDeleteRoom(room)}
            disabled={hasOccupiedBeds}
            title={
              hasOccupiedBeds
                ? "Cannot delete room while beds are occupied"
                : "Delete Room"
            }
            className={`h-7 w-7 rounded-lg border flex items-center justify-center transition shadow-2xs ${
              hasOccupiedBeds
                ? "border-slate-200 bg-slate-100 text-slate-300 cursor-not-allowed"
                : "border-rose-200 bg-white hover:bg-rose-50 text-rose-600 cursor-pointer"
            }`}
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
    </div>
  );
};
