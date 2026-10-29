import React, { useState, useEffect } from "react";
import {
  RotateCcw,
  CheckCircle2,
  X,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { Modal } from "../../../components/common/Modal";
import { useAppDispatch, useAppSelector } from "../../../Redux/store";
import { updateEnquiryStatusThunk } from "../enquirySlice";
import type { Enquiry, EnquiryStatus } from "../../../types/enquiry.types";
import {
  showToastSuccess,
  showToastError,
} from "../../../lib/sweetalert";

interface EnquiryChangeStatusModalProps {
  isOpen: boolean;
  enquiry: Enquiry | null;
  onClose: () => void;
  onStatusUpdated?: () => void;
}

interface StatusOption {
  status: EnquiryStatus;
  label: string;
  subtitle: string;
  dotColor: string;
  activeBorder: string;
  activeRing: string;
  activeBg: string;
  activeCheckColor: string;
}

const STATUS_OPTIONS: StatusOption[] = [
  {
    status: "OPEN",
    label: "Open",
    subtitle: "Awaiting Action",
    dotColor: "bg-blue-600",
    activeBorder: "border-blue-500",
    activeRing: "ring-2 ring-blue-400",
    activeBg: "bg-blue-50/50",
    activeCheckColor: "text-blue-600",
  },
  {
    status: "IN_PROGRESS",
    label: "In Progress",
    subtitle: "Under Investigation",
    dotColor: "bg-amber-500",
    activeBorder: "border-amber-500",
    activeRing: "ring-2 ring-amber-400",
    activeBg: "bg-amber-50/50",
    activeCheckColor: "text-amber-600",
  },
  {
    status: "RESOLVED",
    label: "Resolved",
    subtitle: "Issue Solved & Fixed",
    dotColor: "bg-emerald-600",
    activeBorder: "border-emerald-500",
    activeRing: "ring-2 ring-emerald-400",
    activeBg: "bg-emerald-50/50",
    activeCheckColor: "text-emerald-600",
  },
  {
    status: "CLOSED",
    label: "Closed",
    subtitle: "Concluded & Archived",
    dotColor: "bg-slate-500",
    activeBorder: "border-slate-500",
    activeRing: "ring-2 ring-slate-400",
    activeBg: "bg-slate-100/70",
    activeCheckColor: "text-slate-600",
  },
];

export const EnquiryChangeStatusModal: React.FC<EnquiryChangeStatusModalProps> = ({
  isOpen,
  enquiry,
  onClose,
  onStatusUpdated,
}) => {
  const dispatch = useAppDispatch();
  const { isUpdatingStatus } = useAppSelector((state) => state.enquiry);

  const [selectedStatus, setSelectedStatus] = useState<EnquiryStatus>("OPEN");
  const [statusNote, setStatusNote] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Initialize selectedStatus when enquiry changes
  useEffect(() => {
    if (enquiry) {
      // Default selected target status to next logical step or current status
      setSelectedStatus(enquiry.status);
      setStatusNote("");
      setErrorMessage(null);
    }
  }, [enquiry, isOpen]);

  // Handle ESC key to dismiss
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !enquiry) return null;

  const currentStatusOption = STATUS_OPTIONS.find(
    (opt) => opt.status === enquiry.status
  ) || {
    status: enquiry.status,
    label: enquiry.status,
    dotColor: "bg-slate-500",
  };

  const selectedOption = STATUS_OPTIONS.find(
    (opt) => opt.status === selectedStatus
  ) || STATUS_OPTIONS[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enquiry?._id) return;

    if (selectedStatus === enquiry.status && !statusNote.trim()) {
      setErrorMessage("Please select a different target status or provide a note.");
      return;
    }

    setErrorMessage(null);

    const result = await dispatch(
      updateEnquiryStatusThunk({
        enquiryId: enquiry._id,
        payload: {
          status: selectedStatus,
          message: statusNote.trim() || undefined,
        },
      })
    );

    if (updateEnquiryStatusThunk.fulfilled.match(result)) {
      showToastSuccess(`Status updated to ${selectedOption.label}`);
      if (onStatusUpdated) onStatusUpdated();
      onClose();
    } else {
      const err = (result.payload as string) || "Failed to update enquiry status";
      setErrorMessage(err);
      showToastError(err);
    }
  };

  return (
    <Modal
      isOpen={isOpen && Boolean(enquiry)}
      onClose={onClose}
      title="Change Enquiry Status"
      subtitle={`Enquiry: ${enquiry.title || "Request"} · Current: ${currentStatusOption.label}`}
      icon={RotateCcw}
      maxWidth="max-w-md"
      preventClose={isUpdatingStatus}
    >
      <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          {/* Target Status Grid */}
          <div>
            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-2.5">
              SELECT TARGET STATUS
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              {STATUS_OPTIONS.map((option) => {
                const isSelected = selectedStatus === option.status;
                const isCurrent = enquiry.status === option.status;

                return (
                  <button
                    type="button"
                    key={option.status}
                    onClick={() => {
                      setSelectedStatus(option.status);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    className={`relative p-3.5 text-left rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? `${option.activeBorder} ${option.activeRing} ${option.activeBg} shadow-xs`
                        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50"
                    }`}
                  >
                    {/* Top row: dot + label + optional badge/check */}
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${option.dotColor}`}
                        />
                        <span className="text-xs font-bold text-slate-900 truncate">
                          {option.label}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {isCurrent && (
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                            Current
                          </span>
                        )}
                        {isSelected && (
                          <CheckCircle2
                            size={14}
                            className={option.activeCheckColor}
                          />
                        )}
                      </div>
                    </div>

                    {/* Subtitle */}
                    <p className="text-[11px] text-slate-400 truncate pl-3.5">
                      {option.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Status Note Input */}
          <div>
            <label
              htmlFor="status-note-input"
              className="block text-xs font-semibold text-slate-600 mb-1.5"
            >
              Status Note <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <input
              id="status-note-input"
              type="text"
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              placeholder='e.g., "Plumber dispatched to fix pipe"'
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#285F49]/20 focus:border-[#285F49] transition"
            />
          </div>

          {/* Error Message */}
          {errorMessage && (
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              <AlertCircle size={14} className="shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isUpdatingStatus}
              className="flex-1 h-10 rounded-xl bg-white hover:bg-[#FAF7F2] text-slate-700 text-xs font-semibold transition cursor-pointer border border-[#E8E0D8]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isUpdatingStatus}
              className="flex-1 h-10 rounded-xl bg-[#285F49] hover:bg-[#1E4837] active:bg-[#163629] text-white text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md shadow-[#285F49]/20 disabled:opacity-50"
            >
              {isUpdatingStatus ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Updating...</span>
                </>
              ) : (
                <>
                  <RotateCcw size={14} />
                  <span>Update Status</span>
                </>
              )}
            </button>
          </div>
        </form>
    </Modal>
  );
};

export default EnquiryChangeStatusModal;

