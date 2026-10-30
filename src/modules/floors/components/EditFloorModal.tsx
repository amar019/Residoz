import React, { useState, useEffect } from "react";
import { Layers, Loader2 } from "lucide-react";
import type { Floor, EntityStatus } from "../../../types/roomBed.types";
import { updateFloorAPI } from "../floorsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";
import { Modal } from "../../../components/common/Modal";

interface EditFloorModalProps {
  isOpen: boolean;
  onClose: () => void;
  floor: Floor | null;
  existingFloorNumbers?: number[];
  onSuccess: () => void;
}

export const EditFloorModal: React.FC<EditFloorModalProps> = ({
  isOpen,
  onClose,
  floor,
  onSuccess,
}) => {
  const [name, setName] = useState("");
  const [floorNumber, setFloorNumber] = useState<number>(0);
  const [status, setStatus] = useState<EntityStatus>("ACTIVE");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && floor) {
      setName(floor.name || "");
      setFloorNumber(floor.floorNumber ?? 0);
      setStatus(floor.status || "ACTIVE");
      setFormError(null);
    }
  }, [isOpen, floor]);

  if (!isOpen || !floor) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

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
      const res = await updateFloorAPI(floor._id, {
        name: name.trim(),
        floorNumber: Number(floorNumber),
        status,
      });

      if (res.success) {
        showToastSuccess(`Floor "${res.data.name}" updated successfully!`);
        onSuccess();
        onClose();
      } else {
        setFormError(res.message || "Failed to update floor.");
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to update floor");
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
      title="Edit Floor"
      subtitle="Update floor level details and status"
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
              onChange={(e) => setFloorNumber(parseInt(e.target.value, 10))}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E0D8] text-xs text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#285F49]/15 focus:border-[#285F49] bg-white"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">
              Floor Name / Label <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E0D8] text-xs text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#285F49]/15 focus:border-[#285F49] bg-white"
            />
          </div>
        </div>

        {/* Status Selection */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700">Status</label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setStatus("ACTIVE")}
              className={`flex-1 py-2 text-xs font-bold rounded-xl border transition cursor-pointer ${
                status === "ACTIVE"
                  ? "bg-[#285F49] text-white border-[#285F49] shadow-xs"
                  : "bg-[#FAF7F2] text-slate-600 border-[#E8E0D8] hover:bg-slate-100"
              }`}
            >
              ACTIVE
            </button>
            <button
              type="button"
              onClick={() => setStatus("INACTIVE")}
              className={`flex-1 py-2 text-xs font-bold rounded-xl border transition cursor-pointer ${
                status === "INACTIVE"
                  ? "bg-rose-600 text-white border-rose-600 shadow-xs"
                  : "bg-[#FAF7F2] text-slate-600 border-[#E8E0D8] hover:bg-slate-100"
              }`}
            >
              INACTIVE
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
    </Modal>
  );
};
