import React, { useState, useEffect } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import type { Room, RoomStatus } from "../../../types/roomBed.types";
import { updateRoomStatusAPI } from "../roomsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";
import { Modal } from "../../../components/common/Modal";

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
        setFormError(res.message || "Failed to update status.");
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to update room status");
      setFormError(msg);
      showErrorAlert("Status Update Failed", msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Change Room Status"
      subtitle={`Room ${room.roomNumber}`}
      icon={AlertCircle}
      maxWidth="max-w-md"
      preventClose={isSubmitting}
    >
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        {formError && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {formError}
          </div>
        )}

        {/* Status Options */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700">Operational Status</label>
          <div className="space-y-2">
            {[
              {
                value: "ACTIVE" as RoomStatus,
                label: "ACTIVE",
                desc: "Room is ready and available for allocations",
                color: "border-[#285F49] bg-emerald-50/50 text-[#285F49]",
              },
              {
                value: "UNDER_MAINTENANCE" as RoomStatus,
                label: "UNDER_MAINTENANCE",
                desc: "Temporarily blocked for repairs, painting or cleaning",
                color: "border-amber-500 bg-amber-50/50 text-amber-800",
              },
              {
                value: "INACTIVE" as RoomStatus,
                label: "INACTIVE",
                desc: "Completely decommissioned and not visible for resident allocation",
                color: "border-rose-500 bg-rose-50/50 text-rose-800",
              },
            ].map((opt) => (
              <label
                key={opt.value}
                className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${
                  status === opt.value
                    ? `${opt.color} shadow-xs font-semibold`
                    : "border-[#E8E0D8] bg-white hover:bg-[#FAF7F2] text-slate-700"
                }`}
              >
                <input
                  type="radio"
                  name="roomStatus"
                  value={opt.value}
                  checked={status === opt.value}
                  onChange={() => setStatus(opt.value)}
                  className="mt-0.5 text-[#285F49] focus:ring-[#285F49]"
                />
                <div className="text-xs">
                  <div className="font-bold">{opt.label}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</div>
                </div>
              </label>
            ))}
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
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E0D8] text-xs text-[#111827] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#285F49]/15 focus:border-[#285F49] bg-white"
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
    </Modal>
  );
};

export default UpdateRoomStatusModal;
