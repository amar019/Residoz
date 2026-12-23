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

  return (
    <div className="space-y-3">
      {/* Step Header */}
      <div className="flex items-center gap-3">
        <div className="w-7 h-7 rounded-full bg-[#28513D] text-white flex items-center justify-center font-bold text-xs shadow-xs shrink-0">
          1
        </div>
        <div>
          <h2 className="text-sm font-bold text-[#17251D] tracking-tight">
            Choose a Room
          </h2>
          <p className="text-xs text-slate-500">
            Select a room below to view and choose an available bed.
          </p>
        </div>
      </div>

      {/* Rooms Grid / Empty State */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] animate-pulse"
            />
          ))}
        </div>
      ) : rooms.length === 0 ? (
        <div className="p-6 bg-white rounded-2xl border border-[#D9DED7] text-center text-xs text-slate-500">
          <AlertCircle size={20} className="mx-auto mb-1 text-slate-400" />
          <span>No rooms found for this floor. Please select another floor or building.</span>
        </div>
      ) : (
        <div
          role="radiogroup"
          aria-label="Choose a Room"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5"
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
                className={`group relative w-full text-left p-4 rounded-2xl transition-all duration-150 select-none flex flex-col justify-between gap-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#28513D]/40 focus-visible:ring-offset-2 ${
                  isFullyOccupied
                    ? "bg-[#F7F5F0] border border-[#E3DFD5] opacity-75 cursor-not-allowed"
                    : isSelected
                      ? "bg-[#EAF4EF]/65 border border-[#28513D] ring-1 ring-[#28513D] shadow-xs cursor-pointer"
                      : "bg-white border border-[#D9DED7] hover:border-[#28513D]/60 hover:bg-[#FAFBF9] hover:shadow-xs cursor-pointer"
                }`}
              >
                {/* Top Row: Room identity + Radio indicator / Full badge */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div
                      className={`text-[15px] font-bold leading-tight truncate ${
                        isFullyOccupied ? "text-slate-600" : "text-[#17251D]"
                      }`}
                    >
                      Room {room.roomNumber}
                    </div>
                    <div className="text-xs text-slate-500 font-medium truncate mt-0.5">
                      {sharingLabel}
                    </div>
                  </div>

                  {isFullyOccupied ? (
                    <span className="shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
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
                      className="shrink-0 w-5 h-5 rounded-full border-2 border-[#C5CCC3] bg-white group-hover:border-[#28513D] transition-colors"
                    />
                  )}
                </div>

                {/* Bottom Row: Occupancy & Availability */}
                <div
                  className={`pt-2.5 border-t flex items-center justify-between gap-2 text-xs ${
                    isSelected && !isFullyOccupied
                      ? "border-[#28513D]/15"
                      : "border-[#EDE8DA]"
                  }`}
                >
                  <span className="text-slate-500 tabular-nums">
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
                        ? "text-rose-600"
                        : availableCount > 0
                          ? "text-[#28513D]"
                          : "text-slate-500"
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

