import React, { useState, useEffect } from "react";
import { Building2, Loader2 } from "lucide-react";
import type { Property } from "../../../types/property.types";
import { createBuildingAPI } from "../buildingsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";
import { Modal } from "../../../components/common/Modal";

interface CreateBuildingModalProps {
  isOpen: boolean;
  onClose: () => void;
  properties: Property[];
  defaultPropertyId?: string;
  onSuccess: () => void;
}

export const CreateBuildingModal: React.FC<CreateBuildingModalProps> = ({
  isOpen,
  onClose,
  properties,
  defaultPropertyId,
  onSuccess,
}) => {
  const [propertyId, setPropertyId] = useState(defaultPropertyId || "");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setPropertyId(defaultPropertyId || (properties.length > 0 ? properties[0]._id : ""));
      setName("");
      setDescription("");
      setFormError(null);
    }
  }, [isOpen, defaultPropertyId, properties]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!propertyId) {
      setFormError("Please select a property.");
      return;
    }
    if (!name.trim()) {
      setFormError("Building name is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createBuildingAPI({
        propertyId,
        name: name.trim(),
        description: description.trim() || undefined,
      });

      if (res.success) {
        showToastSuccess(`Building "${res.data.name}" created successfully!`);
        onSuccess();
        onClose();
      } else {
        setFormError(res.message || "Failed to create building.");
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to create building");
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
      title="Add New Building"
      subtitle="Create a building / wing within a property"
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
          <label className="text-xs font-bold text-slate-700">
            Select Property <span className="text-rose-500">*</span>
          </label>
          <select
            value={propertyId}
            onChange={(e) => setPropertyId(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] bg-white text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D]"
          >
            <option value="" disabled>
              -- Choose Property --
            </option>
            {properties.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name} ({p.address?.city || "PG Branch"})
              </option>
            ))}
          </select>
        </div>

        {/* Building Name */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700">
            Building Name / Label <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Block A, Main Wing, Tower 1"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] text-xs text-[#17251D] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] bg-white"
          />
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700">
            Description <span className="text-slate-400 font-normal">(Optional)</span>
          </label>
          <textarea
            rows={3}
            placeholder="e.g. 4-floor residential block near dining hall"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] text-xs text-[#17251D] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] bg-white"
          />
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
                <span>Creating...</span>
              </>
            ) : (
              <span>Create Building</span>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};
