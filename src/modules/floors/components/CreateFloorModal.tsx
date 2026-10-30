import React, { useState, useEffect } from "react";
import { Layers, Loader2 } from "lucide-react";
import type { Property } from "../../../types/property.types";
import type { Building } from "../../../types/roomBed.types";
import { createFloorAPI } from "../floorsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";
import { Modal } from "../../../components/common/Modal";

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
  onSuccess,
}) => {
  const [propertyId, setPropertyId] = useState("");
  const [buildingId, setBuildingId] = useState("");
  const [floorNumber, setFloorNumber] = useState<number>(0);
  const [name, setName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Filter buildings by selected property
  const filteredBuildings = buildings.filter((b) => {
    if (!propertyId) return false;
    const bPropId = typeof b.propertyId === "object" ? b.propertyId._id : b.propertyId;
    return bPropId === propertyId;
  });

  useEffect(() => {
    if (isOpen) {
      const pId = defaultPropertyId || (properties.length > 0 ? properties[0]._id : "");
      setPropertyId(pId);

      const matchingBldgs = buildings.filter((b) => {
        const bPropId = typeof b.propertyId === "object" ? b.propertyId._id : b.propertyId;
        return bPropId === pId;
      });

      const bId = defaultBuildingId || (matchingBldgs.length > 0 ? matchingBldgs[0]._id : "");
      setBuildingId(bId);

      setFloorNumber(0);
      setName("Ground Floor");
      setFormError(null);
    }
  }, [isOpen, defaultPropertyId, defaultBuildingId, properties, buildings]);

  const handlePropertyChange = (newPropId: string) => {
    setPropertyId(newPropId);
    const matchingBldgs = buildings.filter((b) => {
      const bPropId = typeof b.propertyId === "object" ? b.propertyId._id : b.propertyId;
      return bPropId === newPropId;
    });
    setBuildingId(matchingBldgs.length > 0 ? matchingBldgs[0]._id : "");
  };

  const handleFloorNumberChange = (num: number) => {
    setFloorNumber(num);
    if (!name || name.startsWith("Floor ") || name === "Ground Floor") {
      setName(num === 0 ? "Ground Floor" : `Floor ${num}`);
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
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add New Floor"
      subtitle="Create a floor level within a building"
      icon={Layers}
      maxWidth="max-w-lg"
      preventClose={isSubmitting}
    >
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
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E0D8] bg-white text-xs text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#285F49]/15 focus:border-[#285F49]"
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
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E0D8] bg-white text-xs text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#285F49]/15 focus:border-[#285F49] disabled:bg-slate-50 disabled:text-slate-400"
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

        {/* Floor Number & Label */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">
              Floor Number <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              value={floorNumber}
              onChange={(e) => handleFloorNumberChange(Number(e.target.value))}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E0D8] text-xs text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#285F49]/15 focus:border-[#285F49] bg-white"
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
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E0D8] text-xs text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#285F49]/15 focus:border-[#285F49] bg-white"
            />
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
            disabled={isSubmitting || filteredBuildings.length === 0}
            className="px-5 py-2.5 rounded-xl bg-[#285F49] hover:bg-[#1f4b39] text-white text-xs font-bold shadow-md shadow-[#285F49]/20 flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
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
    </Modal>
  );
};
