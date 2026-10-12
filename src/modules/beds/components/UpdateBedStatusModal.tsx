import React, { useState, useEffect } from "react";
import { X, BedDouble, Loader2 } from "lucide-react";
import type { Bed, BedStatus } from "../../../types/roomBed.types";
import { updateBedStatusAPI } from "../bedsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";

interface UpdateBedStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  bed: Bed | null;
  onSuccess: () => void;
}

export const UpdateBedStatusModal: React.FC<UpdateBedStatusModalProps> = ({
  isOpen,
  onClose,
  bed,
  onSuccess,
}) => {
  const [status, setStatus] = useState<BedStatus>("AVAILABLE");
  const [remarks, setRemarks] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && bed) {
      setStatus(bed.status || "AVAILABLE");
      setRemarks("");
      setFormError(null);
    }
  }, [isOpen, bed]);

  if (!isOpen || !bed) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    setIsSubmitting(true);
    try {
      const res = await updateBedStatusAPI(bed._id, {
        status,
        remarks: remarks.trim() || undefined,
      });

      if (res.success) {
        showToastSuccess(`Bed "${bed.bedNumber}" status set to ${status}!`);
        onSuccess();
        onClose();
      } else {
        setFormError(res.message || "Failed to update bed status.");
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to update bed status");
      setFormError(msg);
      showErrorAlert("Status Change Failed", msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200/90 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center border border-orange-100">
              <BedDouble size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Change Bed Status</h2>
              <p className="text-xs text-slate-500">Bed: {bed.bedNumber}</p>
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

          {/* Status grid */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700">Select Bed Status</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setStatus("AVAILABLE")}
                className={`py-2.5 rounded-xl text-xs font-bold transition border cursor-pointer ${
                  status === "AVAILABLE"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-300 shadow-sm"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                AVAILABLE
              </button>
              <button
                type="button"
                onClick={() => setStatus("OCCUPIED")}
                className={`py-2.5 rounded-xl text-xs font-bold transition border cursor-pointer ${
                  status === "OCCUPIED"
                    ? "bg-blue-50 text-blue-700 border-blue-300 shadow-sm"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                OCCUPIED
              </button>
              <button
                type="button"
                onClick={() => setStatus("RESERVED")}
                className={`py-2.5 rounded-xl text-xs font-bold transition border cursor-pointer ${
                  status === "RESERVED"
                    ? "bg-purple-50 text-purple-700 border-purple-300 shadow-sm"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                RESERVED
              </button>
              <button
                type="button"
                onClick={() => setStatus("MAINTENANCE")}
                className={`py-2.5 rounded-xl text-xs font-bold transition border cursor-pointer ${
                  status === "MAINTENANCE"
                    ? "bg-amber-50 text-amber-700 border-amber-300 shadow-sm"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                MAINTENANCE
              </button>
            </div>
          </div>

          {/* Remarks */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">
              Remarks <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <textarea
              rows={3}
              placeholder="e.g. Bed frame maintenance completed, cleaned and sanitized"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
            />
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
                <span>Update Bed Status</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
