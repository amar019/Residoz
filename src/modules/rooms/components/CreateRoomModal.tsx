import React, { useState, useEffect } from "react";
import { X, DoorOpen, Loader2, Check, Plus, AlertCircle } from "lucide-react";
import type { Property } from "../../../types/property.types";
import type { Building, Floor } from "../../../types/roomBed.types";
import { COMMON_ROOM_TYPES, COMMON_AMENITIES } from "../../../types/roomBed.types";
import { createRoomAPI } from "../roomsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";
import { Modal } from "../../../components/common/Modal";

interface CreateRoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  properties: Property[];
  buildings: Building[];
  floors: Floor[];
  defaultPropertyId?: string;
  defaultBuildingId?: string;
  defaultFloorId?: string;
  onSuccess: () => void;
}

export const CreateRoomModal: React.FC<CreateRoomModalProps> = ({
  isOpen,
  onClose,
  properties,
  buildings,
  floors,
  defaultPropertyId,
  defaultBuildingId,
  defaultFloorId,
  onSuccess,
}) => {
  const [propertyId, setPropertyId] = useState(defaultPropertyId || "");
  const [buildingId, setBuildingId] = useState(defaultBuildingId || "");
  const [floorId, setFloorId] = useState(defaultFloorId || "");
  const [roomNumber, setRoomNumber] = useState("");
  const [roomType, setRoomType] = useState<string>("DOUBLE");
  const [sharingCount, setSharingCount] = useState<number>(2);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([
    "Attached Bathroom",
    "High-Speed Wi-Fi",
  ]);
  const [customAmenity, setCustomAmenity] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Buildings filtered by property
  const filteredBuildings = buildings.filter((b) => {
    const pId = typeof b.propertyId === "object" ? b.propertyId._id : b.propertyId;
    return pId === propertyId;
  });

  // Floors filtered by building
  const filteredFloors = floors.filter((f) => {
    const bId = typeof f.buildingId === "object" ? f.buildingId._id : f.buildingId;
    return bId === buildingId;
  });

  // Handle escape key and prevent body scroll when modal is open
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Synchronize state on modal open
  useEffect(() => {
    if (isOpen) {
      const prop = defaultPropertyId || (properties.length > 0 ? properties[0]._id : "");
      setPropertyId(prop);

      const matchBldgs = buildings.filter((b) => {
        const pId = typeof b.propertyId === "object" ? b.propertyId._id : b.propertyId;
        return pId === prop;
      });
      const bldg = defaultBuildingId || (matchBldgs.length > 0 ? matchBldgs[0]._id : "");
      setBuildingId(bldg);

      const matchFloors = floors.filter((f) => {
        const bId = typeof f.buildingId === "object" ? f.buildingId._id : f.buildingId;
        return bId === bldg;
      });
      const flr = defaultFloorId || (matchFloors.length > 0 ? matchFloors[0]._id : "");
      setFloorId(flr);

      setRoomNumber("");
      setRoomType("DOUBLE");
      setSharingCount(2);
      setSelectedAmenities(["Attached Bathroom", "High-Speed Wi-Fi"]);
      setFormError(null);
    }
  }, [
    isOpen,
    defaultPropertyId,
    defaultBuildingId,
    defaultFloorId,
    properties,
    buildings,
    floors,
  ]);

  const handlePropertyChange = (newPropId: string) => {
    setPropertyId(newPropId);
    const newBldgs = buildings.filter((b) => {
      const pId = typeof b.propertyId === "object" ? b.propertyId._id : b.propertyId;
      return pId === newPropId;
    });
    const newBldgId = newBldgs.length > 0 ? newBldgs[0]._id : "";
    setBuildingId(newBldgId);

    const newFloors = floors.filter((f) => {
      const bId = typeof f.buildingId === "object" ? f.buildingId._id : f.buildingId;
      return bId === newBldgId;
    });
    setFloorId(newFloors.length > 0 ? newFloors[0]._id : "");
  };

  const handleBuildingChange = (newBldgId: string) => {
    setBuildingId(newBldgId);
    const newFloors = floors.filter((f) => {
      const bId = typeof f.buildingId === "object" ? f.buildingId._id : f.buildingId;
      return bId === newBldgId;
    });
    setFloorId(newFloors.length > 0 ? newFloors[0]._id : "");
  };

  const handleRoomTypeChange = (typeVal: string) => {
    setRoomType(typeVal);
    const match = COMMON_ROOM_TYPES.find((t) => t.value === typeVal);
    if (match) {
      setSharingCount(match.defaultCount);
    }
  };

  const handleRoomNumberChange = (val: string) => {
    setRoomNumber(val);
    const match = val.trim().match(/^(\d)/);
    if (match) {
      const leadingDigit = parseInt(match[1], 10);
      const matchingFloor = filteredFloors.find((f) => f.floorNumber === leadingDigit);
      if (matchingFloor && matchingFloor._id !== floorId) {
        setFloorId(matchingFloor._id);
      }
    }
  };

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

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!propertyId) {
      setFormError("Please select a property.");
      return;
    }
    if (!buildingId) {
      setFormError("Please select a building.");
      return;
    }
    if (!floorId) {
      setFormError("Please select a floor.");
      return;
    }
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
      const res = await createRoomAPI({
        propertyId,
        buildingId,
        floorId,
        roomNumber: roomNumber.trim(),
        roomType,
        sharingCount: Number(sharingCount),
        amenities: selectedAmenities,
      });

      if (res.success) {
        showToastSuccess(`Room "${res.data.roomNumber}" created successfully!`);
        onSuccess();
        onClose();
      } else {
        setFormError(res.message || "Failed to create room.");
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to create room");
      setFormError(msg);
      showErrorAlert("Room Creation Failed", msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add New Room"
      subtitle="Configure room number, type, sharing, and amenities"
      icon={DoorOpen}
      maxWidth="max-w-4xl"
      preventClose={isSubmitting}
    >
      <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-5.5 space-y-6 custom-scrollbar">
            {formError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200/80 text-rose-700 text-xs font-medium flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0 text-rose-600" />
                <span>{formError}</span>
              </div>
            )}

            {/* Section 1: Room Details */}
            <div className="space-y-3.5">
              <div className="flex items-center gap-2 pb-1 border-b border-slate-100">
                <span className="w-1.5 h-3.5 rounded-full bg-[#28513D]"></span>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">Room Details</h3>
                <span className="text-[11px] text-slate-400 font-normal hidden sm:inline">
                  — Location hierarchy & room number
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {/* Property */}
                <div className="space-y-1.5">
                  <label htmlFor="property-select" className="text-xs font-semibold text-slate-700 flex items-center">
                    Property <span className="text-rose-500 font-bold ml-0.5">*</span>
                  </label>
                  <select
                    id="property-select"
                    value={propertyId}
                    onChange={(e) => handlePropertyChange(e.target.value)}
                    required
                    className="w-full h-11 px-3.5 rounded-xl border border-[#D9DED7] bg-white text-xs font-medium text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] transition-all cursor-pointer"
                  >
                    {properties.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Building */}
                <div className="space-y-1.5">
                  <label htmlFor="building-select" className="text-xs font-semibold text-slate-700 flex items-center">
                    Building <span className="text-rose-500 font-bold ml-0.5">*</span>
                  </label>
                  <select
                    id="building-select"
                    value={buildingId}
                    onChange={(e) => handleBuildingChange(e.target.value)}
                    required
                    disabled={filteredBuildings.length === 0}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#D9DED7] bg-white text-xs font-medium text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed transition-all cursor-pointer"
                  >
                    {filteredBuildings.length === 0 ? (
                      <option value="">No buildings</option>
                    ) : (
                      filteredBuildings.map((b) => (
                        <option key={b._id} value={b._id}>
                          {b.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                {/* Floor */}
                <div className="space-y-1.5">
                  <label htmlFor="floor-select" className="text-xs font-semibold text-slate-700 flex items-center">
                    Floor <span className="text-rose-500 font-bold ml-0.5">*</span>
                  </label>
                  <select
                    id="floor-select"
                    value={floorId}
                    onChange={(e) => setFloorId(e.target.value)}
                    required
                    disabled={filteredFloors.length === 0}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#D9DED7] bg-white text-xs font-medium text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed transition-all cursor-pointer"
                  >
                    {filteredFloors.length === 0 ? (
                      <option value="">No floors</option>
                    ) : (
                      filteredFloors.map((f) => (
                        <option key={f._id} value={f._id}>
                          {f.name} (FL {f.floorNumber})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                {/* Room Number */}
                <div className="space-y-1.5">
                  <label htmlFor="room-number-input" className="text-xs font-semibold text-slate-700 flex items-center">
                    Room Number <span className="text-rose-500 font-bold ml-0.5">*</span>
                  </label>
                  <input
                    id="room-number-input"
                    type="text"
                    placeholder="e.g. 101, 202-A"
                    value={roomNumber}
                    onChange={(e) => handleRoomNumberChange(e.target.value)}
                    required
                    className="w-full h-11 px-3.5 rounded-xl border border-[#D9DED7] bg-white text-xs font-medium text-[#17251D] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] transition-all"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Room Configuration */}
            <div className="space-y-3.5">
              <div className="flex items-center gap-2 pb-1 border-b border-slate-100">
                <span className="w-1.5 h-3.5 rounded-full bg-[#28513D]"></span>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">Room Configuration</h3>
                <span className="text-[11px] text-slate-400 font-normal hidden sm:inline">
                  — Capacity and status setup
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {/* Room Type */}
                <div className="space-y-1.5">
                  <label htmlFor="room-type-select" className="text-xs font-semibold text-slate-700 flex items-center">
                    Room Type <span className="text-rose-500 font-bold ml-0.5">*</span>
                  </label>
                  <select
                    id="room-type-select"
                    value={roomType}
                    onChange={(e) => handleRoomTypeChange(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#D9DED7] bg-white text-xs font-medium text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] transition-all cursor-pointer"
                  >
                    {COMMON_ROOM_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Sharing Capacity */}
                <div className="space-y-1.5">
                  <label htmlFor="sharing-count-input" className="text-xs font-semibold text-slate-700 flex items-center">
                    Sharing Capacity (Beds) <span className="text-rose-500 font-bold ml-0.5">*</span>
                  </label>
                  <input
                    id="sharing-count-input"
                    type="number"
                    min={1}
                    max={20}
                    value={sharingCount}
                    onChange={(e) => setSharingCount(parseInt(e.target.value, 10) || 1)}
                    required
                    className="w-full h-11 px-3.5 rounded-xl border border-[#D9DED7] bg-white text-xs font-medium text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] transition-all"
                  />
                </div>

                {/* Room Status Indicator */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 flex items-center justify-between">
                    <span>Room Status</span>
                    <span className="text-[10px] text-slate-400 font-normal">Active by default</span>
                  </label>
                  <div className="w-full h-11 px-3.5 rounded-xl border border-[#D9DED7] bg-[#F5F1E8]/60 flex items-center justify-between text-xs text-slate-700">
                    <span className="font-semibold text-slate-800 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>
                      Active
                    </span>
                    <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100/80 px-2 py-0.5 rounded-md border border-emerald-200">
                      Ready
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Section 3: Amenities */}
            <div className="space-y-3.5">
              <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-3.5 rounded-full bg-[#28513D]"></span>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">Amenities & Features</h3>
                  <span className="text-[11px] text-slate-400 font-normal hidden sm:inline">
                    — Select available room amenities
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-[#28513D] bg-[#28513D]/8 px-2.5 py-0.5 rounded-full border border-[#28513D]/15">
                  {selectedAmenities.length} selected
                </span>
              </div>

              {/* Standard Amenities Selection */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {COMMON_AMENITIES.map((amenity) => {
                  const isSelected = selectedAmenities.includes(amenity);
                  return (
                    <button
                      key={amenity}
                      type="button"
                      onClick={() => toggleAmenity(amenity)}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left text-xs transition-all border cursor-pointer select-none ${
                        isSelected
                          ? "bg-[#F5F1E8] border-[#28513D]/50 text-[#28513D] font-semibold shadow-2xs"
                          : "bg-white border-[#D9DED7] text-slate-700 hover:bg-[#F5F1E8] hover:border-[#D9CEC3]"
                      }`}
                    >
                      <div
                        className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 border transition-all ${
                          isSelected
                            ? "bg-[#28513D] border-[#28513D] text-white"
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

              {/* Custom Amenities tags if any exist */}
              {selectedAmenities.filter((a) => !COMMON_AMENITIES.includes(a as (typeof COMMON_AMENITIES)[number])).length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-[11px] font-medium text-slate-500">Custom:</span>
                  {selectedAmenities
                    .filter((a) => !COMMON_AMENITIES.includes(a as (typeof COMMON_AMENITIES)[number]))
                    .map((custom) => (
                      <span
                        key={custom}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F5F1E8] border border-[#28513D]/30 text-xs font-medium text-[#28513D]"
                      >
                        <span className="truncate max-w-[140px]">{custom}</span>
                        <button
                          type="button"
                          onClick={() => toggleAmenity(custom)}
                          className="text-[#28513D]/70 hover:text-rose-600 transition cursor-pointer"
                          title="Remove amenity"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                </div>
              )}

              {/* Custom Amenity Input */}
              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  placeholder="Add custom amenity (e.g. Smart TV, Electric Kettle, Mini Fridge)"
                  value={customAmenity}
                  onChange={(e) => setCustomAmenity(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addCustomAmenity();
                    }
                  }}
                  className="flex-1 h-10 px-3.5 rounded-xl border border-[#D9DED7] bg-white text-xs text-[#17251D] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] transition-all"
                />
                <button
                  type="button"
                  onClick={addCustomAmenity}
                  disabled={!customAmenity.trim()}
                  className="h-10 px-4 rounded-xl border border-[#D9DED7] bg-[#F5F1E8] hover:bg-[#F0F2EE] active:bg-[#EDE0D2] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-[#28513D] flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
                >
                  <Plus size={14} />
                  <span>Add</span>
                </button>
              </div>
            </div>
          </div>

          {/* 3. Modal Footer (Pinned and accessible) */}
          <div className="px-6 py-4 bg-[#F5F1E8]/60 border-t border-[#D9DED7] flex items-center justify-between sm:justify-end gap-3 shrink-0">
            <div className="text-[11px] text-slate-500 hidden sm:block mr-auto">
              <span className="text-rose-500 font-bold">*</span> Required fields
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-10 px-4.5 rounded-xl border border-[#D9DED7] bg-white hover:bg-slate-50 active:bg-slate-100 text-xs font-semibold text-slate-700 transition-all cursor-pointer shadow-2xs focus:outline-none focus:ring-2 focus:ring-slate-300 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || filteredFloors.length === 0}
              className="h-10 px-5 rounded-xl bg-[#28513D] hover:bg-[#19382A] active:bg-[#19382A] text-white text-xs font-bold shadow-md shadow-[#28513D]/20 flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-[#28513D]/40"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Creating Room...</span>
                </>
              ) : (
                <span>Create Room</span>
              )}
            </button>
          </div>
        </form>
    </Modal>
  );
};

