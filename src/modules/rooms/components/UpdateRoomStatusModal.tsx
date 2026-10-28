import React, { useState, useEffect } from "react";
import { X, AlertCircle, Loader2 } from "lucide-react";
import type { Room, RoomStatus } from "../../../types/roomBed.types";
import { updateRoomStatusAPI } from "../roomsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";

interface UpdateRoomStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  room: Room | null;
  onSuccess: () => void;
}

export const UpdateRoomStatusModal: React.FC<UpdateRoomStatusModalProps> = ({
  isOpen,
  onClose,
  room,
  onSuccess,
}) => {
  const [status, setStatus] = useState<RoomStatus>("ACTIVE");
  const [remarks, setRemarks] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && room) {
      setStatus(room.status || "ACTIVE");
      setRemarks(room.remarks || "");
      setFormError(null);
    }
  }, [isOpen, room]);

  if (!isOpen || !room) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    setIsSubmitting(true);
    try {
      const res = await updateRoomStatusAPI(room._id, {
        status,
        remarks: remarks.trim() || undefined,
      });

      if (res.success) {
        showToastSuccess(`Room "${room.roomNumber}" status set to ${status}`);
        onSuccess();
        onClose();
      } else {
        setFormError(res.message || "Failed to update room status.");
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to update room status");
      setFormError(msg);
      showErrorAlert("Status Change Failed", msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 md:p-6 transition-all"
      style={{
        backgroundColor: "rgba(20, 35, 30, 0.16)",
        backdropFilter: "blur(2.5px)",
        WebkitBackdropFilter: "blur(2.5px)",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="relative w-full max-w-md bg-white rounded-3xl shadow-[0_20px_50px_-12px_rgba(20,35,30,0.14),0_4px_16px_rgba(20,35,30,0.04)] border border-[#E8E0D8] overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-[#E8E0D8]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F7EEE5] text-[#285F49] flex items-center justify-center border border-[#E8E0D8]">
              <AlertCircle size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#111827]">Change Room Status</h2>
              <p className="text-xs text-slate-500">Room {room.roomNumber}</p>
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

          {/* Status Options */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700">Select Room Status</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setStatus("ACTIVE")}
                className={`py-2.5 rounded-xl text-xs font-bold transition border cursor-pointer ${
                  status === "ACTIVE"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-300 shadow-sm"
                    : "bg-[#FAF7F2] text-slate-700 border-[#E8E0D8] hover:bg-slate-100"
                }`}
              >
                ACTIVE
              </button>
              <button
                type="button"
                onClick={() => setStatus("INACTIVE")}
                className={`py-2.5 rounded-xl text-xs font-bold transition border cursor-pointer ${
                  status === "INACTIVE"
                    ? "bg-rose-50 text-rose-700 border-rose-300 shadow-sm"
                    : "bg-[#FAF7F2] text-slate-700 border-[#E8E0D8] hover:bg-slate-100"
                }`}
              >
                INACTIVE
              </button>
              <button
                type="button"
                onClick={() => setStatus("MAINTENANCE")}
                className={`py-2.5 rounded-xl text-xs font-bold transition border cursor-pointer ${
                  status === "MAINTENANCE"
                    ? "bg-amber-50 text-amber-700 border-amber-300 shadow-sm"
                    : "bg-[#FAF7F2] text-slate-700 border-[#E8E0D8] hover:bg-slate-100"
                }`}
              >
                MAINTENANCE
              </button>
            </div>
          </div>

          {/* Optional Remarks */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700">
              Remarks / Reason <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <textarea
              rows={3}
              placeholder="e.g. Painting work scheduled until Friday, AC repair required"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E0D8] text-xs text-[#111827] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#285F49]/10 focus:border-[#285F49]"
            />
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
                  <span>Updating...</span>
                </>
              ) : (
                <span>Update Status</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
