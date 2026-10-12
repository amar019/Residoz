import React, { useState, useEffect } from "react";
import { X, BedDouble, Loader2 } from "lucide-react";
import type { Room } from "../../../types/roomBed.types";
import { createBedAPI } from "../bedsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";

interface CreateBedModalProps {
  isOpen: boolean;
  onClose: () => void;
  room: Room | null;
  existingBedNumbers?: string[];
  onSuccess: () => void;
}

export const CreateBedModal: React.FC<CreateBedModalProps> = ({
  isOpen,
  onClose,
  room,
  existingBedNumbers = [],
  onSuccess,
}) => {
  const [bedNumber, setBedNumber] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && room) {
      // Suggest next bed number e.g. Bed 1, Bed 2 or A, B
      const currentCount = existingBedNumbers.length;
      const suggested = `Bed ${currentCount + 1}`;
      setBedNumber(suggested);
      setFormError(null);
    }
  }, [isOpen, room, existingBedNumbers]);

  if (!isOpen || !room) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!bedNumber.trim()) {
      setFormError("Bed number is required.");
      return;
    }

    if (existingBedNumbers.map((b) => b.toLowerCase()).includes(bedNumber.trim().toLowerCase())) {
      setFormError(`Bed "${bedNumber}" already exists in this room.`);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createBedAPI({
        roomId: room._id,
        bedNumber: bedNumber.trim(),
      });

      if (res.success) {
        showToastSuccess(`Bed "${res.data.bedNumber}" created in Room ${room.roomNumber}!`);
        onSuccess();
        onClose();
      } else {
        setFormError(res.message || "Failed to create bed.");
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to create bed");
      setFormError(msg);
      showErrorAlert("Bed Creation Failed", msg);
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
              <h2 className="text-base font-bold text-slate-900">Add Bed to Room</h2>
              <p className="text-xs text-slate-500">Room {room.roomNumber} ({room.roomType})</p>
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
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
            />
          </div>

          {/* Room info note */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-[11px] text-slate-600 space-y-1">
            <div className="flex justify-between">
              <span className="font-semibold">Configured Sharing Capacity:</span>
              <span className="font-bold text-slate-900">{room.sharingCount} beds</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold">Current Beds in Room:</span>
              <span className="font-bold text-slate-900">{existingBedNumbers.length} beds</span>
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
                  <span>Adding...</span>
                </>
              ) : (
                <span>Add Bed</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
