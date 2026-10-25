import React, { useEffect, useState } from "react";
import {
  X,
  Receipt,
  Building2,
  DoorOpen,
  BedDouble,
  User,
  AlertTriangle,
  Clock,
  Printer,
  Sliders,
  CheckCircle2,
  CreditCard,
  Loader2,
  Download,
  RotateCcw,
  Eye,
} from "lucide-react";
import type { RentBill } from "../../../types/rent.types";
import { getRentBillByIdAPI, downloadReceiptPdfAPI } from "../rentsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";

interface BillDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  billId: string | null;
  initialBill?: RentBill | null;
  onOpenAdjustModal: (bill: RentBill) => void;
  onOpenRecordPayment?: (bill: RentBill) => void;
  onOpenReceiptModal?: (identifier: string) => void;
  onOpenCancelPayment?: (paymentId: string, amount: number, ref?: string) => void;
}

export const BillDetailsModal: React.FC<BillDetailsModalProps> = ({
  isOpen,
  onClose,
  billId,
  initialBill,
  onOpenAdjustModal,
  onOpenRecordPayment,
  onOpenReceiptModal,
  onOpenCancelPayment,
}) => {
  const [bill, setBill] = useState<RentBill | null>(initialBill || null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [downloadingReceiptId, setDownloadingReceiptId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !billId) return;

    const fetchBill = async () => {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const res = await getRentBillByIdAPI(billId);
        if (res.success && res.data) {
          setBill(res.data);
        } else {
          setErrorMessage(res.message || "Failed to load bill details.");
        }
      } catch (err: unknown) {
        setErrorMessage(extractApiErrorMessage(err, "Failed to load rent bill record"));
      } finally {
        setIsLoading(false);
      }
    };

    fetchBill();
  }, [isOpen, billId]);

  if (!isOpen) return null;

  const residentName =
    typeof bill?.userId === "object" && bill?.userId?.profile
      ? `${bill.userId.profile.firstName || ""} ${bill.userId.profile.lastName || ""}`.trim()
      : "Resident";

  const residentMobile =
    typeof bill?.userId === "object" ? bill?.userId?.mobile : "—";
  const residentEmail =
    typeof bill?.userId === "object" ? bill?.userId?.email : undefined;

  const propertyName =
    typeof bill?.propertyId === "object" ? bill?.propertyId?.name : "Property";
  const roomNumber =
    typeof bill?.roomId === "object" ? bill?.roomId?.roomNumber : "Room";
  const bedNumber =
    typeof bill?.bedId === "object" ? bill?.bedId?.bedNumber : "Bed";

  const outstanding =
    bill?.outstandingAmount ??
    bill?.balanceAmount ??
    (bill ? Math.max(0, bill.totalAmount - (bill.paidAmount || 0)) : 0);

  const getStatusBadge = (status?: string, isOverdue?: boolean, overdueDays?: number) => {
    if (status === "PAID") {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
          <CheckCircle2 size={12} /> PAID
        </span>
      );
    }
    if (status === "OVERDUE" || isOverdue) {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
          <AlertTriangle size={12} /> OVERDUE {overdueDays ? `(${overdueDays}d)` : ""}
        </span>
      );
    }
    if (status === "PARTIAL" || status === "PARTIALLY_PAID") {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">
          <Clock size={12} /> PARTIALLY PAID
        </span>
      );
    }
    if (status === "CANCELLED") {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-300">
          CANCELLED
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
        <Clock size={12} /> PENDING
      </span>
    );
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdfReceipt = async (identifier: string) => {
    setDownloadingReceiptId(identifier);
    try {
      await downloadReceiptPdfAPI(identifier, `Receipt-${identifier}.pdf`);
      showToastSuccess("Receipt PDF Downloaded");
    } catch (err: unknown) {
      showErrorAlert("Receipt Download Failed", extractApiErrorMessage(err));
    } finally {
      setDownloadingReceiptId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Top Header (Hidden on Print) */}
        <div className="px-6 py-4 bg-[#285F49] text-white flex items-center justify-between shrink-0 print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-[#F0D8C0]">
              <Receipt size={18} />
            </div>
            <div>
              <h2 className="text-sm font-bold">Rent Bill & Invoice Record</h2>
              <p className="text-xs text-[#F0D8C0]/80">
                Detailed statement of rent, utilities, and dues
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white transition text-xs flex items-center gap-1 px-2.5 cursor-pointer"
            >
              <Printer size={14} /> Print
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/10 text-slate-200 hover:text-white transition cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Modal Body / Printable Invoice Sheet */}
        <div className="p-6 md:p-8 overflow-y-auto space-y-6 flex-1 text-slate-800 print:p-0">
          {isLoading && !bill && (
            <div className="py-16 text-center text-slate-400 space-y-3">
              <Loader2 size={32} className="animate-spin mx-auto text-[#285F49]" />
              <p className="text-xs font-semibold">Loading rent bill details...</p>
            </div>
          )}

          {errorMessage && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs flex items-center gap-2">
              <AlertTriangle size={18} className="text-rose-600 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {bill && (
            <>
              {/* Invoice Brand Header */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-[#E8E0D8]">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-xl text-[#285F49] tracking-tight">
                      RESIDOZ
                    </span>
                    <span className="text-xs uppercase tracking-wider text-[#285F49] font-bold px-2 py-0.5 rounded bg-[#F7EEE5] border border-[#E8E0D8]">
                      RENT INVOICE
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 font-mono">
                    Invoice #: {bill.billNumber || bill._id}
                  </p>
                  <p className="text-xs text-slate-600 font-semibold mt-0.5">
                    Period: {bill.monthPeriod}
                  </p>
                </div>
                <div className="flex flex-col sm:items-end gap-1.5">
                  <div>
                    {getStatusBadge(bill.status, bill.isOverdue, bill.overdueDays)}
                  </div>
                  <p className="text-xs text-slate-500">
                    Due Date:{" "}
                    <span className="font-semibold text-slate-700">
                      {bill.dueDate ? new Date(bill.dueDate).toLocaleDateString() : "—"}
                    </span>
                  </p>
                </div>
              </div>

              {/* Resident & Room Details Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-[#FAF7F2] border border-[#E8E0D8] text-xs">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Billed Resident
                  </span>
                  <div className="flex items-center gap-2 font-bold text-[#111827] text-sm">
                    <User size={15} className="text-slate-500" />
                    <span>{residentName}</span>
                  </div>
                  <p className="text-slate-600 mt-1 ml-6 font-mono">Phone: {residentMobile}</p>
                  {residentEmail && (
                    <p className="text-slate-600 ml-6">Email: {residentEmail}</p>
                  )}
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Room & Bed Details
                  </span>
                  <div className="space-y-1 text-slate-700">
                    <p className="flex items-center gap-1.5 font-semibold text-[#111827]">
                      <Building2 size={14} className="text-[#285F49]" />
                      {propertyName}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <DoorOpen size={14} className="text-slate-400" />
                      Room: <span className="font-semibold">{roomNumber}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <BedDouble size={14} className="text-slate-400" />
                      Bed: <span className="font-semibold">{bedNumber}</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Line Item Breakdown Table */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Line Items & Charges Breakdown
                </h3>
                <div className="border border-slate-200 rounded-2xl overflow-hidden">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-100/80 text-slate-600 font-bold border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-2.5">Description</th>
                        <th className="px-4 py-2.5">Notes / Reason</th>
                        <th className="px-4 py-2.5 text-right">Amount (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {/* Base Rent */}
                      <tr>
                        <td className="px-4 py-2.5 font-medium">Monthly Bed Rent</td>
                        <td className="px-4 py-2.5 text-slate-500">Agreed bed allocation rate</td>
                        <td className="px-4 py-2.5 text-right font-semibold">
                          ₹{bill.baseRent.toLocaleString()}
                        </td>
                      </tr>
                      {/* Maintenance */}
                      {(bill.maintenanceAmount || 0) > 0 && (
                        <tr>
                          <td className="px-4 py-2.5 font-medium">Maintenance Charges</td>
                          <td className="px-4 py-2.5 text-slate-500">Facility / utility fees</td>
                          <td className="px-4 py-2.5 text-right font-semibold">
                            ₹{(bill.maintenanceAmount || 0).toLocaleString()}
                          </td>
                        </tr>
                      )}
                      {/* Additional Charges */}
                      {(bill.additionalCharges || 0) > 0 && (
                        <tr className="bg-amber-50/40">
                          <td className="px-4 py-2.5 font-medium text-amber-900">
                            Additional Charges
                          </td>
                          <td className="px-4 py-2.5 text-amber-700">
                            {bill.additionalChargesReason || "Discretionary charge"}
                          </td>
                          <td className="px-4 py-2.5 text-right font-semibold text-amber-900">
                            +₹{(bill.additionalCharges || 0).toLocaleString()}
                          </td>
                        </tr>
                      )}
                      {/* Late Fee */}
                      {(bill.lateFee || 0) > 0 && (
                        <tr className="bg-rose-50/40">
                          <td className="px-4 py-2.5 font-medium text-rose-900">Late Fee</td>
                          <td className="px-4 py-2.5 text-rose-700">Payment past due date</td>
                          <td className="px-4 py-2.5 text-right font-semibold text-rose-900">
                            +₹{(bill.lateFee || 0).toLocaleString()}
                          </td>
                        </tr>
                      )}
                      {/* Discount */}
                      {(bill.discountAmount || 0) > 0 && (
                        <tr className="bg-emerald-50/40">
                          <td className="px-4 py-2.5 font-medium text-emerald-900">
                            Discount / Concession
                          </td>
                          <td className="px-4 py-2.5 text-emerald-700">
                            {bill.discountReason || "Special concession"}
                          </td>
                          <td className="px-4 py-2.5 text-right font-semibold text-emerald-700">
                            -₹{(bill.discountAmount || 0).toLocaleString()}
                          </td>
                        </tr>
                      )}
                    </tbody>
                    <tfoot className="bg-[#FAF7F2] border-t border-[#E8E0D8]">
                      <tr>
                        <td colSpan={2} className="px-4 py-2.5 font-bold text-[#111827]">
                          Total Invoiced Amount
                        </td>
                        <td className="px-4 py-2.5 text-right font-extrabold text-sm text-[#111827]">
                          ₹{bill.totalAmount.toLocaleString()}
                        </td>
                      </tr>
                      <tr>
                        <td colSpan={2} className="px-4 py-2 text-slate-600">
                          Amount Paid to Date
                        </td>
                        <td className="px-4 py-2 text-right font-semibold text-emerald-700">
                          ₹{(bill.paidAmount || 0).toLocaleString()}
                        </td>
                      </tr>
                      <tr className="border-t border-[#E8E0D8] bg-[#F7EEE5]">
                        <td colSpan={2} className="px-4 py-3 font-bold text-[#285F49] text-sm">
                          Net Balance Due
                        </td>
                        <td className="px-4 py-3 text-right font-extrabold text-base text-[#285F49]">
                          ₹{outstanding.toLocaleString()}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* Notes */}
              {bill.notes && (
                <div className="p-3 bg-[#FAF7F2] rounded-xl border border-[#E8E0D8] text-xs text-slate-600">
                  <span className="font-bold text-[#111827] block mb-0.5">Notes:</span>
                  {bill.notes}
                </div>
              )}

              {/* Payment Receipts & Transaction Audit History */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Payment Transactions & Receipts
                  </h4>
                  {outstanding > 0 && onOpenRecordPayment && (
                    <button
                      onClick={() => onOpenRecordPayment(bill)}
                      className="text-xs text-[#285F49] font-bold hover:underline flex items-center gap-1 cursor-pointer print:hidden"
                    >
                      <CreditCard size={13} /> + Record New Payment
                    </button>
                  )}
                </div>

                {bill.paymentHistory && bill.paymentHistory.length > 0 ? (
                  <div className="space-y-2">
                    {bill.paymentHistory.map((p, idx) => {
                      const paymentId = p.paymentId || p._id || `pmt-${idx}`;
                      const receiptId = p.receiptNumber || p.receiptId || paymentId;
                      const isReversed = p.status === "REVERSED";

                      return (
                        <div
                          key={p._id || idx}
                          className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                            isReversed
                              ? "bg-rose-50/60 border-rose-200 text-rose-950"
                              : "bg-emerald-50/60 border-emerald-200 text-emerald-950"
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm">
                                ₹{p.amount.toLocaleString()}
                              </span>
                              <span className="text-slate-500">
                                via {p.paymentMode || p.paymentMethod || "Direct"}
                              </span>
                              {isReversed ? (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
                                  REVERSED
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                  SETTLED
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 flex items-center gap-2 font-mono">
                              <span>
                                {p.paidAt ? new Date(p.paidAt).toLocaleDateString() : ""}
                              </span>
                              {(p.transactionReference || p.referenceNumber) && (
                                <span>Ref: {p.transactionReference || p.referenceNumber}</span>
                              )}
                              {p.receiptNumber && <span>Receipt: {p.receiptNumber}</span>}
                            </div>
                            {isReversed && p.reversalReason && (
                              <p className="text-[11px] text-rose-700 italic">
                                Reversal reason: {p.reversalReason}
                              </p>
                            )}
                          </div>

                          {/* Payment Actions */}
                          <div className="flex items-center gap-1.5 self-end sm:self-center print:hidden">
                            {onOpenReceiptModal && (
                              <button
                                onClick={() => onOpenReceiptModal(receiptId)}
                                className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E8E0D8] hover:bg-[#F7EEE5] text-slate-700 hover:text-[#285F49] text-xs font-semibold flex items-center gap-1 transition cursor-pointer shadow-2xs"
                                title="View structured receipt"
                              >
                                <Eye size={12} /> Receipt
                              </button>
                            )}
                            <button
                              onClick={() => handleDownloadPdfReceipt(receiptId)}
                              disabled={downloadingReceiptId === receiptId}
                              className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E8E0D8] hover:bg-[#F7EEE5] text-slate-700 hover:text-[#285F49] text-xs font-semibold flex items-center gap-1 transition cursor-pointer shadow-2xs disabled:opacity-50"
                              title="Download A4 PDF receipt"
                            >
                              {downloadingReceiptId === receiptId ? (
                                <Loader2 size={12} className="animate-spin text-[#285F49]" />
                              ) : (
                                <Download size={12} />
                              )}
                              PDF
                            </button>
                            {!isReversed && onOpenCancelPayment && (
                              <button
                                onClick={() =>
                                  onOpenCancelPayment(
                                    paymentId,
                                    p.amount,
                                    p.transactionReference || p.referenceNumber
                                  )
                                }
                                className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
                                title="Cancel and reverse this payment"
                              >
                                <RotateCcw size={12} /> Reverse
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-4 bg-[#FAF7F2] rounded-2xl border border-dashed border-[#E8E0D8] text-center text-xs text-slate-500">
                    No payment records recorded yet for this invoice.
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Modal Bottom Footer (Hidden on Print) */}
        <div className="px-6 py-4 bg-[#FAF7F2] border-t border-[#E8E0D8] flex items-center justify-between shrink-0 print:hidden">
          <div className="flex items-center gap-2">
            {bill && outstanding > 0 && onOpenRecordPayment && (
              <button
                onClick={() => onOpenRecordPayment(bill)}
                className="px-4 py-2 rounded-xl bg-[#285F49] hover:bg-[#1e4837] text-white text-xs font-bold flex items-center gap-2 transition cursor-pointer shadow-md shadow-[#285F49]/20"
              >
                <CreditCard size={14} /> Record Payment (₹{outstanding.toLocaleString()})
              </button>
            )}
            {bill && (
              <button
                onClick={() => onOpenAdjustModal(bill)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold flex items-center gap-2 transition cursor-pointer"
              >
                <Sliders size={14} /> Adjust Charges / Late Fee
              </button>
            )}
          </div>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl border border-[#E8E0D8] text-slate-700 hover:bg-white text-xs font-semibold transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
