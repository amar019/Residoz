import React, { useState, useEffect } from "react";
import { X, DoorOpen, Loader2, Check, AlertTriangle, Building as BuildingIcon, Layers } from "lucide-react";
import type { Room, Building, Floor } from "../../../types/roomBed.types";
import { COMMON_ROOM_TYPES, COMMON_AMENITIES } from "../../../types/roomBed.types";
import { updateRoomAPI } from "../roomsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";

interface EditRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  room: Room | null;
  buildings?: Building[];
  floors?: Floor[];
  onSuccess: () => void;
}

export const EditRoomModal: React.FC<EditRoomModalProps> = ({
  isOpen,
  onClose,
  room,
  buildings = [],
  floors = [],
  onSuccess,
}) => {
  const [buildingId, setBuildingId] = useState("");
  const [floorId, setFloorId] = useState("");
  const [roomNumber, setRoomNumber] = useState("");
  const [roomType, setRoomType] = useState<string>("DOUBLE");
  const [sharingCount, setSharingCount] = useState<number>(2);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [customAmenity, setCustomAmenity] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Available floors filtered by building
  const filteredFloors = floors.filter((f) => {
    if (!buildingId) return true;
    const bId = typeof f.buildingId === "object" ? f.buildingId._id : f.buildingId;
    return bId === buildingId;
  });

  useEffect(() => {
    if (isOpen && room) {
      const bId =
        typeof room.buildingId === "object"
          ? room.buildingId._id
          : room.buildingId || (buildings.length > 0 ? buildings[0]._id : "");
      const fId =
        typeof room.floorId === "object"
          ? room.floorId._id
          : room.floorId || (floors.length > 0 ? floors[0]._id : "");

      setBuildingId(bId);
      setFloorId(fId);
      setRoomNumber(room.roomNumber || "");
      setRoomType(room.roomType || "DOUBLE");
      setSharingCount(room.sharingCount || 2);
      setSelectedAmenities(Array.isArray(room.amenities) ? room.amenities : []);
      setFormError(null);
    }
  }, [isOpen, room, buildings, floors]);

  if (!isOpen || !room) return null;

  // Check if room number suggests a different floor than currently selected
  const roomNumMatch = roomNumber.trim().match(/^(\d)/);
  const leadingDigit = roomNumMatch ? parseInt(roomNumMatch[1], 10) : null;
  const currentFloor = floors.find((f) => f._id === floorId);
  const suggestedFloor =
    leadingDigit !== null &&
    currentFloor &&
    currentFloor.floorNumber !== leadingDigit
      ? filteredFloors.find((f) => f.floorNumber === leadingDigit)
      : null;

  const toggleAmenity = (amenity: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(amenity) ? prev.filter((a) => a !== amenity) : [...prev, amenity],
    );
  };

  const addCustomAmenity = () => {
    if (customAmenity.trim() && !selectedAmenities.includes(customAmenity.trim())) {
      setSelectedAmenities((prev) => [...prev, customAmenity.trim()]);
      setCustomAmenity("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!roomNumber.trim()) {
      setFormError("Room number is required.");
      return;
    }
    if (!sharingCount || sharingCount < 1) {
      setFormError("Sharing count must be at least 1.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await updateRoomAPI(room._id, {
        buildingId: buildingId || undefined,
        floorId: floorId || undefined,
        roomNumber: roomNumber.trim(),
        roomType,
        sharingCount: Number(sharingCount),
        amenities: selectedAmenities,
      });

      if (res.success) {
        showToastSuccess(`Room "${res.data.roomNumber}" updated successfully!`);
        onSuccess();
        onClose();
      } else {
        setFormError(res.message || "Failed to update room.");
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to update room");
      setFormError(msg);
      showErrorAlert("Update Failed", msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 md:p-6 transition-all"
      style={{
        backgroundColor: "rgba(20, 35, 30, 0.16)",
        backdropFilter: "blur(2.5px)",
        WebkitBackdropFilter: "blur(2.5px)",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="relative w-full max-w-xl bg-white rounded-3xl shadow-[0_20px_50px_-12px_rgba(20,35,30,0.14),0_4px_16px_rgba(20,35,30,0.04)] border border-[#E8E0D8] overflow-hidden animate-in fade-in zoom-in-95 duration-200 my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-[#E8E0D8]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F7EEE5] text-[#285F49] flex items-center justify-center border border-[#E8E0D8]">
              <DoorOpen size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#111827]">Edit Room</h2>
              <p className="text-xs text-slate-500">Update floor assignment, room number, type, beds, and amenities</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {formError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {formError}
            </div>
          )}

          {/* Building & Floor Assignment */}
          <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#E8E0D8] space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {buildings.length > 0 && (
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                    <BuildingIcon size={12} className="text-[#285F49]" />
                    Building
                  </label>
                  <select
                    value={buildingId}
                    onChange={(e) => {
                      const newBId = e.target.value;
                      setBuildingId(newBId);
                      const bFloors = floors.filter((f) => {
                        const b = typeof f.buildingId === "object" ? f.buildingId._id : f.buildingId;
                        return b === newBId;
                      });
                      if (bFloors.length > 0) {
                        setFloorId(bFloors[0]._id);
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-[#E8E0D8] bg-white text-xs text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#285F49]/10 focus:border-[#285F49] font-medium"
                  >
                    {buildings.map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {floors.length > 0 && (
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                    <Layers size={12} className="text-[#285F49]" />
                    Floor Level
                  </label>
                  <select
                    value={floorId}
                    onChange={(e) => setFloorId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E8E0D8] bg-white text-xs text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#285F49]/10 focus:border-[#285F49] font-medium"
                  >
                    {filteredFloors.map((f) => (
                      <option key={f._id} value={f._id}>
                        {f.name} (FL {f.floorNumber})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Smart Floor Detection Banner */}
            {suggestedFloor && (
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs animate-in fade-in">
                <div className="flex items-center gap-2">
                  <AlertTriangle size={14} className="text-amber-600 shrink-0" />
                  <span>
                    Room number <b>{roomNumber}</b> starts with <b>{leadingDigit}</b>. Did you mean <b>{suggestedFloor.name}</b>?
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setFloorId(suggestedFloor._id)}
                  className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold transition cursor-pointer shrink-0"
                >
                  Switch to {suggestedFloor.name}
                </button>
              </div>
            )}
          </div>

          {/* Room Number, Type, Sharing */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Room Number <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E0D8] text-xs text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#285F49]/10 focus:border-[#285F49] font-bold"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Room Type</label>
              <select
                value={roomType}
                onChange={(e) => setRoomType(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E0D8] bg-white text-xs text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#285F49]/10 focus:border-[#285F49]"
              >
                {COMMON_ROOM_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Sharing Count (Beds) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={sharingCount}
                onChange={(e) => setSharingCount(parseInt(e.target.value, 10))}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E0D8] text-xs text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#285F49]/10 focus:border-[#285F49]"
              />
            </div>
          </div>

          {/* Amenities Selection */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700">Amenities & Features</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {COMMON_AMENITIES.map((amenity) => {
                const isSelected = selectedAmenities.includes(amenity);
                return (
                  <button
                    key={amenity}
                    type="button"
                    onClick={() => toggleAmenity(amenity)}
                    className={`flex items-center gap-2 p-2 rounded-xl text-left text-xs transition border cursor-pointer ${
                      isSelected
                        ? "bg-[#F7EEE5] border-[#285F49]/40 text-[#285F49] font-semibold"
                        : "bg-[#FAF7F2] border-[#E8E0D8] text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 border ${
                        isSelected
                          ? "bg-[#285F49] border-[#285F49] text-white"
                          : "border-slate-300 bg-white"
                      }`}
                    >
                      {isSelected && <Check size={11} strokeWidth={3} />}
                    </div>
                    <span className="truncate">{amenity}</span>
                  </button>
                );
              })}
            </div>

            {/* Custom Amenity Input */}
            <div className="flex gap-2 pt-2">
              <input
                type="text"
                placeholder="Add other amenity"
                value={customAmenity}
                onChange={(e) => setCustomAmenity(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCustomAmenity();
                  }
                }}
                className="flex-1 px-3 py-2 rounded-xl border border-[#E8E0D8] text-xs text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#285F49]/10 focus:border-[#285F49]"
              />
              <button
                type="button"
                onClick={addCustomAmenity}
                className="px-3 py-2 rounded-xl border border-[#E8E0D8] bg-[#FAF7F2] hover:bg-slate-100 text-xs font-semibold text-slate-700 transition cursor-pointer"
              >
                Add
              </button>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E8E0D8]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl border border-[#E8E0D8] text-xs font-semibold text-slate-700 hover:bg-[#FAF7F2] transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-[#285F49] hover:bg-[#1f4b39] text-white text-xs font-bold shadow-md shadow-[#285F49]/20 flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save Changes</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
