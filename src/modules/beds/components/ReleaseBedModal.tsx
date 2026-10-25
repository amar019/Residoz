import React, { useState } from "react";
import { X, UserMinus, Loader2 } from "lucide-react";
import type { Bed } from "../../../types/roomBed.types";
import { releaseBedAPI } from "../bedsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";

interface ReleaseBedModalProps {
  isOpen: boolean;
  onClose: () => void;
  bed: Bed | null;
  occupantName?: string;
  onSuccess: () => void;
}

export const ReleaseBedModal: React.FC<ReleaseBedModalProps> = ({
  isOpen,
  onClose,
  bed,
  occupantName,
  onSuccess,
}) => {
  const [remarks, setRemarks] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  if (!isOpen || !bed) return null;

  const residentName =
    occupantName ||
    (typeof bed.userId === "object" && bed.userId?.profile?.firstName
      ? `${bed.userId.profile.firstName} ${bed.userId.profile.lastName || ""}`.trim()
      : typeof bed.allocation?.userId === "object" && bed.allocation.userId?.profile?.firstName
      ? `${bed.allocation.userId.profile.firstName} ${bed.allocation.userId.profile.lastName || ""}`.trim()
      : typeof bed.userId === "object" && bed.userId?.mobile
      ? bed.userId.mobile
      : "Current Resident");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    setIsSubmitting(true);
    try {
      const res = await releaseBedAPI(bed._id, {
        remarks: remarks.trim() || undefined,
      });

      if (res.success) {
        showToastSuccess(`Bed "${bed.bedNumber}" released successfully! Now AVAILABLE.`);
        onSuccess();
        onClose();
      } else {
        setFormError(res.message || "Failed to release bed.");
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to release bed");
      setFormError(msg);
      showErrorAlert("Release Failed", msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-[#E8E0D8] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-[#E8E0D8]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-100">
              <UserMinus size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#111827]">Release Occupied Bed</h2>
              <p className="text-xs text-slate-500">De-allocate resident from Bed {bed.bedNumber}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {formError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {formError}
            </div>
          )}

          {/* Allocation Details Summary */}
          <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8E0D8] space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-600 font-medium">Bed Identifier:</span>
              <span className="font-bold text-[#111827]">{bed.bedNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600 font-medium">Assigned Resident:</span>
              <span className="font-bold text-[#111827]">{residentName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600 font-medium">Current Status:</span>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#F0D8C0]/50 text-[#285F49] border border-[#E8E0D8]">
                {bed.status}
              </span>
            </div>
          </div>

          {/* Remarks */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">
              Release Reason / Remarks <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <textarea
              rows={3}
              placeholder="e.g. Resident completed checkout, key returned, dues cleared"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E0D8] text-xs text-[#111827] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#285F49]/10 focus:border-[#285F49]"
            />
          </div>

          {/* Actions */}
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
              className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-md shadow-rose-600/20 flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Releasing Bed...</span>
                </>
              ) : (
                <span>Confirm Bed Release</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
