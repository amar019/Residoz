import React, { useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  X,
  FileCheck2,
  Printer,
  Download,
  Building2,
  User,
  ShieldCheck,
  Calendar,
  CreditCard,
  CheckCircle2,
} from "lucide-react";
import type { DepositRecord } from "../../../types/deposit.types";
import logoImg from "../../../assets/Logo.jpeg";
import { useProcessedLogo } from "../../../utils/useProcessedLogo";

interface DepositReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  deposit: DepositRecord | null;
}

export const DepositReceiptModal: React.FC<DepositReceiptModalProps> = ({
  isOpen,
  onClose,
  deposit,
}) => {
  const printableRef = useRef<HTMLDivElement>(null);
  const logoTransparent = useProcessedLogo(logoImg);

  if (!isOpen || !deposit) return null;

  const residentName =
    deposit.resident?.fullName ||
    (deposit.resident?.profile?.firstName
      ? `${deposit.resident.profile.firstName} ${deposit.resident.profile.lastName || ""}`.trim()
      : deposit.resident?.mobile || "Resident");

  const propertyName =
    typeof deposit.property === "object" && deposit.property?.name
      ? deposit.property.name
      : "Residoz Co-Living";

  const propertyCode =
    typeof deposit.property === "object" && deposit.property?.code
      ? deposit.property.code
      : "";

  const roomNum =
    typeof deposit.room === "object" && deposit.room?.roomNumber
      ? deposit.room.roomNumber
      : "";

  const bedNum =
    typeof deposit.bed === "object" && deposit.bed?.bedNumber
      ? deposit.bed.bedNumber
      : "";

  const receiptNumber =
    deposit.receiptNumber ||
    `DEP-${new Date(deposit.createdAt || Date.now()).toISOString().slice(0, 10).replace(/-/g, "")}`;

  const formattedPaymentDate = deposit.paymentDate
    ? new Date(deposit.paymentDate).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });

  const handlePrint = () => {
    window.print();
  };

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
        className="relative w-full max-w-2xl bg-white rounded-[24px] shadow-2xl shadow-slate-900/20 border border-[#E8E0D8] overflow-hidden flex flex-col max-h-[calc(100dvh-32px)] animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between p-5 border-b border-[#E8E0D8] bg-[#FAF7F2]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center border border-emerald-200">
              <FileCheck2 size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#111827]">Security Deposit Receipt</h3>
              <p className="text-[11px] text-slate-500 font-mono">{receiptNumber}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 rounded-xl border border-[#E8E0D8] bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1.5 transition shadow-2xs cursor-pointer"
            >
              <Printer size={14} />
              <span>Print</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-200/50 transition cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Printable Receipt Body */}
        <div ref={printableRef} className="p-8 space-y-6 max-h-[75vh] overflow-y-auto custom-scrollbar">
          {/* Top Brand & Title */}
          <div className="flex justify-between items-start pb-6 border-b border-[#E8E0D8]">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#FAF7F2] to-white border border-[#E8E0D8] p-1.5 flex items-center justify-center shadow-2xs">
                <img src={logoTransparent} alt="Residoz" className="w-full h-full object-contain" />
              </div>
              <div>
                <h1 className="text-lg font-black text-[#111827] tracking-tight">Residoz</h1>
                <p className="text-[11px] font-medium text-slate-500">Official Deposit Acknowledgment</p>
              </div>
            </div>

            <div className="text-right">
              <span className="px-2.5 py-1 rounded-full text-xs font-bold font-mono bg-emerald-100 text-emerald-800 border border-emerald-200 inline-block">
                {deposit.status}
              </span>
              <p className="text-xs font-bold text-slate-700 mt-1.5">Receipt #: {receiptNumber}</p>
              <p className="text-[11px] text-slate-400">Date: {formattedPaymentDate}</p>
            </div>
          </div>

          {/* Details Grid: Resident & Property */}
          <div className="grid grid-cols-2 gap-6 p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8E0D8] text-xs">
            <div className="space-y-1">
              <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">Resident Details</p>
              <p className="text-sm font-bold text-[#111827]">{residentName}</p>
              {deposit.resident?.mobile && (
                <p className="text-slate-600 font-medium">Phone: {deposit.resident.mobile}</p>
              )}
              {deposit.resident?.email && (
                <p className="text-slate-600">Email: {deposit.resident.email}</p>
              )}
            </div>

            <div className="space-y-1">
              <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">Property & Room</p>
              <p className="text-sm font-bold text-[#111827]">{propertyName} {propertyCode ? `(${propertyCode})` : ""}</p>
              <p className="text-slate-600 font-medium">
                {roomNum ? `Room: ${roomNum}` : ""} {bedNum ? ` • Bed: ${bedNum}` : ""}
              </p>
            </div>
          </div>

          {/* Financial Summary Table */}
          <div className="border border-[#E8E0D8] rounded-2xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-[#E8E0D8] text-[11px] font-bold text-slate-600 uppercase">
                <tr>
                  <th className="py-2.5 px-4">Description</th>
                  <th className="py-2.5 px-4">Payment Method</th>
                  <th className="py-2.5 px-4">Reference / UTR</th>
                  <th className="py-2.5 px-4 text-right">Amount (INR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E0D8]">
                <tr>
                  <td className="py-3 px-4 font-semibold text-[#111827]">
                    Security Deposit Collection
                    {deposit.notes && (
                      <span className="block text-[11px] text-slate-400 font-normal mt-0.5">
                        {deposit.notes}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-slate-600 font-medium">{deposit.paymentMethod || "UPI"}</td>
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-600">{deposit.referenceNumber || "—"}</td>
                  <td className="py-3 px-4 text-right font-bold text-emerald-800">
                    ₹{(deposit.paidAmount || 0).toLocaleString()}
                  </td>
                </tr>

                {/* If there was a refund/settlement */}
                {(deposit.refundAmount || 0) > 0 && (
                  <tr className="bg-purple-50/40">
                    <td className="py-2.5 px-4 font-semibold text-purple-900">
                      Refund at Checkout
                      {deposit.refundReason && (
                        <span className="block text-[11px] text-slate-400 font-normal mt-0.5">
                          {deposit.refundReason}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-purple-700">Bank Transfer / UPI</td>
                    <td className="py-2.5 px-4 font-mono text-[11px] text-purple-700">—</td>
                    <td className="py-2.5 px-4 text-right font-bold text-purple-700">
                      -₹{(deposit.refundAmount || 0).toLocaleString()}
                    </td>
                  </tr>
                )}

                {(deposit.deductionAmount || 0) > 0 && (
                  <tr className="bg-amber-50/40">
                    <td className="py-2.5 px-4 font-semibold text-amber-900">
                      Damage Deductions
                      {deposit.deductionReason && (
                        <span className="block text-[11px] text-slate-400 font-normal mt-0.5">
                          {deposit.deductionReason}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-amber-700">Retained</td>
                    <td className="py-2.5 px-4 font-mono text-[11px] text-amber-700">—</td>
                    <td className="py-2.5 px-4 text-right font-bold text-amber-700">
                      -₹{(deposit.deductionAmount || 0).toLocaleString()}
                    </td>
                  </tr>
                )}
              </tbody>
              <tfoot className="bg-[#FAF7F2] border-t border-[#E8E0D8] text-xs font-bold">
                <tr>
                  <td colSpan={3} className="py-3 px-4 text-slate-600">Total Security Deposit Stipulated:</td>
                  <td className="py-3 px-4 text-right text-[#111827]">
                    ₹{deposit.depositAmount.toLocaleString()}
                  </td>
                </tr>
                <tr>
                  <td colSpan={3} className="py-2 px-4 text-emerald-800">Total Deposit Paid to Date:</td>
                  <td className="py-2 px-4 text-right text-emerald-800 text-sm">
                    ₹{(deposit.paidAmount || 0).toLocaleString()}
                  </td>
                </tr>
                {deposit.pendingAmount > 0 && (
                  <tr>
                    <td colSpan={3} className="py-2 px-4 text-amber-800">Pending Deposit Due:</td>
                    <td className="py-2 px-4 text-right text-amber-800 text-sm">
                      ₹{deposit.pendingAmount.toLocaleString()}
                    </td>
                  </tr>
                )}
              </tfoot>
            </table>
          </div>

          {/* Policy & Digital Signature footer */}
          <div className="pt-4 border-t border-[#E8E0D8] flex justify-between items-end text-[11px] text-slate-400">
            <div className="max-w-xs space-y-1">
              <p className="font-semibold text-slate-600">Residoz Guarantee & Refund Policy</p>
              <p>Security deposits are held in escrow for move-out damage reconciliation and returned upon checkout clearance.</p>
            </div>
            <div className="text-right">
              <div className="w-24 h-8 border-b border-dashed border-slate-300 mx-auto mb-1 flex items-center justify-center">
                <span className="font-mono text-[10px] text-emerald-700 font-bold">VERIFIED</span>
              </div>
              <p className="font-bold text-slate-600">Authorized System Stamp</p>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-[#FAF7F2] border-t border-[#E8E0D8] flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#285F49] text-white text-xs font-bold hover:bg-[#1e4837] transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalNode, document.body);
};
export default DepositReceiptModal;

