import React from "react";
import { BedDouble, Check, AlertCircle } from "lucide-react";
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
        <div className="w-7 h-7 rounded-full bg-[#285F49] text-white flex items-center justify-center font-black text-xs shadow-xs shrink-0">
          1
        </div>
        <div>
          <h2 className="text-sm font-bold text-[#111827] tracking-tight">Select Room</h2>
          <p className="text-xs text-slate-500">
            Choose a room from the list or use the floor layout below.
          </p>
        </div>
      </div>

      {/* Rooms Grid / Empty State */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-24 rounded-2xl bg-[#FAF7F2] border border-[#E8E0D8] animate-pulse"
            />
          ))}
        </div>
      ) : rooms.length === 0 ? (
        <div className="p-6 bg-white rounded-2xl border border-[#E8E0D8] text-center text-xs text-slate-500">
          <AlertCircle size={20} className="mx-auto mb-1 text-slate-400" />
          <span>No rooms found for this floor. Please select another floor or building.</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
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
                : room.availableBeds || Math.max(0, totalBeds - occupiedCount);

            const isFullyOccupied = totalBeds > 0 && occupiedCount >= totalBeds && availableCount === 0;
            const sharingLabel = formatSharingType(room.roomType, room.sharingCount);

            return (
              <button
                key={room._id}
                type="button"
                onClick={() => onSelectRoom(room._id)}
                className={`group relative text-left p-4 rounded-2xl transition-all cursor-pointer flex items-start gap-3.5 select-none ${
                  isSelected
                    ? "bg-white border-2 border-[#285F49] shadow-xs ring-2 ring-[#285F49]/15"
                    : isFullyOccupied
                    ? "bg-[#FAF7F2]/60 border border-[#E8E0D8] hover:border-slate-300 opacity-80"
                    : "bg-white border border-[#E8E0D8] hover:border-[#285F49]/50 hover:bg-[#FAF7F2]/40 hover:shadow-2xs"
                }`}
              >
                {/* Checkmark icon for selected card */}
                {isSelected && (
                  <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-[#285F49] text-white flex items-center justify-center shadow-xs">
                    <Check size={12} strokeWidth={3} />
                  </div>
                )}

                {/* Left Icon Badge */}
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                    isSelected
                      ? "bg-[#EAF4EF] text-[#285F49]"
                      : isFullyOccupied
                      ? "bg-slate-100 text-slate-400"
                      : "bg-[#F7EEE5] text-[#285F49] group-hover:bg-[#EAF4EF]"
                  }`}
                >
                  <BedDouble size={20} />
                </div>

                {/* Content */}
                <div className="min-w-0 flex-1 pr-4">
                  <div className="font-bold text-[#111827] text-sm leading-tight truncate">
                    Room {room.roomNumber}
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
                    {sharingLabel}
                  </div>

                  {/* Occupancy details */}
                  <div className="text-[11px] mt-1.5 flex items-center gap-1 font-semibold">
                    <span
                      className={
                        isFullyOccupied
                          ? "text-rose-600 font-bold"
                          : availableCount > 0
                          ? "text-slate-700"
                          : "text-slate-500"
                      }
                    >
                      {occupiedCount}/{totalBeds} occupied
                    </span>
                    <span className="text-slate-300">•</span>
                    <span
                      className={
                        isFullyOccupied
                          ? "text-rose-600 font-bold"
                          : "text-[#285F49] font-bold"
                      }
                    >
                      {isFullyOccupied
                        ? "Fully occupied"
                        : `${availableCount} bed${availableCount === 1 ? "" : "s"} available`}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

