import React, { useState, useEffect } from "react";
import {
  ShieldCheck,
  XCircle,
  FileText,
  ExternalLink,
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
      subtitle={`${fullName}${formatPhoneDisplay(resident.mobile) ? ` • ${formatPhoneDisplay(resident.mobile)}` : ""}${
        resident.currentAllocation?.bed
          ? ` • ${resident.currentAllocation.room?.roomNumber ? `Rm ${resident.currentAllocation.room.roomNumber}, ` : ""}Bed ${resident.currentAllocation.bed.bedNumber}`
          : ""
      }`}
      icon={ShieldCheck}
      maxWidth="max-w-5xl"
      maxHeight="calc(100vh - 28px)"
      preventClose={isSubmitting}
      headerExtra={
        <IdProofStatusBadge
          status={idProof?.status || "NOT_UPLOADED"}
          rejectionReason={idProof?.rejectionReason}
        />
      }
      footer={
        isRejectMode ? undefined : (
          <div className="w-full flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-9 px-4 rounded-xl border border-[#D9DED7] bg-white text-slate-700 text-xs font-semibold hover:bg-[#FAF8F4] transition cursor-pointer disabled:opacity-50"
            >
              Close
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsRejectMode(true)}
                disabled={isSubmitting || !hasDocument}
                className="h-9 px-4 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-rose-700 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                title={!hasDocument ? "No document to reject" : "Reject document with reason"}
              >
                <XCircle size={14} className="text-rose-600" />
                <span>Reject</span>
              </button>

              <button
                type="button"
                onClick={handleVerify}
                disabled={isSubmitting || !hasDocument || idProof?.status === "VERIFIED"}
                className={`h-9 px-5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                  !isSubmitting && hasDocument && idProof?.status !== "VERIFIED"
                    ? "bg-[#28513D] hover:bg-[#19382A] text-white shadow-xs"
                    : "bg-slate-200 text-slate-400 cursor-not-allowed"
                }`}
                title={
                  idProof?.status === "VERIFIED"
                    ? "Document is already verified"
                    : !hasDocument
                      ? "Resident has not uploaded a document yet"
                      : "Mark document as verified"
                }
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Verifying...</span>
                  </>
                ) : idProof?.status === "VERIFIED" ? (
                  <>
                    <CheckCircle2 size={14} />
                    <span>Verified</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck size={14} />
                    <span>Verify &amp; Approve</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )
      }
      contentClassName="flex flex-col"
    >
      <div className="flex flex-col flex-1 min-h-0">
        {/* Compact Metadata & Controls Bar */}
        <div className="px-5 py-2.5 bg-[#FAF8F4] border-b border-[#EAE5D9] flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[11px] shrink-0">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-600">
            <span>
              Type:{" "}
              <b className="text-[#17251D]">
                {idProof?.documentType ? idProof.documentType.replace(/_/g, " ") : "Not specified"}
              </b>
            </span>
            {idProof?.documentNumber && (
              <span>
                No:{" "}
                <b className="font-mono text-[#17251D]">{idProof.documentNumber}</b>
              </span>
            )}
            {idProof?.uploadedAt && (
              <span>
                Uploaded:{" "}
                <b className="text-[#17251D]">
                  {new Date(idProof.uploadedAt).toLocaleDateString("en-IN")}
                </b>
              </span>
            )}
            {idProof?.verifiedAt && (
              <span>
                Verified:{" "}
                <b className="text-[#28513D]">
                  {new Date(idProof.verifiedAt).toLocaleDateString("en-IN")}
                </b>
              </span>
            )}
          </div>

          {/* Right Controls: Front/Back + Zoom/Rotate/Open */}
          <div className="flex items-center gap-2 ml-auto">
            {hasBackImage && (
              <div className="inline-flex rounded-lg border border-[#D9DED7] bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setActiveSide("FRONT")}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition cursor-pointer ${
                    activeSide === "FRONT"
                      ? "bg-[#28513D] text-white"
                      : "text-slate-600 hover:text-[#17251D]"
                  }`}
                >
                  Front
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSide("BACK")}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition cursor-pointer ${
                    activeSide === "BACK"
                      ? "bg-[#28513D] text-white"
                      : "text-slate-600 hover:text-[#17251D]"
                  }`}
                >
                  Back
                </button>
              </div>
            )}

            {hasDocument && !isPdf && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleZoomOut}
                  disabled={zoomLevel <= 0.75}
                  className="h-7 w-7 rounded-lg border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-slate-700 disabled:opacity-40 inline-flex items-center justify-center transition cursor-pointer"
                  title="Zoom Out"
                >
                  <ZoomOut size={13} />
                </button>
                <span className="text-[11px] font-mono font-semibold text-slate-600 w-10 text-center tabular-nums">
                  {Math.round(zoomLevel * 100)}%
                </span>
                <button
                  type="button"
                  onClick={handleZoomIn}
                  disabled={zoomLevel >= 2.5}
                  className="h-7 w-7 rounded-lg border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-slate-700 disabled:opacity-40 inline-flex items-center justify-center transition cursor-pointer"
                  title="Zoom In"
                >
                  <ZoomIn size={13} />
                </button>
                <button
                  type="button"
                  onClick={handleRotate}
                  className="h-7 w-7 rounded-lg border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-slate-700 inline-flex items-center justify-center transition cursor-pointer"
                  title="Rotate 90°"
                >
                  <RotateCw size={13} />
                </button>
                {currentImageUrl && (
                  <a
                    href={currentImageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-7 px-2.5 rounded-lg border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-[#28513D] font-semibold inline-flex items-center gap-1 transition cursor-pointer ml-1"
                    title="Open original file in new tab"
                  >
                    <ExternalLink size={12} />
                    <span className="hidden sm:inline">Original</span>
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Validation / API Error Banner */}
        {validationError && (
          <div className="mx-5 mt-3 px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2 shrink-0">
            <AlertCircle size={14} className="shrink-0" />
            <span>{validationError}</span>
          </div>
        )}

        {/* Current Rejection Notice (compact single bar) */}
        {idProof?.status === "REJECTED" && idProof.rejectionReason && !isRejectMode && (
          <div className="mx-5 mt-3 px-3.5 py-2 rounded-xl bg-rose-50/80 border border-rose-200 text-rose-800 text-[11px] flex items-center gap-2 shrink-0">
            <XCircle size={14} className="text-rose-600 shrink-0" />
            <span className="truncate">
              <b className="font-semibold">Rejected reason:</b> {idProof.rejectionReason}
            </span>
          </div>
        )}

        {/* Full-Size Document Stage */}
        <div
          className={`flex-1 min-h-0 p-4 flex items-center justify-center bg-[#EEF0EE] overflow-auto ${
            isRejectMode ? "min-h-[260px]" : "h-[66vh] min-h-[380px]"
          }`}
        >
          {!hasDocument ? (
            <div className="text-center p-8 space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-white border border-[#D9DED7] text-slate-400 flex items-center justify-center mx-auto">
                <FileText size={24} />
              </div>
              <h4 className="text-sm font-bold text-[#17251D]">No Document Uploaded</h4>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                Once the resident uploads their ID proof, it will appear here in full size.
              </p>
            </div>
          ) : isPdf ? (
            <div className="text-center p-8 space-y-3 bg-white rounded-2xl border border-[#D9DED7] max-w-sm">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
                <FileText size={24} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-[#17251D]">PDF Document Attached</h4>
                <p className="text-xs text-slate-500 mt-1">
                  Open this PDF in a new tab to inspect it in full resolution.
                </p>
              </div>
              <a
                href={currentImageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 h-9 px-4 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold transition cursor-pointer"
              >
                <ExternalLink size={14} />
                <span>Open PDF in New Tab</span>
              </a>
            </div>
          ) : (
            <div className="w-full h-full flex items-center justify-center overflow-auto">
              <img
                src={currentImageUrl}
                alt={`${fullName} ID proof ${activeSide}`}
                style={{
                  transform: `scale(${zoomLevel}) rotate(${rotation}deg)`,
                  transformOrigin: "center center",
                  transition: "transform 0.2s ease",
                }}
                className="max-h-full max-w-full w-auto h-auto object-contain rounded-xl bg-white shadow-md border border-slate-200/80"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='400' height='260' viewBox='0 0 400 260'><rect width='400' height='260' fill='%23f1f5f9'/><text x='50%' y='50%' text-anchor='middle' fill='%2394a3b8' font-size='14'>Failed to load document preview</text></svg>";
                }}
              />
            </div>
          )}
        </div>

        {/* Inline Reject Drawer (compact, keeps document visible above) */}
        {isRejectMode && (
          <form
            onSubmit={handleReject}
            className="px-5 py-3.5 bg-rose-50/70 border-t border-rose-200 space-y-2.5 shrink-0 animate-in fade-in duration-150"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-rose-900 uppercase tracking-wider flex items-center gap-1.5">
                <AlertCircle size={13} className="text-rose-600" />
                <span>Rejection Reason</span>
              </span>
              <button
                type="button"
                onClick={() => setIsRejectMode(false)}
                className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {PRESET_REJECTION_REASONS.map((reason, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setRejectionReason(reason);
                    setValidationError(null);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition cursor-pointer ${
                    rejectionReason === reason
                      ? "bg-rose-600 text-white border-rose-600"
                      : "bg-white text-slate-700 border-rose-200 hover:bg-rose-100/60"
                  }`}
                >
                  {reason}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2">
              <textarea
                id="rejection-reason"
                rows={2}
                value={rejectionReason}
                onChange={(e) => {
                  setRejectionReason(e.target.value);
                  setValidationError(null);
                }}
                placeholder="Write a clear reason for the resident to re-upload..."
                className="flex-1 p-2.5 rounded-xl border border-rose-300 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                disabled={isSubmitting}
              />
              <div className="flex items-center gap-2 shrink-0 justify-end">
                <button
                  type="button"
                  onClick={() => setIsRejectMode(false)}
                  disabled={isSubmitting}
                  className="h-9 px-3.5 rounded-xl border border-[#D9DED7] bg-white text-slate-700 text-xs font-semibold hover:bg-[#FAF8F4] cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !rejectionReason.trim()}
                  className={`h-9 px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                    !isSubmitting && rejectionReason.trim()
                      ? "bg-rose-600 hover:bg-rose-700 text-white"
                      : "bg-slate-200 text-slate-400 cursor-not-allowed"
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
                      <span>Confirm Reject</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
};
