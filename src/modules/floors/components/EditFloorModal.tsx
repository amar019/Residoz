import React, { useState, useEffect } from "react";
import { X, Layers, Loader2 } from "lucide-react";
import type { Floor, EntityStatus } from "../../../types/roomBed.types";
import { updateFloorAPI } from "../floorsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";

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
  existingFloorNumbers = [],
  onSuccess,
}) => {
  const [floorNumber, setFloorNumber] = useState<number>(0);
  const [name, setName] = useState("");
  const [status, setStatus] = useState<EntityStatus>("ACTIVE");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && floor) {
      setFloorNumber(floor.floorNumber ?? 0);
      setName(floor.name || "");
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

    // Check unique floor number if changed
    if (
      floorNumber !== floor.floorNumber &&
      existingFloorNumbers.includes(floorNumber)
    ) {
      setFormError(
        `Floor number ${floorNumber} already exists in this building. Floor numbers must be unique.`,
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await updateFloorAPI(floor._id, {
        floorNumber: Number(floorNumber),
        name: name.trim(),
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200/90 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center border border-orange-100">
              <Layers size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Edit Floor</h2>
              <p className="text-xs text-slate-500">Update floor level details and status</p>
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
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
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
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
            </div>
          </div>

          {/* Status */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">Status</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setStatus("ACTIVE")}
                className={`py-2 rounded-xl text-xs font-bold transition border cursor-pointer ${
                  status === "ACTIVE"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                ACTIVE
              </button>
              <button
                type="button"
                onClick={() => setStatus("INACTIVE")}
                className={`py-2 rounded-xl text-xs font-bold transition border cursor-pointer ${
                  status === "INACTIVE"
                    ? "bg-rose-50 text-rose-700 border-rose-300"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                INACTIVE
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
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold shadow-md shadow-orange-600/20 flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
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
