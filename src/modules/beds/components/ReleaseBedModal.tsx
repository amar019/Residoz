import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  UserMinus,
  Loader2,
  ShieldCheck,
  CheckCircle2,
  BedDouble,
  AlertTriangle,
  Info,
} from "lucide-react";
import type { Bed, BedCheckoutSummary } from "../../../types/roomBed.types";
import type { DepositRecord, DepositPaymentMethod } from "../../../types/deposit.types";
import {
  useLazyGetBedCheckoutSummaryQuery,
  useLazyGetDepositByIdQuery,
  useLazyGetDepositsQuery,
  useRefundDepositMutation,
  useReleaseBedMutation,
} from "../../../Redux/services/residozApi";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import {
  describePaymentConflictError,
  executeWithIdempotency,
  generateIdempotencyKey,
} from "../../../utils/idempotency";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";
import { Modal } from "../../../components/common/Modal";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";

interface ReleaseBedModalProps {
  isOpen: boolean;
  onClose: () => void;
  bed: Bed | null;
  onSuccess: () => void;
  occupantName?: string;
  roomNumber?: string;
  onOpenDepositRefund?: (depositInfo: any) => void;
}

const REFUND_METHODS: { value: DepositPaymentMethod; label: string }[] = [
  { value: "BANK_TRANSFER", label: "Bank Transfer (NEFT / IMPS / RTGS)" },
  { value: "UPI", label: "UPI" },
  { value: "CASH", label: "Cash" },
  { value: "CHEQUE", label: "Cheque" },
  { value: "CARD", label: "Debit / Credit Card" },
];

const QUICK_DEDUCTION_REASONS = [
  "Room Deep Cleaning",
  "Key / Access Card Loss",
  "Wall Paint Repairs",
  "Utility Arrears",
];

const resolveBedId = (b: Bed | null): string => {
  if (!b) return "";
  if (typeof b === "string") return b;
  if (typeof b._id === "object" && (b._id as any)?._id) return String((b._id as any)._id);
  if (typeof b._id === "string") return b._id;
  if (typeof (b as any).id === "string") return (b as any).id;
  return String(b._id || (b as any).id || "");
};

const resolveUserId = (bed: Bed | null, summary: any): string => {
  if (!bed && !summary) return "";
  const candidates = [
    typeof summary?.resident === "string" ? summary.resident : summary?.resident?._id,
    summary?.userId,
    summary?.residentId,
    typeof bed?.allocatedTo === "string" ? bed.allocatedTo : (bed?.allocatedTo as any)?._id,
    typeof bed?.userId === "string" ? bed.userId : (bed?.userId as any)?._id,
    typeof bed?.allocation?.userId === "string" ? bed.allocation.userId : (bed?.allocation?.userId as any)?._id,
  ];
  return candidates.find((c) => Boolean(c && typeof c === "string")) || "";
};

const extractDepositRecord = (res: any): DepositRecord | null => {
  if (!res) return null;
  if (res.deposit && typeof res.deposit === "object") return res.deposit;
  if (res.data?.deposit && typeof res.data.deposit === "object") return res.data.deposit;
  if (res.data?.data && typeof res.data.data === "object") return res.data.data;
  if (res.data && typeof res.data === "object" && (res.data.depositAmount !== undefined || res.data._id)) {
    return res.data;
  }
  if (typeof res === "object" && (res.depositAmount !== undefined || res._id)) return res;
  return null;
};

