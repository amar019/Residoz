import React, { useState, useEffect } from "react";
import { X, Layers, Loader2 } from "lucide-react";
import type { Property } from "../../../types/property.types";
import type { Building } from "../../../types/roomBed.types";
import { createFloorAPI } from "../floorsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";

interface CreateFloorModalProps {
  isOpen: boolean;
  onClose: () => void;
  properties: Property[];
  buildings: Building[];
  defaultPropertyId?: string;
  defaultBuildingId?: string;
  existingFloorNumbers?: number[];
  onSuccess: () => void;
}

export const CreateFloorModal: React.FC<CreateFloorModalProps> = ({
  isOpen,
  onClose,
  properties,
  buildings,
  defaultPropertyId,
  defaultBuildingId,
  existingFloorNumbers = [],
  onSuccess,
}) => {
  const [propertyId, setPropertyId] = useState(defaultPropertyId || "");
  const [buildingId, setBuildingId] = useState(defaultBuildingId || "");
  const [floorNumber, setFloorNumber] = useState<number>(1);
  const [name, setName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Filter buildings for the selected property
  const filteredBuildings = buildings.filter((b) => {
    const propId = typeof b.propertyId === "object" ? b.propertyId._id : b.propertyId;
    return propId === propertyId;
  });

  useEffect(() => {
    if (isOpen) {
      const selectedProp = defaultPropertyId || (properties.length > 0 ? properties[0]._id : "");
      setPropertyId(selectedProp);

      const matchingBuildings = buildings.filter((b) => {
        const pId = typeof b.propertyId === "object" ? b.propertyId._id : b.propertyId;
        return pId === selectedProp;
      });

      const selectedBldg =
        defaultBuildingId || (matchingBuildings.length > 0 ? matchingBuildings[0]._id : "");
      setBuildingId(selectedBldg);

      // Suggest next unused floor number
      let nextNumber = 1;
      while (existingFloorNumbers.includes(nextNumber)) {
        nextNumber++;
      }
      setFloorNumber(nextNumber);
      setName(`Floor ${nextNumber}`);
      setFormError(null);
    }
  }, [isOpen, defaultPropertyId, defaultBuildingId, properties, buildings, existingFloorNumbers]);

  // Update building if selected property changes
  const handlePropertyChange = (newPropId: string) => {
    setPropertyId(newPropId);
    const newMatching = buildings.filter((b) => {
      const pId = typeof b.propertyId === "object" ? b.propertyId._id : b.propertyId;
      return pId === newPropId;
    });
    setBuildingId(newMatching.length > 0 ? newMatching[0]._id : "");
  };

  const handleFloorNumberChange = (num: number) => {
    setFloorNumber(num);
    if (!name || name.startsWith("Floor ")) {
      setName(`Floor ${num}`);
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
    if (floorNumber === undefined || isNaN(floorNumber)) {
      setFormError("A valid floor number is required.");
      return;
    }
    if (!name.trim()) {
      setFormError("Floor name is required.");
      return;
    }

    // Client-side unique floor number validation warning
    if (existingFloorNumbers.includes(floorNumber)) {
      setFormError(
        `Floor number ${floorNumber} already exists in this building. Floor numbers must be unique.`,
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createFloorAPI({
        propertyId,
        buildingId,
        floorNumber: Number(floorNumber),
        name: name.trim(),
      });

      if (res.success) {
        showToastSuccess(`Floor "${res.data.name}" created successfully!`);
        onSuccess();
        onClose();
      } else {
        setFormError(res.message || "Failed to create floor.");
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to create floor");
      setFormError(msg);
      showErrorAlert("Creation Failed", msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200/90 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center border border-orange-100">
              <Layers size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Add New Floor</h2>
              <p className="text-xs text-slate-500">Create a floor level within a building</p>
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
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {formError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {formError}
            </div>
          )}

          {/* Property Dropdown */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">
              Property <span className="text-rose-500">*</span>
            </label>
            <select
              value={propertyId}
              onChange={(e) => handlePropertyChange(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
            >
              <option value="" disabled>
                -- Choose Property --
              </option>
              {properties.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Building Dropdown */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">
              Building <span className="text-rose-500">*</span>
            </label>
            <select
              value={buildingId}
              onChange={(e) => setBuildingId(e.target.value)}
              required
              disabled={filteredBuildings.length === 0}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 disabled:bg-slate-50 disabled:text-slate-400"
            >
              {filteredBuildings.length === 0 ? (
                <option value="">No buildings found for selected property</option>
              ) : (
                filteredBuildings.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Floor Number & Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Floor Number <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min={0}
                max={99}
                value={floorNumber}
                onChange={(e) => handleFloorNumberChange(parseInt(e.target.value, 10))}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
              <span className="text-[10px] text-slate-400">0 for Ground Floor, 1 for 1st Floor</span>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">
                Floor Name / Label <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Ground Floor, 1st Floor"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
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
              disabled={isSubmitting || filteredBuildings.length === 0}
              className="px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold shadow-md shadow-orange-600/20 flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Creating...</span>
                </>
              ) : (
                <span>Create Floor</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
