import React, { useState, useEffect } from "react";
import { XCircle, AlertCircle, RefreshCw } from "lucide-react";
import { Modal } from "../../../../components/common/Modal";
import type { Listing } from "../../../../types/listing.types";
import { useRejectListingMutation } from "../../../../Redux/services/residozApi";
import { showToastSuccess, showToastError } from "../../../../lib/sweetalert";
import { extractApiErrorMessage } from "../../../../utils/apiErrorHandler";
import { getListingMobile } from "./listingUtils";

interface ListingRejectModalProps {
  isOpen: boolean;
  onClose: () => void;
  listing: Listing | null;
  onSuccess?: () => void;
}

const PRESET_REASONS = [
  "Invalid phone number or incomplete location details",
  "Duplicate submission of an existing property",
  "Low quality photos or insufficient property information",
  "Commercial property / not a PG",
  "Property owner requested withdrawal",
  "Violates Residoz platform listing guidelines",
];

export const ListingRejectModal: React.FC<ListingRejectModalProps> = ({
  isOpen,
  onClose,
  listing,
  onSuccess,
}) => {
  const [rejectListing, { isLoading }] = useRejectListingMutation();
  const [rejectionReason, setRejectionReason] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setRejectionReason(
        listing?.rejectionReason || "Invalid phone number or incomplete location details"
      );
      setErrorMsg(null);
    }
  }, [isOpen, listing]);

  if (!listing) return null;

  const listingTitle = listing.pgName || listing.name || "Untitled PG";
  const listingId = listing._id || listing.id || "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    try {
      const res = await rejectListing({
        listingId,
        payload: {
          rejectionReason: rejectionReason.trim() || undefined,
        },
      }).unwrap();

      if (res.success || (res as any)?.status === "REJECTED" || res) {
        showToastSuccess("Listing Rejected", `"${listingTitle}" has been rejected.`);
        onSuccess?.();
        onClose();
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to reject listing");
      setErrorMsg(msg);
      showToastError("Rejection Failed", msg);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="max-w-md"
      title={
        <div className="flex items-center gap-2.5 text-[#17251D]">
          <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-200 shrink-0">
            <XCircle size={18} />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#17251D]">Reject PG Listing</h3>
            <p className="text-xs text-slate-500 font-normal">
              Review and specify rejection rationale
            </p>
          </div>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 font-sans text-xs">
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-2">
            <AlertCircle size={15} className="shrink-0 mt-0.5 text-rose-600" />
            <span className="text-xs leading-relaxed">{errorMsg}</span>
          </div>
        )}

        {/* Listing preview banner */}
        <div className="p-3 rounded-xl bg-[#F5F1E8] border border-[#D9DED7] space-y-1">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
            Target Submission
          </div>
          <div className="text-sm font-bold text-[#17251D] truncate">{listingTitle}</div>
          <div className="text-xs text-slate-600 flex items-center gap-2">
            <span>Owner: {listing.ownerName || listing.contact?.name || "—"}</span>
            <span>•</span>
            <span>Phone: {getListingMobile(listing) || "—"}</span>
          </div>
        </div>

        {/* Reason Presets */}
        <div className="space-y-1.5">
          <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wide">
            Quick Reason Presets
          </label>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_REASONS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setRejectionReason(preset)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all text-left ${
                  rejectionReason === preset
                    ? "bg-rose-100 text-rose-800 border border-rose-300 font-bold"
                    : "bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200"
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Reason Textarea */}
        <div className="space-y-1.5">
          <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wide">
            Rejection Reason <span className="text-slate-400 font-normal">(Optional)</span>
          </label>
          <textarea
            rows={3}
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            placeholder="Explain why this listing is being rejected..."
            className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 text-xs text-[#17251D] placeholder:text-slate-400 bg-white resize-none"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 rounded-xl border border-[#D9DED7] text-slate-700 hover:bg-slate-50 font-bold text-xs transition-all disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isLoading}
            className="px-4.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-rose-600/20 transition-all disabled:opacity-50 cursor-pointer"
          >
            {isLoading ? (
              <>
                <RefreshCw size={13} className="animate-spin" />
                <span>Rejecting...</span>
              </>
            ) : (
              <>
                <XCircle size={14} />
                <span>Confirm Rejection</span>
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};

