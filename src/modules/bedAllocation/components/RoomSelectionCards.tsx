import React from "react";
import { Check, AlertCircle } from "lucide-react";
import type { Room, Bed } from "../../../types/roomBed.types";

interface RoomSelectionCardsProps {
  rooms: Room[];
  allBeds: Bed[];
  selectedRoomId: string;
  onSelectRoom: (roomId: string) => void;
  isLoading?: boolean;
}

export const RoomSelectionCards: React.FC<RoomSelectionCardsProps> = ({
  rooms,
  allBeds,
  selectedRoomId,
  onSelectRoom,
  isLoading = false,
}) => {
  // Format sharing type label cleanly
  const formatSharingType = (type?: string, sharingCount?: number) => {
    if (!type && !sharingCount) return "Standard Room";
    if (type) {
      const normalized = type.toUpperCase().replace(/\s+/g, "_");
      switch (normalized) {
        case "SINGLE":
          return "Single Sharing";
        case "DOUBLE":
          return "Double Sharing";
        case "TRIPLE":
          return "Triple Sharing";
        case "FOUR_SHARING":
          return "Four Sharing";
        case "FIVE_SHARING":
          return "Five Sharing";
        case "DORMITORY":
          return "Dormitory";
        default:
          return type.replace(/_/g, " ");
      }
    }
    if (sharingCount === 1) return "Single Sharing";
    if (sharingCount === 2) return "Double Sharing";
    if (sharingCount === 3) return "Triple Sharing";
    if (sharingCount && sharingCount > 3) return `${sharingCount} Sharing`;
    return "Standard Room";
  };

  // Aggregate floor-level stats from the actual room/bed data
  const floorStats = React.useMemo(() => {
    let totalBeds = 0;
    let totalOccupied = 0;
    let totalAvailable = 0;

    for (const room of rooms) {
      const bedsInRoom = allBeds.filter((b) => {
        const rId = typeof b.roomId === "object" ? b.roomId?._id : b.roomId;
        return rId === room._id;
      });
      const rTotal =
        bedsInRoom.length > 0
          ? bedsInRoom.length
          : room.totalBeds || room.sharingCount || 1;
      const rOcc =
        bedsInRoom.length > 0
          ? bedsInRoom.filter((b) => b.status === "OCCUPIED").length
          : room.occupiedBeds || 0;
      const rAvail =
        bedsInRoom.length > 0
          ? bedsInRoom.filter((b) => b.status === "AVAILABLE").length
          : room.availableBeds ?? Math.max(0, rTotal - rOcc);

      totalBeds += rTotal;
      totalOccupied += rOcc;
      totalAvailable += rAvail;
    }

    return {
      roomCount: rooms.length,
      totalBeds,
      totalOccupied,
      totalAvailable,
    };
  }, [rooms, allBeds]);

  // Adapt grid columns to room count so small floors never leave empty trailing columns
  const gridColsClass =
    rooms.length <= 2
      ? "grid-cols-1 sm:grid-cols-2"
      : rooms.length === 3
        ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
        : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

  return (
    <div className="bg-white rounded-3xl border border-[#DCE4DE] p-4 sm:p-5 shadow-2xs space-y-3.5">
      {/* Step Header + Floor Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-full bg-[#28513D] text-white flex items-center justify-center font-bold text-xs shadow-xs shrink-0">
            1
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#17251D] tracking-tight leading-tight">
              Choose a Room
            </h2>
            <p className="text-xs text-[#52635A]">
              Select a room below to view and choose an available bed.
            </p>
          </div>
        </div>

        {!isLoading && rooms.length > 0 && (
          <div className="flex items-center flex-wrap gap-2 text-[11px] sm:justify-end">
            <span className="px-2.5 py-1 rounded-full bg-[#F3F6F4] border border-[#DDE5DF] text-[#52635A] font-semibold tabular-nums">
              {floorStats.roomCount} {floorStats.roomCount === 1 ? "room" : "rooms"}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-[#F3F6F4] border border-[#DDE5DF] text-[#52635A] font-semibold tabular-nums">
              <strong className="text-[#17251D]">{floorStats.totalOccupied}/{floorStats.totalBeds}</strong> occupied
            </span>
            <span
              className={`px-2.5 py-1 rounded-full border font-bold tabular-nums ${
                floorStats.totalAvailable > 0
                  ? "bg-[#EAF4EF] border-[#C3DCCD] text-[#1F4A34]"
                  : "bg-[#FDF2F2] border-[#EBCACA] text-[#9B2C2C]"
              }`}
            >
              {floorStats.totalAvailable} {floorStats.totalAvailable === 1 ? "bed" : "beds"} available
            </span>
          </div>
        )}
      </div>

      {/* Rooms Grid / Empty State */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 rounded-2xl bg-[#F3F6F4] border border-[#DCE4DE] animate-pulse"
            />
          ))}
        </div>
      ) : rooms.length === 0 ? (
        <div className="p-6 bg-[#F7FAF8] rounded-2xl border border-[#DCE4DE] text-center text-xs text-[#52635A]">
          <AlertCircle size={20} className="mx-auto mb-1 text-slate-400" />
          <span>No rooms found for this floor. Please select another floor or building.</span>
        </div>
      ) : (
        <div
          role="radiogroup"
          aria-label="Choose a Room"
          className={`grid ${gridColsClass} gap-3`}
        >
          {rooms.map((room) => {
            const isSelected = room._id === selectedRoomId;

            // Compute exact configured bed counts for this room
            const bedsInRoom = allBeds.filter((b) => {
              const rId = typeof b.roomId === "object" ? b.roomId?._id : b.roomId;
              return rId === room._id;
            });

            const totalBeds =
              bedsInRoom.length > 0
                ? bedsInRoom.length
                : room.totalBeds || room.sharingCount || 1;

            const occupiedCount =
              bedsInRoom.length > 0
                ? bedsInRoom.filter((b) => b.status === "OCCUPIED").length
                : room.occupiedBeds || 0;

            const availableCount =
              bedsInRoom.length > 0
                ? bedsInRoom.filter((b) => b.status === "AVAILABLE").length
                : room.availableBeds ?? Math.max(0, totalBeds - occupiedCount);

            const isFullyOccupied =
              totalBeds > 0 && occupiedCount >= totalBeds && availableCount === 0;
            const sharingLabel = formatSharingType(room.roomType, room.sharingCount);

            return (
              <button
                key={room._id}
                type="button"
                role="radio"
                aria-checked={isSelected && !isFullyOccupied}
                disabled={isFullyOccupied}
                onClick={() => {
                  if (!isFullyOccupied) {
                    onSelectRoom(room._id);
                  }
                }}
                className={`group relative w-full text-left px-4 py-3.5 rounded-2xl transition-all duration-150 select-none flex flex-col justify-between gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#28513D]/40 focus-visible:ring-offset-2 ${
                  isFullyOccupied
                    ? "bg-[#F4F5F4] border border-[#DFE2DF] opacity-80 cursor-not-allowed"
                    : isSelected
                      ? "bg-[#EAF4EF] border border-[#28513D] ring-1 ring-[#28513D] shadow-xs cursor-pointer"
                      : "bg-white border border-[#DCE4DE] hover:border-[#28513D]/55 hover:bg-[#F8FBF9] hover:shadow-xs cursor-pointer"
                }`}
              >
                {/* Top Row: Room identity + Radio indicator / Full badge */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div
                      className={`text-[15px] font-bold leading-tight truncate ${
                        isFullyOccupied ? "text-slate-500" : "text-[#17251D]"
                      }`}
                    >
                      Room {room.roomNumber}
                    </div>
                    <div className="text-xs text-[#52635A] font-medium truncate mt-0.5">
                      {sharingLabel}
                    </div>
                  </div>

                  {isFullyOccupied ? (
                    <span className="shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FDF2F2] text-[#9B2C2C] border border-[#EBCACA]">
                      Full
                    </span>
                  ) : isSelected ? (
                    <span
                      aria-hidden="true"
                      className="shrink-0 w-5 h-5 rounded-full bg-[#28513D] text-white flex items-center justify-center shadow-2xs"
                    >
                      <Check size={12} strokeWidth={3} />
                    </span>
                  ) : (
                    <span
                      aria-hidden="true"
                      className="shrink-0 w-5 h-5 rounded-full border-2 border-[#C2CEC6] bg-white group-hover:border-[#28513D] transition-colors"
                    />
                  )}
                </div>

                {/* Bottom Row: Occupancy & Availability */}
                <div
                  className={`pt-2 border-t flex items-center justify-between gap-2 text-xs ${
                    isSelected && !isFullyOccupied
                      ? "border-[#28513D]/15"
                      : "border-[#E8EFEA]"
                  }`}
                >
                  <span className="text-[#52635A] tabular-nums">
                    <span
                      className={`font-semibold ${
                        isFullyOccupied ? "text-slate-600" : "text-[#17251D]"
                      }`}
                    >
                      {occupiedCount}/{totalBeds}
                    </span>{" "}
                    occupied
                  </span>

                  <span
                    className={`font-semibold whitespace-nowrap ${
                      isFullyOccupied
                        ? "text-[#9B2C2C]"
                        : availableCount > 0
                          ? "text-[#1F4A34]"
                          : "text-[#52635A]"
                    }`}
                  >
                    {isFullyOccupied
                      ? "No beds available"
                      : `${availableCount} ${availableCount === 1 ? "bed" : "beds"} available`}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

