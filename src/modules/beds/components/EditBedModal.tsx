import React, { useState, useEffect } from "react";
import { BedDouble, Loader2 } from "lucide-react";
import type { Bed } from "../../../types/roomBed.types";
import { useUpdateBedMutation } from "../../../Redux/services/residozApi";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";
import { Modal } from "../../../components/common/Modal";

interface EditBedModalProps {
  isOpen: boolean;
  onClose: () => void;
  bed: Bed | null;
  onSuccess: () => void;
}

export const EditBedModal: React.FC<EditBedModalProps> = ({
  isOpen,
  onClose,
  bed,
  onSuccess,
}) => {
  const [bedNumber, setBedNumber] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [updateBed] = useUpdateBedMutation();

  useEffect(() => {
    if (isOpen && bed) {
      setBedNumber(bed.bedNumber || "");
      setFormError(null);
    }
  }, [isOpen, bed]);

  if (!isOpen || !bed) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmed = bedNumber.trim();
    if (!trimmed) {
      setFormError("Bed number is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await updateBed({
        bedId: bed._id,
        payload: {
          bedNumber: trimmed,
        },
      }).unwrap();

      if (res.success) {
        showToastSuccess(`Bed updated to "${res.data.bedNumber}"!`);
        onSuccess();
        onClose();
      } else {
        setFormError(res.message || "Failed to update bed.");
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to update bed");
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
      title="Edit Bed"
      subtitle="Update bed identification"
      icon={BedDouble}
      maxWidth="max-w-md"
      preventClose={isSubmitting}
    >
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        {formError && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {formError}
          </div>
        )}

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700">
            Bed Number <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={bedNumber}
            onChange={(e) => setBedNumber(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] bg-white"
          />
        </div>

        {/* Current Status Note */}
        <div className="p-3 rounded-xl bg-[#F5F1E8] border border-[#D9DED7] text-[11px] text-slate-600 flex justify-between items-center">
          <span className="font-semibold">Current Bed Status:</span>
          <span className="font-bold text-[#17251D]">{bed.status}</span>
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
