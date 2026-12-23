import React, { useState, useEffect } from "react";
import {
  Sliders,
  AlertCircle,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import type { RentBill, UpdateBillChargesDTO } from "../../../types/rent.types";
import { updateBillChargesAPI } from "../rentsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";
import { Modal } from "../../../components/common/Modal";
import { formatMonthPeriodLabel } from "./RentBillStatusBadge";

interface AdjustChargesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (updatedBill: RentBill) => void;
  bill: RentBill | null;
}

export const AdjustChargesModal: React.FC<AdjustChargesModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  bill,
}) => {
  const [additionalCharges, setAdditionalCharges] = useState<number | "">("");
  const [additionalChargesReason, setAdditionalChargesReason] = useState<string>("");
  const [discountAmount, setDiscountAmount] = useState<number | "">("");
  const [discountReason, setDiscountReason] = useState<string>("");
  const [lateFee, setLateFee] = useState<number | "">("");
  const [notes, setNotes] = useState<string>("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Initialize fields from current bill
  useEffect(() => {
    if (bill && isOpen) {
      setAdditionalCharges(bill.additionalCharges ?? "");
      setAdditionalChargesReason(bill.additionalChargesReason ?? "");
      setDiscountAmount(bill.discountAmount ?? "");
      setDiscountReason(bill.discountReason ?? "");
      setLateFee(bill.lateFee ?? "");
      setNotes(bill.notes ?? "");
      setErrorMessage(null);
    }
  }, [bill, isOpen]);

  if (!isOpen || !bill) return null;

  // Real-time recalculated total simulation
  const numAdd = typeof additionalCharges === "number" ? additionalCharges : 0;
  const numDisc = typeof discountAmount === "number" ? discountAmount : 0;
  const numLate = typeof lateFee === "number" ? lateFee : 0;

  const subtotal =
    (bill.baseRent || 0) +
    (bill.maintenanceFee ?? bill.maintenanceAmount ?? 0) +
    (bill.utilityFee || 0);

  const projectedTotal = Math.max(0, subtotal + numAdd + numLate - numDisc);
  const projectedBalance = Math.max(0, projectedTotal - (bill.paidAmount || 0));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const payload: UpdateBillChargesDTO = {
      additionalCharges: numAdd,
      additionalChargesReason: additionalChargesReason.trim() || undefined,
      discountAmount: numDisc,
      discountReason: discountReason.trim() || undefined,
      lateFee: numLate,
      notes: notes.trim() || undefined,
    };

    setIsSubmitting(true);
    try {
      const res = await updateBillChargesAPI(bill._id, payload);
      if (res.success && res.data) {
        showToastSuccess("Charges & Adjustments Updated", `Bill #${bill.billNumber || bill._id.slice(-6)}`);
        onSuccess(res.data);
        onClose();
      } else {
        setErrorMessage(res.message || "Failed to update charges.");
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to update bill charges");
      setErrorMessage(msg);
      showErrorAlert("Charge Update Failed", msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const residentName =
    typeof bill.userId === "object" && bill.userId?.profile
      ? `${bill.userId.profile.firstName || ""} ${bill.userId.profile.lastName || ""}`.trim()
      : "Resident";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Modify Charges & Discounts"
      subtitle={`Billing Month: ${formatMonthPeriodLabel(bill.monthPeriod)} • Fine-tune extra fees and discounts`}
      icon={Sliders}
      maxWidth="max-w-lg"
      preventClose={isSubmitting}
    >
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        {/* Target Bill Info */}
        <div className="p-3 bg-[#F5F1E8] border border-[#D9DED7] rounded-2xl flex items-center justify-between text-xs">
          <div>
            <p className="font-bold text-[#17251D]">{residentName}</p>
            <p className="text-slate-500">
              {formatMonthPeriodLabel(bill.monthPeriod)} • Base Rent: ₹{bill.baseRent.toLocaleString("en-IN")}
            </p>
          </div>
          <div className="text-right">
            <span className="font-bold text-slate-800">
              Current Total: ₹{bill.totalAmount.toLocaleString()}
            </span>
            <p className="text-slate-500">
              Paid: ₹{(bill.paidAmount || 0).toLocaleString()}
            </p>
          </div>
        </div>

        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle size={16} className="text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Additional Charges */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Additional Charges (INR)
            </label>
            <input
              type="number"
              min="0"
              value={additionalCharges}
              onChange={(e) => {
                const val = e.target.value;
                setAdditionalCharges(val === "" ? "" : Number(val));
              }}
              placeholder="0"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] text-xs font-semibold text-slate-800 bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Charges Reason
            </label>
            <input
              type="text"
              value={additionalChargesReason}
              onChange={(e) => setAdditionalChargesReason(e.target.value)}
              placeholder="e.g. AC Repair, Guest Stay"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] text-xs font-medium text-slate-800 bg-white"
            />
          </div>
        </div>

        {/* Concessions / Discounts */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Concession / Discount (INR)
            </label>
            <input
              type="number"
              min="0"
              value={discountAmount}
              onChange={(e) => {
                const val = e.target.value;
                setDiscountAmount(val === "" ? "" : Number(val));
              }}
              placeholder="0"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] text-xs font-semibold text-slate-800 bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Discount Reason
            </label>
            <input
              type="text"
              value={discountReason}
              onChange={(e) => setDiscountReason(e.target.value)}
              placeholder="e.g. Early Sign-up, Referral"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] text-xs font-medium text-slate-800 bg-white"
            />
          </div>
        </div>

        {/* Late Fee */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
            Late Fee (INR)
          </label>
          <input
            type="number"
            min="0"
            value={lateFee}
            onChange={(e) => {
              const val = e.target.value;
              setLateFee(val === "" ? "" : Number(val));
            }}
            placeholder="0"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] text-xs font-semibold text-slate-800 bg-white"
          />
        </div>

        {/* Internal Notes */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
            Internal Adjustment Notes
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Document why adjustments were applied"
            className="w-full px-3.5 py-2 rounded-xl border border-[#D9DED7] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] text-xs font-medium text-slate-800 bg-white"
          />
        </div>

        {/* Real-time Recalculated Summary Banner */}
        <div className="p-3.5 bg-[#F5F1E8] border border-[#D9DED7] rounded-2xl text-xs space-y-2">
          <span className="font-bold text-[#17251D] block">Recalculated Bill Preview</span>
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div>
              <span className="text-slate-600 font-medium">Subtotal (Rent+Maint):</span>
              <span className="font-semibold text-slate-800 ml-1">
                ₹{subtotal.toLocaleString()}
              </span>
            </div>
            <div>
              <span className="text-slate-600 font-medium">New Total:</span>
              <span className="font-bold text-[#17251D] ml-1">
                ₹{projectedTotal.toLocaleString()}
              </span>
            </div>
            <div className="pt-2 border-t border-[#D9DED7] col-span-2">
              <span className="text-[#28513D] font-semibold">New Balance Due:</span>
              <span className="font-extrabold text-[#28513D] ml-1">
                ₹{projectedBalance.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#D9DED7]">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl border border-[#D9DED7] text-slate-600 hover:bg-[#F5F1E8] text-xs font-semibold transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold shadow-md shadow-[#28513D]/20 flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <CheckCircle2 size={15} />
                Save & Recalculate
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};
