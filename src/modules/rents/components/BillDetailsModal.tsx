import React, { useState, useEffect } from "react";
import {
  Building2,
  User,
  CreditCard,
  Sliders,
  Receipt,
  Download,
  AlertTriangle,
  FileCheck2,
  Loader2,
  Eye,
  RotateCcw,
} from "lucide-react";
import type { RentBill, PaymentTransaction } from "../../../types/rent.types";
import { getRentBillByIdAPI, downloadReceiptPdfAPI } from "../rentsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showErrorAlert, showToastSuccess } from "../../../lib/sweetalert";
import { Modal } from "../../../components/common/Modal";
import { formatDueDate } from "../../../utils/dateUtils";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";
import {
  RentBillStatusBadge,
  formatMonthPeriodLabel,
} from "./RentBillStatusBadge";

interface BillDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  billId: string | null;
  initialBill?: RentBill | null;
  onOpenRecordPayment?: (bill: RentBill) => void;
  onOpenAdjustModal: (bill: RentBill) => void;
  onOpenReceiptModal?: (identifier: string) => void;
  onOpenCancelPayment?: (paymentId: string, amount: number, ref?: string) => void;
}

export const BillDetailsModal: React.FC<BillDetailsModalProps> = ({
  isOpen,
  onClose,
  billId,
  initialBill,
  onOpenRecordPayment,
  onOpenAdjustModal,
  onOpenReceiptModal,
  onOpenCancelPayment,
}) => {
  const [bill, setBill] = useState<RentBill | null>(initialBill || null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [downloadingReceiptId, setDownloadingReceiptId] = useState<string | null>(null);

  // Sync bill state with initialBill and clear stale modal state when closing or switching bills
  useEffect(() => {
    if (!isOpen) {
      setBill(null);
      setErrorMessage(null);
      return;
    }
    setBill(initialBill || null);
    setErrorMessage(null);
  }, [isOpen, initialBill, billId]);

  // Fetch full live details if only billId is provided or to refresh live payments
  useEffect(() => {
    if (!isOpen || !billId) return;

    let isMounted = true;
    const fetchBill = async () => {
      // Only show full loading spinner if we don't already have initial preview data
      if (!initialBill) {
        setIsLoading(true);
      }
      setErrorMessage(null);
      try {
        const res = await getRentBillByIdAPI(billId);
        if (isMounted) {
          if (res.success && res.data) {
            setBill(res.data);
          } else if (!initialBill) {
            setErrorMessage(res.message || "Failed to load bill details.");
          }
        }
      } catch (err: unknown) {
        if (isMounted && !initialBill) {
          setErrorMessage(
            extractApiErrorMessage(err, "Failed to load rent bill record")
          );
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchBill();
    return () => {
      isMounted = false;
    };
  }, [isOpen, billId, initialBill]);

  if (!isOpen) return null;

  const residentName =
    typeof bill?.userId === "object" && (bill.userId as any)?.profile
      ? `${(bill.userId as any).profile.firstName || ""} ${(bill.userId as any).profile.lastName || ""}`.trim()
      : typeof bill?.userId === "object" && (bill.userId as any)?.fullName
        ? (bill.userId as any).fullName
        : typeof bill?.userId === "object" && (bill.userId as any)?.name
          ? (bill.userId as any).name
          : (bill as any)?.residentFullName || (bill as any)?.residentName || "Resident";

  const residentMobile =
    typeof bill?.userId === "object"
      ? formatPhoneDisplay((bill.userId as any)?.mobile) || "—"
      : formatPhoneDisplay((bill as any)?.residentMobile) || "—";

  const propertyName =
    typeof bill?.propertyId === "object"
      ? (bill.propertyId as any)?.name
      : typeof (bill as any)?.property === "object"
        ? (bill as any)?.property?.name
        : typeof (bill as any)?.property === "string"
          ? (bill as any)?.property
          : "Assigned PG Property";

  const roomNumberStr =
    typeof bill?.roomId === "object" && bill.roomId?.roomNumber
      ? bill.roomId.roomNumber
      : typeof (bill as any)?.room === "object" && (bill as any)?.room?.roomNumber
        ? (bill as any)?.room?.roomNumber
        : (bill as any)?.roomNumber || "";

  const bedNumberStr =
    typeof bill?.bedId === "object" && bill.bedId?.bedNumber
      ? bill.bedId.bedNumber
      : typeof (bill as any)?.bed === "object" && (bill as any)?.bed?.bedNumber
        ? (bill as any)?.bed?.bedNumber
        : (bill as any)?.bedNumber || "";

  const roomBedInfo = `${roomNumberStr ? `Room ${roomNumberStr}` : ""}${bedNumberStr ? ` • Bed ${bedNumberStr}` : ""
    }`.trim() || "Room & Bed Assigned";

  const outstanding =
    bill?.outstandingAmount ??
    Math.max(0, (bill?.totalAmount || 0) - (bill?.paidAmount || 0));

  const handleDownloadPdfReceipt = async (identifier: string) => {
    setDownloadingReceiptId(identifier);
    try {
      await downloadReceiptPdfAPI(identifier, `Receipt-${identifier}.pdf`);
      showToastSuccess("Receipt PDF Downloaded");
    } catch (err: unknown) {
      if (onOpenReceiptModal) {
        onClose();
        onOpenReceiptModal(identifier);
        showToastSuccess("Receipt Opened", "You can print or save as PDF from the receipt preview.");
      } else {
        showErrorAlert("Receipt Download Failed", extractApiErrorMessage(err));
      }
    } finally {
      setDownloadingReceiptId(null);
    }
  };

  const modalFooter = (
    <div className="w-full flex items-center justify-between">
      <div className="flex items-center gap-2">
        {bill && outstanding > 0 && onOpenRecordPayment && (
          <button
            onClick={() => onOpenRecordPayment(bill)}
            className="px-4 py-2 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold flex items-center gap-2 transition cursor-pointer shadow-md shadow-[#28513D]/20"
          >
            <CreditCard size={14} /> Collect (₹{outstanding.toLocaleString()})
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
        className="px-5 py-2 rounded-xl border border-[#D9DED7] text-slate-700 hover:bg-[#F5F1E8] text-xs font-semibold transition cursor-pointer"
      >
        Close
      </button>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Rent Bill & Invoice Record"
      subtitle="Detailed statement of rent, utilities, and dues"
      icon={Receipt}
      maxWidth="max-w-2xl"
      footer={modalFooter}
    >
      <div className="p-6 md:p-8 space-y-6 text-slate-800">
        {isLoading && !bill && (
          <div className="py-16 text-center text-slate-400 space-y-3">
            <Loader2 size={32} className="animate-spin mx-auto text-[#28513D]" />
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
            {/* Invoice Top Meta Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#D9DED7]">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  OFFICIAL RENT STATEMENT
                </span>
                <h1 className="text-xl font-black text-[#17251D]">
                  Bill #{bill.billNumber || bill._id.slice(-8).toUpperCase()}
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Billing Month:{" "}
                  <strong className="text-slate-800 font-bold">
                    {formatMonthPeriodLabel(bill.monthPeriod)}
                  </strong>
                </p>
              </div>
              <div className="sm:text-right">
                <div className="mb-1">
                  <RentBillStatusBadge
                    status={bill.status}
                    isOverdue={bill.isOverdue}
                  />
                </div>
                <p className="text-xs text-slate-500">
                  Due Date:{" "}
                  <strong className="text-slate-800">
                    {formatDueDate(bill.dueDate)}
                  </strong>
                </p>
              </div>
            </div>

            {/* Resident & Property 2-Column Info Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Resident Card */}
              <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-1.5 text-xs">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <User size={12} className="text-[#28513D]" /> Billed Resident
                </span>
                <p className="font-bold text-sm text-[#17251D]">{residentName}</p>
                <p className="text-slate-600 font-mono text-[11px]">{residentMobile}</p>
                {roomBedInfo && (
                  <p className="text-[#28513D] font-medium text-[11px] pt-1 border-t border-[#D9DED7]/60">
                    {roomBedInfo}
                  </p>
                )}
              </div>

              {/* Property Card */}
              <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-1.5 text-xs">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Building2 size={12} className="text-[#28513D]" /> Property Details
                </span>
                <p className="font-bold text-sm text-[#17251D]">{propertyName}</p>
                <p className="text-slate-500 text-[11px]">
                  Generated on: {bill.createdAt ? new Date(bill.createdAt).toLocaleDateString() : "—"}
                </p>
                {bill.dueDayOfMonth && (
                  <p className="text-slate-600 text-[11px] pt-1 border-t border-[#D9DED7]/60">
                    Configured Due Day: <strong>{bill.dueDayOfMonth}th of month</strong>
                  </p>
                )}
              </div>
            </div>

            {/* Financial Charges Breakdown Table */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                Itemized Charges & Credits Breakdown
              </h3>
              <div className="border border-[#D9DED7] rounded-2xl overflow-hidden bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F5F1E8] border-b border-[#D9DED7] text-slate-600 font-bold uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="py-2.5 px-4">Charge Description</th>
                      <th className="py-2.5 px-4 text-right">Amount (INR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D9DED7]/60">
                    <tr>
                      <td className="py-2.5 px-4 font-medium text-slate-800">
                        Base Room Rent
                      </td>
                      <td className="py-2.5 px-4 text-right font-semibold text-slate-900">
                        ₹{(bill.baseRent || 0).toLocaleString()}
                      </td>
                    </tr>
                    {Boolean(bill.maintenanceFee) && (
                      <tr>
                        <td className="py-2.5 px-4 font-medium text-slate-800">
                          Maintenance Fee
                        </td>
                        <td className="py-2.5 px-4 text-right font-semibold text-slate-900">
                          ₹{(bill.maintenanceFee || 0).toLocaleString()}
                        </td>
                      </tr>
                    )}
                    {Boolean(bill.utilityFee) && (
                      <tr>
                        <td className="py-2.5 px-4 font-medium text-slate-800">
                          Utility Charges (Electricity / Water)
                        </td>
                        <td className="py-2.5 px-4 text-right font-semibold text-slate-900">
                          ₹{(bill.utilityFee || 0).toLocaleString()}
                        </td>
                      </tr>
                    )}
                    {Boolean(bill.additionalCharges) && (
                      <tr className="bg-amber-50/40">
                        <td className="py-2.5 px-4 font-medium text-amber-900">
                          Additional Adjustments
                          {bill.additionalChargesReason && (
                            <span className="block text-[11px] text-amber-700 italic">
                              "{bill.additionalChargesReason}"
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-right font-semibold text-amber-900">
                          +₹{(bill.additionalCharges || 0).toLocaleString()}
                        </td>
                      </tr>
                    )}
                    {Boolean(bill.lateFee) && (
                      <tr className="bg-rose-50/40">
                        <td className="py-2.5 px-4 font-medium text-rose-900">
                          Overdue Late Fee
                        </td>
                        <td className="py-2.5 px-4 text-right font-semibold text-rose-900">
                          +₹{(bill.lateFee || 0).toLocaleString()}
                        </td>
                      </tr>
                    )}
                    {Boolean(bill.discountAmount) && (
                      <tr className="bg-emerald-50/40">
                        <td className="py-2.5 px-4 font-medium text-emerald-900">
                          Concession / Discount
                          {bill.discountReason && (
                            <span className="block text-[11px] text-emerald-700 italic">
                              "{bill.discountReason}"
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-right font-semibold text-emerald-900">
                          -₹{(bill.discountAmount || 0).toLocaleString()}
                        </td>
                      </tr>
                    )}
                  </tbody>
                  <tfoot className="bg-[#F5F1E8] font-bold text-slate-900 border-t border-[#D9DED7]">
                    <tr>
                      <td className="py-3 px-4 text-sm font-extrabold text-[#17251D]">
                        Total Invoiced Amount
                      </td>
                      <td className="py-3 px-4 text-right text-sm font-black text-[#17251D]">
                        ₹{(bill.totalAmount || 0).toLocaleString()}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 px-4 text-xs font-semibold text-emerald-800">
                        Total Amount Paid
                      </td>
                      <td className="py-2 px-4 text-right text-xs font-bold text-emerald-800">
                        ₹{(bill.paidAmount || 0).toLocaleString()}
                      </td>
                    </tr>
                    <tr className="border-t border-[#D9DED7] bg-white">
                      <td className="py-3 px-4 text-sm font-black text-amber-800">
                        Balance Outstanding Due
                      </td>
                      <td className="py-3 px-4 text-right text-base font-black text-amber-700">
                        ₹{outstanding.toLocaleString()}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* Payment History / Receipts Section */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2 flex items-center justify-between">
                <span>Recorded Payments & Official Receipts ({bill.payments?.length || 0})</span>
              </h3>

              {bill.payments && bill.payments.length > 0 ? (
                <div className="space-y-2.5">
                  {bill.payments.map((pmt: PaymentTransaction, idx: number) => {
                    const isReversed = pmt.status === "REVERSED";
                    const receiptIdentifier =
                      pmt.receiptNumber ||
                      (typeof pmt.receiptId === "object"
                        ? (pmt.receiptId as any)?.receiptNumber || (pmt.receiptId as any)?._id
                        : pmt.receiptId) ||
                      pmt._id;

                    return (
                      <div
                        key={pmt._id || idx}
                        className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 text-xs transition ${isReversed
                            ? "bg-slate-50 border-slate-200 opacity-60"
                            : "bg-white border-[#D9DED7] hover:border-[#28513D]/40"
                          }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold ${isReversed
                                ? "bg-rose-100 text-rose-700"
                                : "bg-emerald-100 text-[#28513D]"
                              }`}
                          >
                            <FileCheck2 size={18} />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900">
                                ₹{(pmt.amount || 0).toLocaleString()}
                              </span>
                              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#F5F1E8] text-slate-700 border border-[#D9DED7]">
                                {pmt.paymentMethod}
                              </span>
                              {isReversed && (
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                                  REVERSED
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {pmt.paymentDate
                                ? new Date(pmt.paymentDate).toLocaleDateString()
                                : "—"}{" "}
                              {pmt.referenceNumber && (
                                <span>• Ref: {pmt.referenceNumber}</span>
                              )}
                            </p>
                          </div>
                        </div>

                        {/* Receipt & Reversal Actions */}
                        {!isReversed && (
                          <div className="flex items-center gap-1.5 flex-wrap justify-end">
                            {onOpenReceiptModal && (
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onOpenReceiptModal(receiptIdentifier);
                                }}
                                className="px-2.5 py-1.5 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-slate-700 text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
                                title="View receipt on screen"
                              >
                                <Eye size={12} />
                                <span>View</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDownloadPdfReceipt(receiptIdentifier)}
                              disabled={downloadingReceiptId === receiptIdentifier}
                              className="px-2.5 py-1.5 rounded-xl border border-[#28513D] text-[#28513D] hover:bg-[#28513D]/10 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                              title="Download official branded A4 PDF receipt"
                            >
                              {downloadingReceiptId === receiptIdentifier ? (
                                <Loader2 size={13} className="animate-spin" />
                              ) : (
                                <Download size={13} />
                              )}
                              <span>PDF</span>
                            </button>
                            {onOpenCancelPayment && (
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onOpenCancelPayment(
                                    pmt._id,
                                    pmt.amount || 0,
                                    pmt.referenceNumber,
                                  );
                                }}
                                className="px-2.5 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
                                title="Reverse this payment entry"
                              >
                                <RotateCcw size={12} />
                                <span>Reverse</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] text-center text-xs text-slate-500">
                  No payments have been recorded for this invoice yet.
                </div>
              )}
            </div>

            {/* Internal Notes / Audit Remarks */}
            {bill.notes && (
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-0.5">
                  Internal Invoice Notes
                </span>
                <p className="text-slate-700 leading-relaxed">{bill.notes}</p>
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  );
};
