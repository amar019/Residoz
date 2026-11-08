import React, { useState, useEffect } from "react";
import { Building2, Loader2 } from "lucide-react";
import type { Building, EntityStatus } from "../../../types/roomBed.types";
import type { Property } from "../../../types/property.types";
import { updateBuildingAPI } from "../buildingsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";
import { Modal } from "../../../components/common/Modal";

interface EditBuildingModalProps {
  isOpen: boolean;
  onClose: () => void;
  building: Building | null;
  properties: Property[];
  onSuccess: () => void;
}

export const EditBuildingModal: React.FC<EditBuildingModalProps> = ({
  isOpen,
  onClose,
  building,
  properties,
  onSuccess,
}) => {
  const [propertyId, setPropertyId] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<EntityStatus>("ACTIVE");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && building) {
      const pId = typeof building.propertyId === "object" ? building.propertyId._id : building.propertyId;
      setPropertyId(pId || "");
      setName(building.name || "");
      setDescription(building.description || "");
      setStatus(building.status || "ACTIVE");
      setFormError(null);
    }
  }, [isOpen, building]);

  if (!isOpen || !building) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim()) {
      setFormError("Building name is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await updateBuildingAPI(building._id, {
        propertyId: propertyId || undefined,
        name: name.trim(),
        description: description.trim() || undefined,
        status,
      });

      if (res.success) {
        showToastSuccess(`Building "${res.data.name}" updated successfully!`);
        onSuccess();
        onClose();
      } else {
        setFormError(res.message || "Failed to update building.");
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to update building");
      setFormError(msg);
      showErrorAlert("Update Failed", msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Building"
      subtitle="Update building attributes and status"
      icon={Building2}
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
          <label className="text-xs font-bold text-slate-700">Property</label>
          <select
            value={propertyId}
            onChange={(e) => setPropertyId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] bg-white text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D]"
          >
            {properties.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        {/* Building Name */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700">
            Building Name <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] bg-white"
          />
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700">
            Description <span className="text-slate-400 font-normal">(Optional)</span>
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] text-xs text-[#17251D] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] bg-white"
          />
        </div>

        {/* Status Dropdown */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700">Operational Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as EntityStatus)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] bg-white text-xs font-semibold text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D]"
          >
            <option value="ACTIVE">ACTIVE</option>
            <option value="INACTIVE">INACTIVE</option>
            <option value="UNDER_MAINTENANCE">UNDER_MAINTENANCE</option>
          </select>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#D9DED7]">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2.5 rounded-xl border border-[#D9DED7] text-xs font-semibold text-slate-700 hover:bg-[#F5F1E8] transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold shadow-md shadow-[#28513D]/20 flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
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
    </Modal>
  );
};
