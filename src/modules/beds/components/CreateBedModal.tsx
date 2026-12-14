import React, { useState, useEffect } from "react";
import { BedDouble, Loader2 } from "lucide-react";
import type { Room, Bed } from "../../../types/roomBed.types";
import { useCreateBedMutation } from "../../../Redux/services/residozApi";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";
import { Modal } from "../../../components/common/Modal";

interface CreateBedModalProps {
  isOpen: boolean;
  onClose: () => void;
  room: Room | null;
  existingBeds?: Bed[];
  existingBedNumbers?: string[];
  onSuccess: () => void;
}

export const CreateBedModal: React.FC<CreateBedModalProps> = ({
  isOpen,
  onClose,
  room,
  existingBeds = [],
  existingBedNumbers: providedBedNumbers,
  onSuccess,
}) => {
  const [bedNumber, setBedNumber] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [createBed] = useCreateBedMutation();

  const existingBedNumbers = providedBedNumbers
    ? providedBedNumbers.map((s) => s.toLowerCase().trim())
    : existingBeds.map((b) => b.bedNumber.toLowerCase().trim());

  useEffect(() => {
    if (isOpen && room) {
      // Propose next bed number e.g. "Bed 1", "Bed 2"
      const totalExisting = providedBedNumbers ? providedBedNumbers.length : existingBeds.length;
      const nextNum = totalExisting + 1;
      setBedNumber(`Bed ${nextNum}`);
      setFormError(null);
    }
  }, [isOpen, room, existingBeds, providedBedNumbers]);

  if (!isOpen || !room) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmed = bedNumber.trim();
    if (!trimmed) {
      setFormError("Bed number is required.");
      return;
    }

    if (existingBedNumbers.includes(trimmed.toLowerCase())) {
      setFormError(`A bed named "${trimmed}" already exists in this room.`);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createBed({
        roomId: room._id,
        bedNumber: trimmed,
      }).unwrap();

      if (res.success) {
        showToastSuccess(`Bed "${res.data.bedNumber}" created in Room ${room.roomNumber}!`);
        onSuccess();
        onClose();
      } else {
        setFormError(res.message || "Failed to create bed.");
      }
    } catch (err: any) {
      const code =
        err?.data?.error?.code ||
        err?.data?.code ||
        err?.response?.data?.error?.code ||
        err?.response?.data?.code;
      if (code === "PLAN_BED_LIMIT_EXCEEDED") {
        onClose();
        return;
      }
      const msg = extractApiErrorMessage(err, "Failed to create bed");
      setFormError(msg);
      showErrorAlert("Bed Creation Failed", msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Bed to Room"
      subtitle={`Room ${room.roomNumber} (${room.roomType})`}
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
            Bed Number / Identifier <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            placeholder="e.g. Bed 1, Bed A, B-1"
            value={bedNumber}
            onChange={(e) => setBedNumber(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] bg-white"
          />
        </div>

        {/* Room info note */}
        <div className="p-3 rounded-xl bg-[#F5F1E8] border border-[#D9DED7] text-[11px] text-slate-600 space-y-1">
          <div className="flex justify-between">
            <span className="font-semibold">Configured Sharing Capacity:</span>
            <span className="font-bold text-[#17251D]">{room.sharingCount} beds</span>
          </div>
          <div className="flex justify-between">
            <span className="font-semibold">Current Beds in Room:</span>
            <span className="font-bold text-[#17251D]">{existingBedNumbers.length} beds</span>
          </div>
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
                <span>Adding...</span>
              </>
            ) : (
              <span>Add Bed</span>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};
