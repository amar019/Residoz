import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { UserMinus, Loader2 } from "lucide-react";
import type { Bed } from "../../../types/roomBed.types";
import { releaseBedAPI } from "../bedsAPI";
import { invalidateCacheTags } from "../../../Redux/services/residozApi";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess, showErrorAlert, showConfirmDialog } from "../../../lib/sweetalert";
import { Modal } from "../../../components/common/Modal";

interface ReleaseBedModalProps {
  isOpen: boolean;
  onClose: () => void;
  bed: Bed | null;
  onSuccess: () => void;
  occupantName?: string;
  roomNumber?: string;
  onOpenDepositRefund?: (depositInfo: any) => void;
}

export const ReleaseBedModal: React.FC<ReleaseBedModalProps> = ({
  isOpen,
  onClose,
  bed,
  onSuccess,
  occupantName,
  roomNumber,
  onOpenDepositRefund,
}) => {
  const navigate = useNavigate();
  const [remarks, setRemarks] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  if (!isOpen || !bed) return null;

  const residentName =
    occupantName ||
    (typeof bed.allocatedTo === "object" && bed.allocatedTo
      ? `${bed.allocatedTo.profile?.firstName || ""} ${bed.allocatedTo.profile?.lastName || ""}`.trim() ||
        bed.allocatedTo.mobile
      : "Resident");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    setIsSubmitting(true);
    try {
      const res = await releaseBedAPI(bed._id, {
        remarks: remarks.trim() || undefined,
      });

      const resData = (res as any)?.data?.data || (res as any)?.data || res;
      const requiresDepositSettlement = Boolean(
        resData?.requiresDepositSettlement || (res as any)?.requiresDepositSettlement
      );

      // Business Rule 3: Direct Bed Release API Response Handling
      if (requiresDepositSettlement) {
        // Do not assume bed has been released.
        // Preserve existing bed and deposit state.
        // Do not show a successful release message.
        const rawRedirectUrl =
          resData?.depositSettlementRedirectUrl ||
          (res as any)?.depositSettlementRedirectUrl ||
          (resData?.depositId ? `/deposits?depositId=${resData.depositId}` : `/deposits`);

        // Close release modal
        onClose();

        // Show settlement-required dialog linking to deposit settlement
        const proceedToSettlement = await showConfirmDialog({
          title: "Deposit Settlement Required",
          text: `Resident "${residentName}" in Bed "${bed.bedNumber}" has an active security deposit. You must settle this deposit before the bed can be released.`,
          confirmButtonText: "Proceed to Settlement",
          cancelButtonText: "Cancel",
          isDestructive: false,
        });

        if (proceedToSettlement) {
          if (onOpenDepositRefund) {
            onOpenDepositRefund(resData?.deposit || resData);
          } else {
            const cleanUrl = rawRedirectUrl.startsWith("/admin/deposits")
              ? rawRedirectUrl.replace("/admin/deposits", "/deposits")
              : rawRedirectUrl;
            navigate(cleanUrl);
          }
        }
        return;
      }

      if (res.success) {
        showToastSuccess(`Bed "${bed.bedNumber}" released and reset to AVAILABLE.`);
        // Invalidate both Redux Toolkit Query cache tags: ['deposits'] and ['beds']
        invalidateCacheTags(["deposits", "beds"]);
        onSuccess();
        onClose();
      } else {
        setFormError(res.message || "Failed to release bed.");
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to release bed");
      setFormError(msg);
      showErrorAlert("Bed Release Failed", msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Release Occupied Bed"
      subtitle={`De-allocate ${residentName} from Bed ${bed.bedNumber}${roomNumber ? ` (Room ${roomNumber})` : ""}`}
      icon={UserMinus}
      maxWidth="max-w-md"
      preventClose={isSubmitting}
    >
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
            <span className="font-bold text-[#111827]">
              {bed.bedNumber} {roomNumber ? `• Room ${roomNumber}` : ""}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600 font-medium">Assigned Resident:</span>
            <span className="font-bold text-[#111827]">{residentName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600 font-medium">Current Status:</span>
            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
              {bed.status}
            </span>
          </div>
        </div>

        {/* Lease Ending & Security Deposit Preservation Notice */}
        <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 text-amber-950 text-[11px] leading-relaxed space-y-1">
          <p className="font-bold text-amber-900">Allocation Termination & Deposit Preservation:</p>
          <p className="text-amber-800">
            Releasing this bed terminates the active lease allocation and immediately resets the bed status to <b>AVAILABLE</b>.
          </p>
          <p className="text-amber-800">
            Historical security deposit records remain safely preserved for move-out audit in <b>Finance &rarr; Security Deposits</b>.
          </p>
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
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E0D8] text-xs text-[#111827] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#285F49]/15 focus:border-[#285F49] bg-white"
          />
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E8E0D8]">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2.5 rounded-xl border border-[#E8E0D8] text-xs font-semibold text-slate-700 hover:bg-[#FAF7F2] transition cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 active:bg-rose-200 text-rose-700 border border-rose-300 text-xs font-bold shadow-xs flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={14} className="animate-spin text-rose-600" />
                <span>Releasing Bed...</span>
              </>
            ) : (
              <>
                <UserMinus size={14} className="text-rose-600" />
                <span>Confirm Bed Release</span>
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};
