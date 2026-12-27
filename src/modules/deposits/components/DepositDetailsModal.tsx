import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import {
  X,
  ShieldCheck,
  Building2,
  User,
  CreditCard,
  RotateCcw,
  FileCheck2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import type { DepositRecord } from "../../../types/deposit.types";
import { useGetDepositByIdQuery } from "../../../Redux/services/residozApi";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";

interface DepositDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  depositId: string | null;
  initialDeposit?: DepositRecord | null;
  onRecordPayment: (deposit: DepositRecord) => void;
  onRefundSettlement: (deposit: DepositRecord) => void;
  onViewReceipt: (deposit: DepositRecord) => void;
}

export const DepositDetailsModal: React.FC<DepositDetailsModalProps> = ({
  isOpen,
  onClose,
  depositId,
  initialDeposit,
  onRecordPayment,
  onRefundSettlement,
  onViewReceipt,
}) => {
  const {
    data: depositRes,
    isFetching: isLoading,
    error: queryError,
  } = useGetDepositByIdQuery(depositId || "", {
    skip: !isOpen || !depositId,
  });

  const deposit: DepositRecord | null =
    (depositRes?.success && depositRes?.data ? depositRes.data : null) ||
    initialDeposit ||
    null;

  const errorMessage =
    !deposit && queryError
      ? extractApiErrorMessage(queryError, "Failed to load deposit record details")
      : null;

  // Lock background scroll when modal is active
  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const residentName =
    deposit?.resident?.fullName ||
    (deposit?.resident?.profile?.firstName
      ? `${deposit.resident.profile.firstName} ${deposit.resident.profile.lastName || ""}`.trim()
      : formatPhoneDisplay(deposit?.resident?.mobile) || "Resident");

  const propertyName =
    typeof deposit?.property === "object" && deposit?.property?.name
      ? deposit.property.name
      : "Residoz PG";

  const roomBedInfo = `${
    typeof deposit?.room === "object" && deposit?.room?.roomNumber
      ? `Room ${deposit.room.roomNumber}`
      : ""
  }${
    typeof deposit?.bed === "object" && deposit?.bed?.bedNumber
      ? ` • ${deposit.bed.bedNumber}`
      : ""
  }`.trim();

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PAID":
        return "bg-emerald-100 text-emerald-800 border-emerald-200";
      case "PARTIALLY_PAID":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "REFUNDED":
        return "bg-purple-100 text-purple-800 border-purple-200";
      case "DEDUCTED":
        return "bg-orange-100 text-orange-800 border-orange-200";
      case "PENDING":
        return "bg-amber-100 text-amber-800 border-amber-200";
      case "CANCELLED":
        return "bg-rose-100 text-rose-800 border-rose-200";
      default:
        return "bg-slate-100 text-slate-800 border-slate-200";
    }
  };

  const modalNode = (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        backgroundColor: "rgba(15, 23, 42, 0.45)",
        backdropFilter: "blur(4px)",
        WebkitBackdropFilter: "blur(4px)",
      }}
      className="flex items-center justify-center p-4 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      aria-modal="true"
      role="dialog"
    >
      <div
        className="relative w-full bg-white rounded-[24px] shadow-2xl shadow-slate-900/20 border border-[#D9DED7] overflow-hidden flex flex-col max-h-[calc(100dvh-32px)] animate-in fade-in zoom-in-95 duration-200"
        style={{ width: "min(640px, calc(100vw - 32px))" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-[#D9DED7] bg-[#F5F1E8]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#F5F1E8] to-white text-[#28513D] flex items-center justify-center border border-[#D9DED7] shadow-2xs">
              <ShieldCheck size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[#17251D]">Security Deposit Record</h2>
                {deposit && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadge(
                      deposit.status
                    )}`}
                  >
                    {deposit.status}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 font-mono">
                {deposit?.receiptNumber ? `Receipt: ${deposit.receiptNumber}` : `ID: ${depositId || "—"}`}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto custom-scrollbar">
          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-400">
              <Loader2 size={24} className="animate-spin text-[#28513D]" />
              <p className="text-xs">Loading deposit details...</p>
            </div>
          ) : errorMessage ? (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle size={16} />
              <span>{errorMessage}</span>
            </div>
          ) : deposit ? (
            <>
              {/* Resident & Room Tile */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-1">
                  <div className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-wider">
                    <User size={13} />
                    <span>Resident</span>
                  </div>
                  <p className="font-bold text-sm text-[#17251D]">{residentName}</p>
                  {deposit.resident?.mobile && (
                    <p className="text-xs text-slate-500">{formatPhoneDisplay(deposit.resident.mobile)}</p>
                  )}
                  {deposit.resident?.email && (
                    <p className="text-xs text-slate-500">{deposit.resident.email}</p>
                  )}
                </div>

                <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-1">
                  <div className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-wider">
                    <Building2 size={13} />
                    <span>Location</span>
                  </div>
                  <p className="font-bold text-sm text-[#17251D]">{propertyName}</p>
                  <p className="text-xs text-slate-500 font-medium">
                    {roomBedInfo || "Room / Bed allocated"}
                  </p>
                </div>
              </div>

              {/* Financial Balance Summary */}
              <div className="p-4 rounded-2xl border border-[#D9DED7] bg-white shadow-2xs space-y-3">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Financial Terms & Balances
                </h4>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] font-semibold text-slate-500 block">Stipulated</span>
                    <span className="text-sm font-bold text-[#17251D]">
                      ₹{deposit.depositAmount.toLocaleString()}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-100">
                    <span className="text-[10px] font-semibold text-emerald-700 block">Collected</span>
                    <span className="text-sm font-bold text-emerald-800">
                      ₹{(deposit.paidAmount || 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-100">
                    <span className="text-[10px] font-semibold text-amber-700 block">Pending</span>
                    <span className="text-sm font-bold text-amber-800">
                      ₹{(deposit.pendingAmount || 0).toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Settlement numbers if refunded/deducted */}
                {(deposit.status === "REFUNDED" ||
                  deposit.status === "DEDUCTED" ||
                  (deposit.refundAmount || 0) > 0 ||
                  (deposit.deductionAmount || 0) > 0) && (
                  <div className="pt-2 border-t border-[#D9DED7] grid grid-cols-2 gap-2 text-center text-xs">
                    <div className="p-2 rounded-xl bg-purple-50 text-purple-900 border border-purple-100">
                      <span className="text-[10px] text-purple-600 block">Refunded to Resident</span>
                      <span className="font-bold">₹{(deposit.refundAmount || 0).toLocaleString()}</span>
                    </div>
                    <div className="p-2 rounded-xl bg-orange-50 text-orange-900 border border-orange-100">
                      <span className="text-[10px] text-orange-600 block">Deduction</span>
                      <span className="font-bold">₹{(deposit.deductionAmount || 0).toLocaleString()}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Payment Details */}
              <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-2 text-xs">
                <h4 className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
                  Payment Details
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Payment Method:</span>
                    <span className="font-semibold text-[#17251D]">{deposit.paymentMethod || "—"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Payment Date:</span>
                    <span className="font-semibold text-[#17251D]">
                      {deposit.paymentDate
                        ? new Date(deposit.paymentDate).toLocaleDateString("en-IN")
                        : "—"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Receipt Number:</span>
                    <span className="font-mono font-semibold text-[#28513D]">
                      {deposit.receiptNumber || "—"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Reference / UTR #:</span>
                    <span className="font-mono text-slate-700">{deposit.referenceNumber || "—"}</span>
                  </div>
                </div>
                {deposit.notes && (
                  <div className="pt-2 border-t border-[#D9DED7]">
                    <span className="text-slate-400 block text-[10px]">Payment Remarks:</span>
                    <span className="text-slate-600 italic">{deposit.notes}</span>
                  </div>
                )}
              </div>

              {/* Move-out Settlement / Refund Details (from API) */}
              {(deposit.status === "REFUNDED" ||
                deposit.status === "DEDUCTED" ||
                (deposit.refundAmount || 0) > 0 ||
                (deposit.deductionAmount || 0) > 0 ||
                deposit.refundReason ||
                deposit.deductionReason ||
                deposit.refundDate ||
                deposit.refundPaymentMethod) && (
                <div className="p-4 rounded-2xl bg-purple-50/40 border border-purple-200/80 space-y-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-bold text-purple-950 uppercase tracking-wider text-[11px]">
                      Refund &amp; Settlement Details
                    </h4>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
                      {deposit.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="text-purple-700/80 text-[10px] block font-semibold">
                        Refund Payment Method
                      </span>
                      <span className="font-bold text-purple-950">
                        {deposit.refundPaymentMethod || "—"}
                      </span>
                    </div>

                    <div>
                      <span className="text-purple-700/80 text-[10px] block font-semibold">
                        Refund Date
                      </span>
                      <span className="font-semibold text-purple-950">
                        {deposit.refundDate
                          ? new Date(deposit.refundDate).toLocaleString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "—"}
                      </span>
                    </div>

                    {deposit.refundReferenceNumber && (
                      <div>
                        <span className="text-purple-700/80 text-[10px] block font-semibold">
                          Refund Reference / UTR
                        </span>
                        <span className="font-mono font-semibold text-purple-950">
                          {deposit.refundReferenceNumber}
                        </span>
                      </div>
                    )}

                    {deposit.refundProcessedBy && typeof deposit.refundProcessedBy === "object" && (
                      <div>
                        <span className="text-purple-700/80 text-[10px] block font-semibold">
                          Processed By
                        </span>
                        <span className="font-semibold text-purple-950">
                          {deposit.refundProcessedBy.fullName ||
                            (deposit.refundProcessedBy.profile?.firstName
                              ? `${deposit.refundProcessedBy.profile.firstName} ${deposit.refundProcessedBy.profile.lastName || ""}`.trim()
                              : formatPhoneDisplay(deposit.refundProcessedBy.mobile) || "Admin")}
                          {deposit.refundProcessedBy.role && (
                            <span className="ml-1.5 text-[9.5px] font-bold text-purple-700 bg-purple-100 px-1.5 py-0.5 rounded">
                              {deposit.refundProcessedBy.role}
                            </span>
                          )}
                        </span>
                      </div>
                    )}
                  </div>

                  {(deposit.refundReason || deposit.deductionReason) && (
                    <div className="pt-2.5 border-t border-purple-200/70 space-y-2">
                      {deposit.refundReason && (
                        <div>
                          <span className="text-purple-700/80 text-[10px] block font-semibold">
                            Refund Reason
                          </span>
                          <p className="text-purple-950">{deposit.refundReason}</p>
                        </div>
                      )}
                      {deposit.deductionReason && (
                        <div>
                          <span className="text-amber-800 text-[10px] block font-semibold">
                            Deduction Reason
                          </span>
                          <p className="text-amber-950 font-medium">{deposit.deductionReason}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* Modal Footer Actions */}
        {deposit && (
          <div className="p-4 bg-[#F5F1E8] border-t border-[#D9DED7] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {deposit.paidAmount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewReceipt(deposit);
                  }}
                  className="px-3.5 py-2 rounded-xl border border-[#28513D] text-[#28513D] hover:bg-[#28513D]/10 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                >
                  <FileCheck2 size={14} />
                  <span>View Receipt</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              {(deposit.status === "PENDING" || deposit.status === "PARTIALLY_PAID") && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRecordPayment(deposit);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#28513D] text-white text-xs font-bold hover:bg-[#19382A] shadow-sm flex items-center gap-1.5 transition cursor-pointer"
                >
                  <CreditCard size={14} />
                  <span>Collect Payment</span>
                </button>
              )}

              {(deposit.status === "PAID" || deposit.status === "PARTIALLY_PAID") && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRefundSettlement(deposit);
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-700 text-white text-xs font-bold hover:bg-amber-800 shadow-sm flex items-center gap-1.5 transition cursor-pointer"
                >
                  <RotateCcw size={14} />
                  <span>Settle / Refund</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return createPortal(modalNode, document.body);
};
export default DepositDetailsModal;

