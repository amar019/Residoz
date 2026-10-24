import React, { useState, useEffect } from "react";
import { X, DoorOpen, Loader2, Check } from "lucide-react";
import type { Property } from "../../../types/property.types";
import type { Building, Floor } from "../../../types/roomBed.types";
import { COMMON_ROOM_TYPES, COMMON_AMENITIES } from "../../../types/roomBed.types";
import { createRoomAPI } from "../roomsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200/90 overflow-hidden animate-in fade-in zoom-in-95 duration-200 my-8">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center border border-orange-100">
              <DoorOpen size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Add New Room</h2>
              <p className="text-xs text-slate-500">Configure room number, type, sharing, and amenities</p>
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

          {/* Location Hierarchy */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Property <span className="text-rose-500">*</span>
              </label>
              <select
                value={propertyId}
                onChange={(e) => handlePropertyChange(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              >
                {properties.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Building <span className="text-rose-500">*</span>
              </label>
              <select
                value={buildingId}
                onChange={(e) => handleBuildingChange(e.target.value)}
                required
                disabled={filteredBuildings.length === 0}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 disabled:bg-slate-50"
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

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Floor <span className="text-rose-500">*</span>
              </label>
              <select
                value={floorId}
                onChange={(e) => setFloorId(e.target.value)}
                required
                disabled={filteredFloors.length === 0}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 disabled:bg-slate-50"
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
          </div>

          {/* Room Number & Type */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Room Number <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. 101, 202-A"
                value={roomNumber}
                onChange={(e) => handleRoomNumberChange(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Room Type <span className="text-rose-500">*</span>
              </label>
              <select
                value={roomType}
                onChange={(e) => handleRoomTypeChange(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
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
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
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
                        ? "bg-orange-50 border-orange-300 text-orange-800 font-semibold"
                        : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 border ${
                        isSelected
                          ? "bg-orange-600 border-orange-600 text-white"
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
                placeholder="Add other amenity (e.g. Smart TV, Electric Kettle)"
                value={customAmenity}
                onChange={(e) => setCustomAmenity(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCustomAmenity();
                  }
                }}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
              <button
                type="button"
                onClick={addCustomAmenity}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition cursor-pointer"
              >
                Add
              </button>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || filteredFloors.length === 0}
              className="px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold shadow-md shadow-orange-600/20 flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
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
      </div>
    </div>
  );
};
