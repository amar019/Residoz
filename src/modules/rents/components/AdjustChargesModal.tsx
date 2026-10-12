import React, { useState, useMemo, useEffect } from "react";
import {
  X,
  Sliders,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Calculator,
} from "lucide-react";
import type { RentBill, UpdateBillChargesDTO } from "../../../types/rent.types";
import { updateBillChargesAPI } from "../rentsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";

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

  useEffect(() => {
    if (bill && isOpen) {
      setAdditionalCharges(bill.additionalCharges ?? "");
      setAdditionalChargesReason(bill.additionalChargesReason || "");
      setDiscountAmount(bill.discountAmount ?? "");
      setDiscountReason(bill.discountReason || "");
      setLateFee(bill.lateFee ?? "");
      setNotes(bill.notes || "");
      setErrorMessage(null);
    }
  }, [bill, isOpen]);

  // Recalculation preview
  const numAdditional = typeof additionalCharges === "number" ? additionalCharges : 0;
  const numDiscount = typeof discountAmount === "number" ? discountAmount : 0;
  const numLateFee = typeof lateFee === "number" ? lateFee : 0;

  const baseRent = bill?.baseRent || 0;
  const maintenance = bill?.maintenanceAmount || 0;
  const paidAmount = bill?.paidAmount || 0;

  const projectedTotal = useMemo(() => {
    return Math.max(0, baseRent + maintenance + numAdditional + numLateFee - numDiscount);
  }, [baseRent, maintenance, numAdditional, numLateFee, numDiscount]);

  const projectedBalance = useMemo(() => {
    return Math.max(0, projectedTotal - paidAmount);
  }, [projectedTotal, paidAmount]);

  if (!isOpen || !bill) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (numAdditional < 0 || numDiscount < 0 || numLateFee < 0) {
      setErrorMessage("Charges and discounts cannot be negative values.");
      return;
    }

    if (numAdditional > 0 && !additionalChargesReason.trim()) {
      setErrorMessage("Please specify a reason for the additional charges.");
      return;
    }

    if (numDiscount > 0 && !discountReason.trim()) {
      setErrorMessage("Please specify a reason for the discount.");
      return;
    }

    const payload: UpdateBillChargesDTO = {
      additionalCharges: numAdditional,
      additionalChargesReason: additionalChargesReason.trim() || undefined,
      discountAmount: numDiscount,
      discountReason: discountReason.trim() || undefined,
      lateFee: numLateFee,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-lg w-full overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 flex items-center justify-center text-orange-400">
              <Sliders size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold">Modify Charges & Discounts</h2>
              <p className="text-xs text-slate-300">
                Billing Cycle: {bill.monthPeriod} • Fine-tune extra fees and concessions
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-xl hover:bg-white/10 text-slate-300 hover:text-white transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Target Bill Info */}
          <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-2xl flex items-center justify-between text-xs">
            <div>
              <p className="font-bold text-slate-900">{residentName}</p>
              <p className="text-slate-500">
                Period: {bill.monthPeriod} • Base Rent: ₹{bill.baseRent.toLocaleString()}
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
                Additional Charges (₹)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-slate-400 text-xs">₹</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={additionalCharges}
                  onChange={(e) =>
                    setAdditionalCharges(e.target.value === "" ? "" : Number(e.target.value))
                  }
                  placeholder="0"
                  className="w-full pl-7 pr-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-xs font-medium"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Reason for Charges {numAdditional > 0 && <span className="text-rose-500">*</span>}
              </label>
              <input
                type="text"
                value={additionalChargesReason}
                onChange={(e) => setAdditionalChargesReason(e.target.value)}
                placeholder="e.g. AC electricity units, damage fine"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-xs font-medium"
              />
            </div>
          </div>

          {/* Discount */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Discount Amount (₹)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-slate-400 text-xs">₹</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={discountAmount}
                  onChange={(e) =>
                    setDiscountAmount(e.target.value === "" ? "" : Number(e.target.value))
                  }
                  placeholder="0"
                  className="w-full pl-7 pr-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-xs font-medium"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Discount Reason {numDiscount > 0 && <span className="text-rose-500">*</span>}
              </label>
              <input
                type="text"
                value={discountReason}
                onChange={(e) => setDiscountReason(e.target.value)}
                placeholder="e.g. Early payment concession, referral"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-xs font-medium"
              />
            </div>
          </div>

          {/* Late Fee */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Late Fee (₹)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-slate-400 text-xs">₹</span>
              <input
                type="number"
                min="0"
                step="any"
                value={lateFee}
                onChange={(e) =>
                  setLateFee(e.target.value === "" ? "" : Number(e.target.value))
                }
                placeholder="0"
                className="w-full pl-7 pr-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-xs font-medium"
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Applied automatically or manually for delayed rent clearing.
            </p>
          </div>

          {/* Internal Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Adjustment Notes / Remarks
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes visible to admin / tenant audit trail"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-xs font-medium"
            />
          </div>

          {/* Live Recalculation Preview Card */}
          <div className="p-4 bg-orange-50/70 border border-orange-200 rounded-2xl space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-orange-950">
              <Calculator size={14} className="text-orange-600" />
              <span>Real-Time Recalculation Preview</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs text-slate-700 pt-1">
              <div>
                <span className="text-slate-500">Base Rent + Maint:</span>
                <span className="font-semibold ml-1">₹{(baseRent + maintenance).toLocaleString()}</span>
              </div>
              <div>
                <span className="text-slate-500">Net Adjustments:</span>
                <span className="font-semibold ml-1">
                  {numAdditional + numLateFee - numDiscount >= 0 ? "+" : ""}
                  ₹{(numAdditional + numLateFee - numDiscount).toLocaleString()}
                </span>
              </div>
              <div className="pt-2 border-t border-orange-200/60">
                <span className="text-slate-600 font-medium">New Total:</span>
                <span className="font-bold text-slate-900 ml-1">
                  ₹{projectedTotal.toLocaleString()}
                </span>
              </div>
              <div className="pt-2 border-t border-orange-200/60">
                <span className="text-orange-800 font-medium">New Balance Due:</span>
                <span className="font-extrabold text-orange-600 ml-1">
                  ₹{projectedBalance.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-md shadow-orange-600/20 flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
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
      </div>
    </div>
  );
};
