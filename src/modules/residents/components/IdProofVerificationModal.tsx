import React, { useState, useEffect } from "react";
import {
  ShieldCheck,
  XCircle,
  FileText,
  ExternalLink,
  User,
  BedDouble,
  RotateCw,
  ZoomIn,
  ZoomOut,
  AlertCircle,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { Modal } from "../../../components/common/Modal";
import { IdProofStatusBadge } from "./IdProofStatusBadge";
import type { PgResidentUser, ResidentIdProof } from "../../../types/management.types";
import { useAppDispatch } from "../../../Redux/store";
import { verifyResidentIdProofThunk } from "../../pgAdmin/pgAdminSlice";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";

interface IdProofVerificationModalProps {
  resident: PgResidentUser | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const PRESET_REJECTION_REASONS = [
  "Document photo is blurry and text/number is unreadable",
  "ID number or full name is obscured or cropped",
  "Name on document does not match resident profile",
  "Document has expired or is invalid",
  "Back side of the document is missing",
  "Invalid or unsupported document type uploaded",
];

export const IdProofVerificationModal: React.FC<IdProofVerificationModalProps> = ({
  resident,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const dispatch = useAppDispatch();

  // Document state
  const [activeSide, setActiveSide] = useState<"FRONT" | "BACK">("FRONT");
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [rotation, setRotation] = useState<number>(0);

  // Verification/Rejection state
  const [isRejectMode, setIsRejectMode] = useState<boolean>(false);
  const [rejectionReason, setRejectionReason] = useState<string>("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Extract ID Proof details safely from resident or resident.profile
  const idProof: ResidentIdProof | undefined =
    resident?.idProof || (resident?.profile as any)?.idProof;

  const residentId = resident?._id || (resident as any)?.id || "";
  const fullName =
    `${resident?.profile?.firstName || ""} ${resident?.profile?.lastName || ""}`.trim() ||
    "Resident";

  // Reset state when modal opens or resident changes
  useEffect(() => {
    if (isOpen) {
      setActiveSide("FRONT");
      setZoomLevel(1);
      setRotation(0);
      setIsRejectMode(false);
      setRejectionReason(idProof?.rejectionReason || "");
      setValidationError(null);
      setIsSubmitting(false);
    }
  }, [isOpen, resident, idProof]);

  if (!isOpen || !resident) return null;

  const frontUrl = idProof?.documentUrl;
  const backUrl = idProof?.documentBackUrl;
  const currentImageUrl = activeSide === "FRONT" ? frontUrl : backUrl || frontUrl;
  const hasBackImage = Boolean(backUrl);
  const isPdf = Boolean(currentImageUrl?.toLowerCase().endsWith(".pdf"));

  // Check if resident has uploaded any document
  const hasDocument = Boolean(frontUrl);

  const handleZoomIn = () => setZoomLevel((prev) => Math.min(prev + 0.25, 2.5));
  const handleZoomOut = () => setZoomLevel((prev) => Math.max(prev - 0.25, 0.75));
  const handleRotate = () => setRotation((prev) => (prev + 90) % 360);

  // Submit Verification (VERIFIED)
  const handleVerify = async () => {
    if (!residentId) return;
    setValidationError(null);
    setIsSubmitting(true);

    try {
      await dispatch(
        verifyResidentIdProofThunk({
          userId: residentId,
          payload: { status: "VERIFIED" },
        }),
      ).unwrap();

      showToastSuccess(`ID proof for ${fullName} verified successfully!`);
      if (onSuccess) onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to verify resident ID proof");
      setValidationError(msg);
      showErrorAlert("Verification Failed", msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Rejection (REJECTED)
  const handleReject = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!residentId) return;

    const trimmedReason = rejectionReason.trim();
    if (!trimmedReason) {
      setValidationError("Please enter or select a rejection reason for the resident.");
      return;
    }

    if (trimmedReason.length < 5) {
      setValidationError("Rejection reason must be at least 5 characters long.");
      return;
    }

    setValidationError(null);
    setIsSubmitting(true);

    try {
      await dispatch(
        verifyResidentIdProofThunk({
          userId: residentId,
          payload: {
            status: "REJECTED",
            rejectionReason: trimmedReason,
          },
        }),
      ).unwrap();

      showToastSuccess(`ID proof for ${fullName} was marked as REJECTED.`);
      if (onSuccess) onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to reject resident ID proof");
      setValidationError(msg);
      showErrorAlert("Rejection Failed", msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Verify Resident ID Proof"
      subtitle={`${fullName} • ${formatPhoneDisplay(resident.mobile) || "No phone"}`}
      icon={ShieldCheck}
      maxWidth="max-w-4xl"
      preventClose={isSubmitting}
    >
      <div className="p-4 sm:p-6 space-y-5">
        {/* Validation / API Error Banner */}
        {validationError && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle size={15} className="shrink-0" />
            <span>{validationError}</span>
          </div>
        )}

        {/* 1. Resident & Document Metadata Card */}
        <div className="p-4 rounded-2xl bg-[#F5F1E8]/70 border border-[#D9DED7] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white border border-[#D9DED7] flex items-center justify-center text-[#28513D] shadow-2xs shrink-0">
                <User size={18} />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">{fullName}</h3>
                <p className="text-xs text-slate-500 flex items-center gap-2">
                  <span>{formatPhoneDisplay(resident.mobile)}</span>
                  {resident.currentAllocation?.bed ? (
                    <>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#28513D]">
                        <BedDouble size={12} />
                        {resident.currentAllocation.room?.roomNumber
                          ? `Room ${resident.currentAllocation.room.roomNumber} - `
                          : ""}
                        Bed {resident.currentAllocation.bed.bedNumber}
                      </span>
                    </>
                  ) : (
                    <>
                      <span>•</span>
                      <span className="text-amber-700 font-medium">Unallocated Bed</span>
                    </>
                  )}
                </p>
              </div>
            </div>

            {/* Current ID Proof Status Badge */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 font-medium">Status:</span>
              <IdProofStatusBadge
                status={idProof?.status || "NOT_UPLOADED"}
                rejectionReason={idProof?.rejectionReason}
              />
            </div>
          </div>

          {/* Detailed Document Properties */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-[#D9DED7]/70 text-[11px]">
            <div>
              <span className="text-slate-400 block text-[10px]">Document Type</span>
              <span className="font-bold text-slate-800">
                {idProof?.documentType ? idProof.documentType.replace(/_/g, " ") : "Not Specified"}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Document Number</span>
              <span className="font-mono font-semibold text-slate-700">
                {idProof?.documentNumber || "—"}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Uploaded At</span>
              <span className="font-medium text-slate-700">
                {idProof?.uploadedAt ? new Date(idProof.uploadedAt).toLocaleDateString() : "—"}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">Last Verified</span>
              <span className="font-medium text-slate-700">
                {idProof?.verifiedAt ? new Date(idProof.verifiedAt).toLocaleDateString() : "—"}
              </span>
            </div>
          </div>

          {/* Rejection Notice Banner if previously rejected */}
          {idProof?.status === "REJECTED" && idProof.rejectionReason && (
            <div className="p-3 rounded-xl bg-rose-50/80 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
              <XCircle size={15} className="text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-[11px] uppercase tracking-wider text-rose-900">
                  Current Rejection Reason
                </p>
                <p className="mt-0.5 text-rose-700">{idProof.rejectionReason}</p>
              </div>
            </div>
          )}
        </div>

        {/* 2. Document Preview Canvas / Viewer */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Document Preview
              </span>
              {hasBackImage && (
                <div className="inline-flex rounded-lg border border-[#D9DED7] bg-white p-0.5 shadow-2xs">
                  <button
                    type="button"
                    onClick={() => setActiveSide("FRONT")}
                    className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition cursor-pointer ${
                      activeSide === "FRONT"
                        ? "bg-[#28513D] text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Front Side
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSide("BACK")}
                    className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition cursor-pointer ${
                      activeSide === "BACK"
                        ? "bg-[#28513D] text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Back Side
                  </button>
                </div>
              )}
            </div>

            {/* Viewer Controls */}
            {hasDocument && !isPdf && (
              <div className="flex items-center gap-1.5 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={handleZoomOut}
                  disabled={zoomLevel <= 0.75}
                  className="p-1.5 rounded-lg border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-slate-700 disabled:opacity-40 transition cursor-pointer shadow-2xs"
                  title="Zoom Out"
                >
                  <ZoomOut size={14} />
                </button>
                <span className="text-[11px] font-mono font-semibold px-1.5 text-slate-500">
                  {Math.round(zoomLevel * 100)}%
                </span>
                <button
                  type="button"
                  onClick={handleZoomIn}
                  disabled={zoomLevel >= 2.5}
                  className="p-1.5 rounded-lg border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-slate-700 disabled:opacity-40 transition cursor-pointer shadow-2xs"
                  title="Zoom In"
                >
                  <ZoomIn size={14} />
                </button>
                <button
                  type="button"
                  onClick={handleRotate}
                  className="p-1.5 rounded-lg border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-slate-700 transition cursor-pointer shadow-2xs"
                  title="Rotate 90 degrees"
                >
                  <RotateCw size={14} />
                </button>
                {currentImageUrl && (
                  <a
                    href={currentImageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 rounded-lg border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-[#28513D] font-bold transition cursor-pointer shadow-2xs flex items-center gap-1 text-[11px] ml-1"
                    title="Open full resolution image in new tab"
                  >
                    <ExternalLink size={14} />
                    <span className="hidden sm:inline">Open Original</span>
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Viewport Frame */}
          <div className="relative w-full h-[340px] sm:h-[400px] rounded-2xl bg-slate-100 border border-[#D9DED7] overflow-hidden flex items-center justify-center p-2 shadow-inner">
            {!hasDocument ? (
              <div className="text-center p-6 space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-slate-200 text-slate-400 flex items-center justify-center mx-auto">
                  <FileText size={24} />
                </div>
                <h4 className="text-sm font-bold text-slate-700">No Document Uploaded Yet</h4>
                <p className="text-xs text-slate-500 max-w-sm">
                  The resident has not uploaded their ID proof document yet. Once uploaded, the preview will appear here for verification.
                </p>
              </div>
            ) : isPdf ? (
              <div className="text-center p-6 space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto shadow-2xs">
                  <FileText size={28} />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-800">PDF Document Attached</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Click the button below to inspect the resident&apos;s uploaded PDF document in a new tab.
                  </p>
                </div>
                <a
                  href={currentImageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold transition cursor-pointer shadow-md shadow-[#28513D]/20"
                >
                  <ExternalLink size={14} />
                  <span>Open PDF in New Tab</span>
                </a>
              </div>
            ) : (
              <div className="w-full h-full overflow-auto flex items-center justify-center">
                <img
                  src={currentImageUrl}
                  alt={`${fullName} ID proof ${activeSide}`}
                  style={{
                    transform: `scale(${zoomLevel}) rotate(${rotation}deg)`,
                    transition: "transform 0.2s ease",
                  }}
                  className="max-h-full max-w-full object-contain rounded-lg shadow-md cursor-grab active:cursor-grabbing"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src =
                      "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='200' viewBox='0 0 300 200'><rect width='300' height='200' fill='%23f1f5f9'/><text x='50%' y='50%' text-anchor='middle' fill='%2394a3b8' font-size='14'>Failed to load document preview</text></svg>";
                  }}
                />
              </div>
            )}
          </div>
        </div>

        {/* 3. Rejection Drawer / Form (shown when isRejectMode === true) */}
        {isRejectMode && (
          <form
            onSubmit={handleReject}
            className="p-4 sm:p-5 rounded-2xl bg-rose-50/60 border border-rose-200 space-y-3 animate-in fade-in slide-in-from-top-2 duration-200"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-900 font-bold text-xs uppercase tracking-wider">
                <AlertCircle size={15} className="text-rose-600" />
                <span>Specify Rejection Reason (Required)</span>
              </div>
              <button
                type="button"
                onClick={() => setIsRejectMode(false)}
                className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 transition cursor-pointer"
              >
                Cancel
              </button>
            </div>

            {/* Quick preset pills */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Quick Selection Presets:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_REJECTION_REASONS.map((reason, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setRejectionReason(reason);
                      setValidationError(null);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border text-left transition cursor-pointer ${
                      rejectionReason === reason
                        ? "bg-rose-600 text-white border-rose-600 shadow-xs"
                        : "bg-white text-slate-700 border-rose-200 hover:bg-rose-100/50"
                    }`}
                  >
                    {reason}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom reason textarea */}
            <div className="space-y-1">
              <label htmlFor="rejection-reason" className="text-[11px] font-semibold text-slate-700 block">
                Rejection Note / Explanation:
              </label>
              <textarea
                id="rejection-reason"
                rows={3}
                value={rejectionReason}
                onChange={(e) => {
                  setRejectionReason(e.target.value);
                  setValidationError(null);
                }}
                placeholder="Explain clearly why this ID proof document is unclear, invalid, or requires re-upload..."
                className="w-full p-2.5 rounded-xl border border-rose-300 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                disabled={isSubmitting}
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setIsRejectMode(false)}
                disabled={isSubmitting}
                className="h-9 px-3.5 rounded-xl border border-[#D9DED7] bg-white text-slate-700 text-xs font-semibold hover:bg-[#F5F1E8] transition cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !rejectionReason.trim()}
                className={`h-9 px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition shadow-sm cursor-pointer ${
                  !isSubmitting && rejectionReason.trim()
                    ? "bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/20"
                    : "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
                }`}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>Rejecting...</span>
                  </>
                ) : (
                  <>
                    <XCircle size={14} />
                    <span>Confirm Document Rejection</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* 4. Modal Action Footer */}
        {!isRejectMode && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-[#D9DED7]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="w-full sm:w-auto h-10 px-4 rounded-xl border border-[#D9DED7] bg-white text-slate-700 text-xs font-semibold hover:bg-[#F5F1E8] transition cursor-pointer"
            >
              Close
            </button>

            <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
              {/* Reject Action Trigger */}
              <button
                type="button"
                onClick={() => setIsRejectMode(true)}
                disabled={isSubmitting || !hasDocument}
                className="w-full sm:w-auto h-10 px-4 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs"
                title={!hasDocument ? "No document to reject" : "Reject document with reason"}
              >
                <XCircle size={15} className="text-rose-600" />
                <span>Reject Document</span>
              </button>

              {/* Verify & Approve Action */}
              <button
                type="button"
                onClick={handleVerify}
                disabled={isSubmitting || !hasDocument || idProof?.status === "VERIFIED"}
                className={`w-full sm:w-auto h-10 px-5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition shadow-md shadow-[#28513D]/20 cursor-pointer ${
                  !isSubmitting && hasDocument && idProof?.status !== "VERIFIED"
                    ? "bg-[#28513D] hover:bg-[#19382A] text-white"
                    : "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
                }`}
                title={
                  idProof?.status === "VERIFIED"
                    ? "Document is already verified"
                    : !hasDocument
                      ? "Resident has not uploaded a document yet"
                      : "Mark document as officially verified"
                }
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Verifying...</span>
                  </>
                ) : idProof?.status === "VERIFIED" ? (
                  <>
                    <CheckCircle2 size={15} />
                    <span>Already Verified</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck size={15} />
                    <span>Verify & Approve Document</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