export const ReleaseBedModal: React.FC<ReleaseBedModalProps> = ({
  isOpen,
  onClose,
  bed,
  onSuccess,
  occupantName,
  roomNumber,
}) => {
  // Form states
  const [remarks, setRemarks] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [triggerGetBedCheckoutSummary] = useLazyGetBedCheckoutSummaryQuery();
  const [triggerGetDepositById] = useLazyGetDepositByIdQuery();
  const [triggerGetDeposits] = useLazyGetDepositsQuery();
  const [refundDeposit] = useRefundDepositMutation();
  const [releaseBed] = useReleaseBedMutation();
  const refundIdempotencyKeyRef = useRef<string>("");
  const isSubmittingRef = useRef<boolean>(false);
  const [processingMessage, setProcessingMessage] = useState<string | null>(null);

  // Deposit Settlement states
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);
  const [hasActiveDeposit, setHasActiveDeposit] = useState(false);
  const [activeDeposit, setActiveDeposit] = useState<DepositRecord | null>(null);
  const [checkoutSummary, setCheckoutSummary] = useState<BedCheckoutSummary | null>(null);

  // Settlement financial form inputs
  const [depositAmount, setDepositAmount] = useState<number>(0);
  const [paidAmount, setPaidAmount] = useState<number>(0);
  const [refundAmount, setRefundAmount] = useState<number | "">("");
  const [deductionAmount, setDeductionAmount] = useState<number | "">("");
  const [paymentMethod, setPaymentMethod] = useState<DepositPaymentMethod>("UPI");
  const [referenceNumber, setReferenceNumber] = useState<string>("");
  const [settlementRemarks, setSettlementRemarks] = useState<string>("");
  const [refundReason, setRefundReason] = useState<string>("");
  const [deductionReason, setDeductionReason] = useState<string>("");

  // Load checkout summary when modal opens
  const loadSummary = useCallback(async () => {
    if (!bed) return;
    const bedId = resolveBedId(bed);
    if (!bedId) return;

    setIsLoadingSummary(true);
    setFormError(null);

    try {
      const summaryRes = await triggerGetBedCheckoutSummary(bedId).unwrap();
      const summary = (summaryRes as any)?.data?.data || (summaryRes as any)?.data || summaryRes;
      setCheckoutSummary(summary);

      // Determine active deposit requirement
      const hasDeposit = Boolean(
        summary?.hasActiveDeposit ||
        summary?.requiresDepositSettlement ||
        summary?.deposit ||
        summary?.depositId ||
        (bed.depositAmount && bed.depositAmount > 0) ||
        (bed.allocation?.depositAmount && bed.allocation.depositAmount > 0)
      );

      // 1. Resolve depositId
      let depositId =
        (typeof summary?.deposit === "string" ? summary.deposit : summary?.deposit?._id) ||
        summary?.depositId ||
        summary?.deposit_id ||
        summary?.activeDepositId ||
        "";

      let dep: DepositRecord | null =
        summary?.deposit && typeof summary.deposit === "object" ? summary.deposit : null;

      // 2. If deposit record isn't full or is missing amounts, fetch by depositId
      if (depositId && (!dep || (!dep.paidAmount && !dep.depositAmount))) {
        try {
          const depRes = await triggerGetDepositById(depositId).unwrap();
          const fetchedDep = extractDepositRecord(depRes);
          if (fetchedDep) dep = fetchedDep;
        } catch (fetchErr) {
          console.warn("Failed to fetch deposit by ID:", fetchErr);
        }
      }

      // 3. If still missing, query deposits by resident userId or search bedNumber
      const userId = resolveUserId(bed, summary);
      if ((!dep || (!dep.paidAmount && !dep.depositAmount)) && (userId || bed.bedNumber)) {
        try {
          const queryParams: any = { limit: 10 };
          if (userId) queryParams.userId = userId;
          else if (bed.bedNumber) queryParams.search = bed.bedNumber;

          const listRes = await triggerGetDeposits(queryParams).unwrap();
          const depositsList: DepositRecord[] =
            (listRes as any)?.data?.deposits || (listRes as any)?.deposits || [];

          if (Array.isArray(depositsList) && depositsList.length > 0) {
            const matchedDep =
              depositsList.find(
                (d) =>
                  (typeof d.bed === "object" ? d.bed?._id === bedId : d.bed === bedId) ||
                  (typeof d.bed === "object" ? d.bed?.bedNumber === bed.bedNumber : false)
              ) ||
              depositsList.find(
                (d) =>
                  d.status === "PAID" ||
                  d.status === "PARTIALLY_PAID" ||
                  d.status === "PENDING"
              ) ||
              depositsList[0];

            if (matchedDep) {
              dep = matchedDep;
              if (!depositId) depositId = matchedDep._id;
            }
          }
        } catch (listErr) {
          console.warn("Failed to query deposits list for resident/bed:", listErr);
        }
      }

      setActiveDeposit(dep);

      // 4. Resolve Original Deposit Amount
      const candidateOriginal = [
        dep?.depositAmount,
        (dep as any)?.amount,
        (dep as any)?.securityDeposit,
        (dep as any)?.totalAmount,
        summary?.depositAmount,
        summary?.amount,
        summary?.securityDeposit,
        bed?.depositAmount,
        bed?.allocation?.depositAmount,
        (bed as any)?.securityDeposit,
        (bed as any)?.deposit,
        (bed?.allocatedTo as any)?.currentAllocation?.bed?.depositAmount,
      ];
      const original =
        candidateOriginal.find((v) => typeof v === "number" && v > 0) ?? 0;

      // 5. Resolve Collected / Paid Amount
      const candidatePaid = [
        dep?.paidAmount,
        (dep as any)?.collectedAmount,
        (dep as any)?.paidDeposit,
        summary?.paidAmount,
        summary?.collectedAmount,
        summary?.refundableAmount,
      ];
      let paid = candidatePaid.find((v) => typeof v === "number" && v > 0) ?? 0;

      // Default to original if status is PAID or full deposit collected
      if (paid === 0 && (dep?.status === "PAID" || (!dep?.status && original > 0))) {
        paid = original;
      }

      const initialRefund = paid > 0 ? paid : (original > 0 ? original : 0);

      setDepositAmount(original);
      setPaidAmount(paid > 0 ? paid : original);
      setRefundAmount(initialRefund);
      setDeductionAmount(0);

      if (dep?.paymentMethod) {
        setPaymentMethod((dep.paymentMethod as DepositPaymentMethod) || "UPI");
      }
      if (dep?.referenceNumber) {
        setReferenceNumber(dep.referenceNumber);
      }
      if (dep?.notes) {
        setSettlementRemarks(dep.notes);
      }
      if (dep?.refundReason) {
        setRefundReason(dep.refundReason);
      } else {
        setRefundReason("Resident checkout - balance security deposit returned");
      }
      if (dep?.deductionReason) {
        setDeductionReason(dep.deductionReason);
      }

      setHasActiveDeposit(hasDeposit || paid > 0 || original > 0);
    } catch (err: unknown) {
      console.warn("Could not retrieve bed checkout summary:", err);
      const bedDeposit =
        bed?.depositAmount ||
        bed?.allocation?.depositAmount ||
        (bed as any)?.securityDeposit ||
        0;

      if (bedDeposit > 0) {
        setHasActiveDeposit(true);
        setDepositAmount(bedDeposit);
        setPaidAmount(bedDeposit);
        setRefundAmount(bedDeposit);
        setDeductionAmount(0);
      } else {
        setHasActiveDeposit(false);
      }
    } finally {
      setIsLoadingSummary(false);
    }
  }, [bed]);

  useEffect(() => {
    if (isOpen && bed) {
      setRemarks("");
      setFormError(null);
      setProcessingMessage(null);
      refundIdempotencyKeyRef.current = generateIdempotencyKey();
      isSubmittingRef.current = false;
      loadSummary();
    } else if (!isOpen) {
      refundIdempotencyKeyRef.current = "";
      isSubmittingRef.current = false;
    }
  }, [isOpen, bed, loadSummary]);

  if (!isOpen || !bed) return null;

  // Formatting helpers
  const cleanBedNumber = bed.bedNumber.trim();
  const bedLabel = cleanBedNumber.toLowerCase().startsWith("bed")
    ? cleanBedNumber
    : `Bed ${cleanBedNumber}`;

  const residentName =
    occupantName ||
    (checkoutSummary?.resident &&
      ((checkoutSummary.resident as any).fullName ||
        (checkoutSummary.resident as any).name ||
        ((checkoutSummary.resident as any).profile?.firstName
          ? `${(checkoutSummary.resident as any).profile.firstName} ${(checkoutSummary.resident as any).profile.lastName || ""}`.trim()
          : formatPhoneDisplay((checkoutSummary.resident as any).mobile)))) ||
    (typeof bed.allocatedTo === "object" && bed.allocatedTo
      ? `${bed.allocatedTo.profile?.firstName || ""} ${bed.allocatedTo.profile?.lastName || ""}`.trim() ||
        formatPhoneDisplay(bed.allocatedTo.mobile)
      : "Resident");

  const effectiveBaseAmount = paidAmount > 0 ? paidAmount : depositAmount;
  const numRefund = typeof refundAmount === "number" ? refundAmount : 0;
  const numDeduction = typeof deductionAmount === "number" ? deductionAmount : 0;
  const totalSettled = numRefund + numDeduction;
  const isSettlementExceeded = effectiveBaseAmount > 0 && totalSettled > effectiveBaseAmount;
  const isFullyAccounted = effectiveBaseAmount > 0 && totalSettled === effectiveBaseAmount;

  // Split calculations for visual progress bar
  const refundPercent =
    effectiveBaseAmount > 0
      ? Math.min(100, Math.max(0, (numRefund / effectiveBaseAmount) * 100))
      : 100;
  const deductionPercent =
    effectiveBaseAmount > 0
      ? Math.min(100, Math.max(0, (numDeduction / effectiveBaseAmount) * 100))
      : 0;

  const handleRefundChange = (val: string) => {
    if (val === "") {
      setRefundAmount("");
      return;
    }
    const num = Number(val);
    setRefundAmount(num);
    const base = effectiveBaseAmount;
    if (base > 0 && num <= base) {
      setDeductionAmount(base - num);
    }
  };

  const handleDeductionChange = (val: string) => {
    if (val === "") {
      setDeductionAmount("");
      return;
    }
    const num = Number(val);
    setDeductionAmount(num);
    const base = effectiveBaseAmount;
    if (base > 0 && num <= base) {
      setRefundAmount(base - num);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;
    setFormError(null);

    const bedId = resolveBedId(bed);
    if (!bedId) {
      setFormError("Invalid bed identifier. Unable to proceed.");
      return;
    }

    if (hasActiveDeposit) {
      if (effectiveBaseAmount > 0 && totalSettled <= 0) {
        setFormError("Total settlement amount must be greater than zero.");
        return;
      }
      if (isSettlementExceeded) {
        setFormError(
          `Settlement sum (₹${totalSettled.toLocaleString()}) cannot exceed the collected deposit amount of ₹${effectiveBaseAmount.toLocaleString()}.`
        );
        return;
      }
      if (numDeduction > 0 && !deductionReason.trim()) {
        setFormError("Please specify a deduction reason for retained damages.");
        return;
      }
    }

    if (!refundIdempotencyKeyRef.current) {
      refundIdempotencyKeyRef.current = generateIdempotencyKey();
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setProcessingMessage(null);
    try {
      if (hasActiveDeposit) {
        // Attempt combined release first (supported by backend)
        let combinedSuccess = false;
        try {
          const combinedRes = await releaseBed({
            bedId,
            payload: {
              remarks: remarks.trim() || settlementRemarks.trim() || undefined,
              settleDeposit: true,
              refundAmount: numRefund,
              deductionAmount: numDeduction,
              paymentMethod,
              referenceNumber: referenceNumber.trim() || undefined,
              refundReason:
                numRefund > 0
                  ? refundReason.trim() ||
                    "Resident checkout - balance security deposit returned"
                  : undefined,
              deductionReason: numDeduction > 0 ? deductionReason.trim() : undefined,
              notes: settlementRemarks.trim() || undefined,
            },
          }).unwrap();

          const cData =
            (combinedRes as any)?.data?.data ||
            (combinedRes as any)?.data ||
            combinedRes;
          if (combinedRes.success && !cData?.requiresDepositSettlement) {
            combinedSuccess = true;
          }
        } catch (combinedErr) {
          console.warn(
            "Combined release failed or requires separate settlement, falling back to sequential:",
            combinedErr
          );
        }

        // If combined release did not complete, execute atomic sequential settlement
        if (!combinedSuccess) {
          const depId = activeDeposit?._id || checkoutSummary?.depositId;
          if (!depId) {
            throw new Error(
              "Unable to identify active security deposit ID for settlement."
            );
          }

          const refundRes = await executeWithIdempotency(
            (key) =>
              refundDeposit({
                depositId: depId,
                payload: {
                  refundAmount: numRefund,
                  deductionAmount: numDeduction,
                  refundReason:
                    numRefund > 0
                      ? refundReason.trim() ||
                        "Resident checkout - balance security deposit returned"
                      : undefined,
                  deductionReason: numDeduction > 0 ? deductionReason.trim() : undefined,
                  paymentMethod,
                  referenceNumber: referenceNumber.trim() || undefined,
                  notes: settlementRemarks.trim() || undefined,
                },
                idempotencyKey: key,
              }).unwrap(),
            {
              key: refundIdempotencyKeyRef.current,
              onProcessingRetry: () => {
                setProcessingMessage("Processing payment...");
              },
              onRotateKey: () => {
                refundIdempotencyKeyRef.current = generateIdempotencyKey();
              },
              onConcurrentConflict: () => {
                loadSummary();
              },
            },
          );

          if (!refundRes.success) {
            throw new Error(
              refundRes.message || "Failed to process security deposit refund."
            );
          }

          const releaseRes = await releaseBed({
            bedId,
            payload: {
              remarks: remarks.trim() || settlementRemarks.trim() || undefined,
            },
          }).unwrap();

          if (!releaseRes.success) {
            throw new Error(
              releaseRes.message ||
                "Deposit was settled, but bed release failed. Please retry release."
            );
          }
        }

        showToastSuccess(
          `Security deposit settled and ${bedLabel} released.`
        );
        onSuccess();
        onClose();
        return;
      }

      // Standard Bed Release without active deposit
      const res = await releaseBed({
        bedId,
        payload: {
          remarks: remarks.trim() || undefined,
        },
      }).unwrap();

      const resData = (res as any)?.data?.data || (res as any)?.data || res;
      if (resData?.requiresDepositSettlement) {
        setHasActiveDeposit(true);
        if (resData.depositId && !activeDeposit) {
          try {
            const depRes = await triggerGetDepositById(resData.depositId).unwrap();
            const dep = extractDepositRecord(depRes);
            if (dep) {
              setActiveDeposit(dep);
              const paid = dep.paidAmount || dep.depositAmount || 0;
              setDepositAmount(dep.depositAmount || paid);
              setPaidAmount(paid);
              setRefundAmount(paid);
              setDeductionAmount(0);
            }
          } catch {
            // fallback
          }
        }
        setFormError(
          "Active deposit settlement is required. Please verify the settlement details above and confirm."
        );
        return;
      }

      if (res.success) {
        showToastSuccess(`${bedLabel} released and reset to AVAILABLE.`);
        onSuccess();
        onClose();
      } else {
        setFormError(res.message || "Failed to release bed.");
      }
    } catch (err: unknown) {
      const conflict = describePaymentConflictError(err);
      if (conflict) {
        setFormError(conflict.message);
        showErrorAlert(conflict.title, conflict.message);
      } else {
        const msg = extractApiErrorMessage(err, "Failed to release bed");
        setFormError(msg);
        showErrorAlert("Bed Release Failed", msg);
      }
    } finally {
      isSubmittingRef.current = false;
      setProcessingMessage(null);
      setIsSubmitting(false);
    }
  };

  const isFormValid =
    !isSubmitting &&
    !isLoadingSummary &&
    (!hasActiveDeposit ||
      (!isSettlementExceeded &&
        totalSettled > 0 &&
        !(numDeduction > 0 && !deductionReason.trim())));

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Release Occupied Bed"
      subtitle={`De-allocate ${residentName} from ${bedLabel}${roomNumber ? ` (Room ${roomNumber})` : ""}`}
      icon={UserMinus}
      maxWidth={hasActiveDeposit ? "max-w-xl" : "max-w-md"}
      preventClose={isSubmitting}
      contentClassName="no-scrollbar"
      footer={
        <div className="flex items-center justify-end gap-3 w-full">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2.5 rounded-xl border border-[#D9DED7] text-xs font-semibold text-slate-700 hover:bg-[#F5F1E8] transition cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="release-bed-modal-form"
            disabled={!isFormValid}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold shadow-xs flex items-center gap-2 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              hasActiveDeposit
                ? "bg-[#28513D] hover:bg-[#1f4c39] active:bg-[#16382a] text-white shadow-md shadow-[#28513D]/20"
                : "bg-rose-50 hover:bg-rose-100 active:bg-rose-200 text-rose-700 border border-rose-300"
            }`}
          >
            {isSubmitting ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>
                  {processingMessage ||
                    (hasActiveDeposit ? "Settling & Releasing..." : "Releasing Bed...")}
                </span>
              </>
            ) : hasActiveDeposit ? (
              <>
                <CheckCircle2 size={14} />
                <span>Confirm Settlement & Release</span>
              </>
            ) : (
              <>
                <UserMinus size={14} className="text-rose-600" />
                <span>Confirm Bed Release</span>
              </>
            )}
          </button>
        </div>
      }
    >
      <form
        id="release-bed-modal-form"
        onSubmit={handleSubmit}
        className="p-5 sm:p-6 space-y-4"
      >
        {formError && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2.5 shadow-2xs">
            <AlertTriangle size={15} className="shrink-0 mt-0.5 text-rose-600" />
            <div className="flex-1 leading-relaxed">{formError}</div>
          </div>
        )}

        {/* 1. Resident & Bed Context Card */}
        <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] flex items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#28513D]/10 text-[#28513D] flex items-center justify-center font-bold text-sm border border-[#28513D]/20 shrink-0">
              {residentName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">
                Assigned Resident
              </span>
              <span className="font-bold text-sm text-[#17251D] truncate block">
                {residentName}
              </span>
            </div>
          </div>

          <div className="text-right shrink-0 space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white border border-[#D9DED7] text-xs font-bold text-[#17251D] shadow-2xs">
              <BedDouble size={13} className="text-[#28513D]" />
              <span>{bedLabel}</span>
              {roomNumber && <span className="text-slate-400 font-normal">• Rm {roomNumber}</span>}
            </div>
            <div>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 inline-block">
                {(checkoutSummary?.bed as any)?.status || bed.status}
              </span>
            </div>
          </div>
        </div>

        {/* 2. Loading State */}
        {isLoadingSummary && (
          <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] flex items-center justify-center gap-2.5 text-xs text-slate-600">
            <Loader2 size={16} className="animate-spin text-[#28513D]" />
            <span className="font-medium">Verifying active security deposit & checkout summary...</span>
          </div>
        )}

        {/* 3. Deposit Refund & Move-Out Settlement Section */}
        {!isLoadingSummary && hasActiveDeposit && (
          <div className="rounded-2xl border border-[#D9DED7] bg-white p-4 sm:p-5 space-y-4 shadow-xs">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#D9DED7] pb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-[#28513D]/10 text-[#28513D] flex items-center justify-center border border-[#28513D]/20">
                  <ShieldCheck size={16} />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-[#17251D]">Security Deposit Settlement</h3>
                  <p className="text-[11px] text-slate-500">
                    Settle balance to free bed for future occupants
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 shrink-0">
                Settlement Required
              </span>
            </div>

            {/* Financial Amounts Summary Cards */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#F5F1E8] border border-[#D9DED7]">
                <span className="text-slate-500 text-[10px] block font-medium">Agreed Deposit</span>
                {depositAmount > 0 ? (
                  <span className="text-sm font-bold text-slate-800 mt-0.5 block">
                    ₹{depositAmount.toLocaleString()}
                  </span>
                ) : (
                  <div className="flex items-center gap-1 mt-0.5">
                    <span className="text-xs font-bold text-slate-500">₹</span>
                    <input
                      type="number"
                      min="0"
                      value={depositAmount || ""}
                      placeholder="Enter agreed"
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        setDepositAmount(val);
                        if (paidAmount === 0) {
                          setPaidAmount(val);
                          setRefundAmount(val);
                          setDeductionAmount(0);
                        }
                      }}
                      className="w-full text-xs font-bold text-slate-800 border-b border-dashed border-slate-300 outline-none bg-transparent"
                    />
                  </div>
                )}
              </div>

              <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200">
                <span className="text-emerald-800 text-[10px] block font-medium">
                  Collected / Available
                </span>
                {paidAmount > 0 ? (
                  <span className="text-sm font-bold text-[#28513D] mt-0.5 block">
                    ₹{paidAmount.toLocaleString()}
                  </span>
                ) : (
                  <div className="flex items-center gap-1 mt-0.5">
                    <span className="text-xs font-bold text-emerald-700">₹</span>
                    <input
                      type="number"
                      min="0"
                      value={paidAmount || ""}
                      placeholder="Enter collected"
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        setPaidAmount(val);
                        setRefundAmount(val);
                        setDeductionAmount(0);
                      }}
                      className="w-full text-xs font-bold text-[#28513D] border-b border-dashed border-[#28513D]/40 outline-none bg-transparent"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Refund & Deduction Interactive Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Refund Input */}
              <div className="p-3 rounded-xl bg-white border border-emerald-200 focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:border-emerald-500 transition space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-[11px] font-bold text-emerald-900">
                    Refund to Resident
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const base = effectiveBaseAmount;
                      setRefundAmount(base);
                      setDeductionAmount(0);
                    }}
                    className="text-[10px] font-bold text-emerald-700 hover:text-emerald-900 hover:underline cursor-pointer flex items-center gap-0.5"
                  >
                    <span>Full 100%</span>
                  </button>
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-emerald-700">
                    ₹
                  </span>
                  <input
                    type="number"
                    min="0"
                    max={effectiveBaseAmount > 0 ? effectiveBaseAmount : undefined}
                    value={refundAmount}
                    onChange={(e) => handleRefundChange(e.target.value)}
                    className="w-full pl-7 pr-3 py-1.5 rounded-lg border border-emerald-100 bg-emerald-50/30 text-xs font-bold text-emerald-950 focus:outline-none"
                    required
                  />
                </div>
              </div>

              {/* Deduction Input */}
              <div className="p-3 rounded-xl bg-white border border-amber-200 focus-within:ring-2 focus-within:ring-amber-500/20 focus-within:border-amber-500 transition space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-[11px] font-bold text-amber-900">
                    Damage Deductions
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const base = effectiveBaseAmount;
                      setDeductionAmount(base);
                      setRefundAmount(0);
                    }}
                    className="text-[10px] font-bold text-amber-700 hover:text-amber-900 hover:underline cursor-pointer"
                  >
                    Retain All
                  </button>
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-amber-700">
                    ₹
                  </span>
                  <input
                    type="number"
                    min="0"
                    max={effectiveBaseAmount > 0 ? effectiveBaseAmount : undefined}
                    value={deductionAmount}
                    onChange={(e) => handleDeductionChange(e.target.value)}
                    className="w-full pl-7 pr-3 py-1.5 rounded-lg border border-amber-100 bg-amber-50/30 text-xs font-bold text-amber-950 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Visual Settlement Ratio Bar */}
            <div className="space-y-1.5 pt-1">
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden flex">
                <div
                  style={{ width: `${refundPercent}%` }}
                  className="bg-[#28513D] transition-all duration-300"
                  title={`Refund: ₹${numRefund}`}
                />
                <div
                  style={{ width: `${deductionPercent}%` }}
                  className="bg-amber-400 transition-all duration-300"
                  title={`Deduction: ₹${numDeduction}`}
                />
              </div>

              <div className="flex justify-between items-center text-[11px]">
                <span className="text-slate-600 font-medium">
                  Settled:{" "}
                  <b className="text-[#17251D]">
                    ₹{totalSettled.toLocaleString()} / ₹{effectiveBaseAmount.toLocaleString()}
                  </b>
                </span>
                {isSettlementExceeded ? (
                  <span className="text-rose-600 font-bold flex items-center gap-1">
                    <AlertTriangle size={12} />
                    <span>Exceeds collected deposit</span>
                  </span>
                ) : isFullyAccounted ? (
                  <span className="text-[#28513D] font-bold flex items-center gap-1">
                    <CheckCircle2 size={12} />
                    <span>100% Accounted For</span>
                  </span>
                ) : (
                  <span className="text-slate-400 italic">
                    Remaining: ₹{(effectiveBaseAmount - totalSettled).toLocaleString()}
                  </span>
                )}
              </div>
            </div>

            {/* Deduction Reason (if deduction > 0) */}
            {numDeduction > 0 && (
              <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200/80 space-y-2 animate-in fade-in duration-150">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-amber-950 flex items-center gap-1">
                    <span>Deduction Reason</span>
                    <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[10px] text-amber-700 italic">Quick suggestions:</span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {QUICK_DEDUCTION_REASONS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setDeductionReason(r)}
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold border transition cursor-pointer ${
                        deductionReason === r
                          ? "bg-amber-200 text-amber-900 border-amber-300"
                          : "bg-white text-amber-800 border-amber-200 hover:bg-amber-100/50"
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  value={deductionReason}
                  onChange={(e) => setDeductionReason(e.target.value)}
                  placeholder="Specify damage repair, paint cost, or cleaning dues..."
                  className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-white text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                  required
                />
              </div>
            )}

            {/* Payment Method & Transaction Reference */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as DepositPaymentMethod)}
                  className="w-full px-3 py-2 rounded-xl border border-[#D9DED7] bg-white text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] cursor-pointer"
                >
                  {REFUND_METHODS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700">Reference / UTR #</label>
                <input
                  type="text"
                  value={referenceNumber}
                  onChange={(e) => setReferenceNumber(e.target.value)}
                  placeholder="e.g. UPI Ref / IMPS-XXXXXXXX"
                  className="w-full px-3 py-2 rounded-xl border border-[#D9DED7] bg-white text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D]"
                />
              </div>
            </div>

            {/* Settlement Remarks */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-700">
                Settlement Notes <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                value={settlementRemarks}
                onChange={(e) => setSettlementRemarks(e.target.value)}
                placeholder="e.g. Security deposit returned via UPI upon key handover"
                className="w-full px-3 py-2 rounded-xl border border-[#D9DED7] bg-white text-xs text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D]"
              />
            </div>
          </div>
        )}

        {/* 4. Release Reason / Remarks */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
            <span>
              Release Reason / Remarks <span className="text-slate-400 font-normal">(Optional)</span>
            </span>
          </label>
          <textarea
            rows={2}
            placeholder="e.g. Resident completed move-out, room inspected, keys received..."
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] text-xs text-[#17251D] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] bg-white resize-none"
          />
        </div>

        {/* 5. Compact Info Notice */}
        <div className="p-3 rounded-xl bg-[#F5F1E8] border border-[#D9DED7] text-[11px] text-slate-600 flex items-start gap-2">
          <Info size={14} className="text-[#28513D] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Releasing immediately resets <b>{bedLabel}</b> to <b>AVAILABLE</b>. Deposit records & receipts remain preserved in <b>Finance → Security Deposits</b>.
          </p>
        </div>
      </form>
    </Modal>
  );
};

export default ReleaseBedModal;
