import React, { useState } from "react";
import {
  AlertTriangle,
  BedDouble,
  Building2,
  Calendar,
  CheckCircle2,
  Loader2,
  Mail,
  Phone,
  ShieldCheck,
  User,
  UserX,
} from "lucide-react";
import { Modal } from "../../../../components/common/Modal";
import {
  DeletionRoleBadge,
  DeletionScopeBadge,
  DeletionStatusBadge,
} from "./DeletionStatusBadge";
import {
  useGetAccountDeletionRequestByIdQuery,
  useUpdateAccountDeletionStatusMutation,
} from "../../../../Redux/services/residozApi";
import {
  showConfirmDialog,
  showToastError,
  showToastSuccess,
} from "../../../../lib/sweetalert";
import { extractApiErrorMessage } from "../../../../utils/apiErrorHandler";
import { formatPhoneDisplay } from "../../../../utils/phoneUtils";
import type {
  AccountDeletionRequest,
  AccountDeletionStatus,
  PopulatedDeletionTenant,
  PopulatedDeletionUser,
} from "../../../../types/accountDeletion.types";

interface DeletionRequestDetailModalProps {
  requestId: string | null;
  initialRequest?: AccountDeletionRequest | null;
  isOpen: boolean;
  onClose: () => void;
}

const STATUS_OPTIONS: Array<{
  value: AccountDeletionStatus;
  label: string;
  hint: string;
}> = [
  { value: "PENDING", label: "Pending", hint: "Awaiting initial review" },
  { value: "VERIFIED", label: "Verified", hint: "Ownership confirmed, ready to process" },
  { value: "COMPLETED", label: "Completed", hint: "Request fulfilled & closed" },
  { value: "REJECTED", label: "Rejected", hint: "Declined (note reason below)" },
];

const formatDateTime = (value?: string | null): string => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getUserDisplayName = (user?: PopulatedDeletionUser | string | null): string => {
  if (!user) return "—";
  if (typeof user === "string") return user;
  const profileName = `${user.profile?.firstName || ""} ${user.profile?.lastName || ""}`.trim();
  const rootName = `${user.firstName || ""} ${user.lastName || ""}`.trim();
  return user.fullName || profileName || rootName || user.mobile || user._id;
};

const getTenantObject = (
  tenant?: PopulatedDeletionTenant | string | null,
): PopulatedDeletionTenant | null => {
  if (!tenant || typeof tenant === "string") return null;
  return tenant;
};

const getUserObject = (
  user?: PopulatedDeletionUser | string | null,
): PopulatedDeletionUser | null => {
  if (!user || typeof user === "string") return null;
  return user;
};

export const DeletionRequestDetailModal: React.FC<
  DeletionRequestDetailModalProps
> = ({ requestId, initialRequest, isOpen, onClose }) => {
  const {
    data: detailResponse,
    isLoading: isFetchingDetail,
    isError: isDetailError,
    refetch,
  } = useGetAccountDeletionRequestByIdQuery(requestId || "", {
    skip: !isOpen || !requestId,
  });

  const [updateStatus, { isLoading: isUpdating }] =
    useUpdateAccountDeletionStatusMutation();

  const request = detailResponse?.data ?? initialRequest ?? null;

  const [draftStatus, setDraftStatus] =
    useState<AccountDeletionStatus | null>(null);
  const [draftNotes, setDraftNotes] = useState<string | null>(null);

  if (!isOpen || !requestId) return null;

  const selectedStatus: AccountDeletionStatus =
    draftStatus ?? request?.status ?? "PENDING";
  const adminNotes: string = draftNotes ?? request?.adminNotes ?? "";

  const setSelectedStatus = (next: AccountDeletionStatus) => {
    setDraftStatus(next);
  };
  const setAdminNotes = (next: string) => {
    setDraftNotes(next);
  };

  const handleClose = () => {
    setDraftStatus(null);
    setDraftNotes(null);
    onClose();
  };

  const matchedUser = getUserObject(request?.matchedUserId);
  const matchedTenant = getTenantObject(request?.matchedTenantId);
  const processedByObj = getUserObject(request?.processedBy);

  const isStatusDirty = Boolean(
    request &&
      (selectedStatus !== request.status ||
        adminNotes.trim() !== (request.adminNotes || "").trim()),
  );

  const handleSaveStatus = async () => {
    if (!request) return;

    const cleanNotes = adminNotes.trim();
    if (selectedStatus === "REJECTED" && !cleanNotes) {
      showToastError(
        "Admin notes required",
        "Please explain the reason for rejecting this deletion request.",
      );
      return;
    }

    if (selectedStatus === "COMPLETED" || selectedStatus === "REJECTED") {
      const warningExtra =
        selectedStatus === "COMPLETED" && request.hasActiveBed
          ? " Note: This resident still has an active bed flag! Ensure bed checkout and deposit settlement are resolved first."
          : selectedStatus === "COMPLETED" &&
              request.deletionScope === "ENTIRE_ORGANIZATION"
            ? " Note: This request is scoped to ENTIRE_ORGANIZATION."
            : "";

      const confirmed = await showConfirmDialog({
        title:
          selectedStatus === "COMPLETED"
            ? "Mark deletion request as Completed?"
            : "Reject this deletion request?",
        text:
          selectedStatus === "COMPLETED"
            ? `This will record your admin account and timestamp as the processor for ${request.fullName}'s request.${warningExtra}`
            : `This will close ${request.fullName}'s request as Rejected and record your review notes.`,
        confirmButtonText:
          selectedStatus === "COMPLETED" ? "Mark Completed" : "Reject Request",
        isDestructive: true,
      });

      if (!confirmed) return;
    }

    try {
      await updateStatus({
        id: request._id,
        payload: {
          status: selectedStatus,
          adminNotes: cleanNotes || undefined,
        },
      }).unwrap();

      showToastSuccess(
        "Status updated",
        `Request marked as ${selectedStatus}.`,
      );
      handleClose();
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(
        err,
        "Failed to update deletion request status.",
      );
      showToastError("Update failed", msg);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      preventClose={isUpdating}
      maxWidth="max-w-3xl"
      icon={UserX}
      title={request ? `Deletion Request — ${request.fullName}` : "Deletion Request Details"}
      subtitle={
        request
          ? `Ref: ${request._id} • Submitted ${formatDateTime(request.createdAt)}`
          : "Loading request record..."
      }
      headerExtra={request ? <DeletionStatusBadge status={request.status} size="sm" /> : null}
      contentClassName="p-5 sm:p-6 space-y-5 bg-[#FDFCF8]"
      footer={
        <div className="flex items-center justify-between w-full gap-3 flex-wrap">
          <button
            type="button"
            onClick={handleClose}
            disabled={isUpdating}
            className="px-4 py-2 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-xs font-semibold text-[#17251D] transition cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleSaveStatus}
            disabled={isUpdating || !request || !isStatusDirty}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] disabled:opacity-50 text-white text-xs font-semibold shadow-sm transition cursor-pointer"
          >
            {isUpdating ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <CheckCircle2 size={14} />
                <span>Save Review Decision</span>
              </>
            )}
          </button>
        </div>
      }
    >
      {isFetchingDetail && !request ? (
        <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin text-[#28513D]" />
          <p className="text-xs font-medium">Loading deletion request details...</p>
        </div>
      ) : isDetailError && !request ? (
        <div className="py-10 text-center space-y-3">
          <AlertTriangle className="w-8 h-8 text-[#A64A42] mx-auto" />
          <p className="text-sm font-semibold text-[#17251D]">
            Could not load this request.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-4 py-2 rounded-xl bg-[#28513D] text-white text-xs font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : request ? (
        <>
          {/* Critical Warnings */}
          {(request.hasActiveBed || request.deletionScope === "ENTIRE_ORGANIZATION") && (
            <div className="space-y-2.5">
              {request.hasActiveBed && (
                <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3">
                  <BedDouble className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-900 leading-relaxed">
                    <p className="font-bold">Active Bed Allocation Detected</p>
                    <p className="mt-0.5">
                      This matched resident currently has an active bed allocation.
                      Coordinate bed release, rent reconciliation, and security
                      deposit settlement with the PG Admin before completing erasure.
                    </p>
                  </div>
                </div>
              )}

              {request.deletionScope === "ENTIRE_ORGANIZATION" && (
                <div className="rounded-2xl border border-rose-300 bg-rose-50 p-4 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
                  <div className="text-xs text-rose-900 leading-relaxed">
                    <p className="font-bold">Entire Organization Deletion Requested</p>
                    <p className="mt-0.5">
                      This PG Admin requested closure of the full tenant workspace
                      (properties, rooms, beds, and linked accounts). Confirm all
                      active residents and statutory financial records are handled
                      before completion.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Requester Details Card */}
          <div className="rounded-2xl border border-[#D9DED7] bg-white p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap border-b border-[#F0F2EE] pb-3">
              <div className="flex items-center gap-2 flex-wrap">
                <DeletionRoleBadge role={request.role} />
                <DeletionScopeBadge scope={request.deletionScope} />
              </div>
              <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-[#F5F1E8] border border-[#D9DED7] text-[#17251D]">
                Code: {request.propertyOrTenantCode}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="flex items-start gap-2.5">
                <User size={15} className="text-[#28513D] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[#5C6960] font-medium">Requester Name</p>
                  <p className="text-sm font-bold text-[#17251D] mt-0.5">
                    {request.fullName}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Phone size={15} className="text-[#28513D] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[#5C6960] font-medium">Submitted Mobile</p>
                  <a
                    href={`tel:${request.mobile}`}
                    className="text-sm font-mono font-bold text-[#17251D] hover:text-[#28513D] mt-0.5 block"
                  >
                    {formatPhoneDisplay(request.mobile)}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Mail size={15} className="text-[#28513D] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-[#5C6960] font-medium">Contact Email</p>
                  {request.contactEmail ? (
                    <a
                      href={`mailto:${request.contactEmail}`}
                      className="text-sm font-semibold text-[#28513D] hover:underline break-all mt-0.5 block"
                    >
                      {request.contactEmail}
                    </a>
                  ) : (
                    <p className="text-xs text-slate-400 mt-0.5">Not provided</p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <ShieldCheck size={15} className="text-[#28513D] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[#5C6960] font-medium">User Confirmation</p>
                  <p className="text-xs font-semibold text-[#17251D] mt-0.5">
                    {request.confirmed ? "Confirmed by requester" : "Not confirmed"}
                  </p>
                </div>
              </div>
            </div>

            {request.reason && (
              <div className="pt-3 border-t border-[#F0F2EE]">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C6960]">
                  Submitted Reason
                </p>
                <p className="mt-1 text-xs sm:text-[13px] text-[#2F3D34] leading-relaxed bg-[#FBF9F3] rounded-xl p-3 border border-[#E5EBE7]">
                  {request.reason}
                </p>
              </div>
            )}
          </div>

          {/* Matched Records Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Matched User */}
            <div className="rounded-2xl border border-[#D9DED7] bg-white p-4 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#253449]">
                  Matched User Record
                </p>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    request.matchedUserId
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-slate-100 text-slate-600 border border-slate-200"
                  }`}
                >
                  {request.matchedUserId ? "Matched" : "No Match"}
                </span>
              </div>

              {request.matchedUserId ? (
                <div className="text-xs space-y-1 text-[#2F3D34]">
                  <p className="font-bold text-sm text-[#17251D]">
                    {getUserDisplayName(request.matchedUserId)}
                  </p>
                  {matchedUser?.mobile && (
                    <p className="font-mono">{formatPhoneDisplay(matchedUser.mobile)}</p>
                  )}
                  <div className="flex items-center gap-2 flex-wrap pt-1">
                    {matchedUser?.role && (
                      <span className="px-2 py-0.5 rounded bg-[#F0F2EE] text-[#253449] font-mono text-[10px]">
                        {matchedUser.role}
                      </span>
                    )}
                    {matchedUser?.status && (
                      <span className="px-2 py-0.5 rounded bg-[#F5F1E8] text-[#17251D] font-mono text-[10px]">
                        {matchedUser.status}
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500 leading-relaxed">
                  No user account automatically matched this mobile number and role.
                </p>
              )}
            </div>

            {/* Matched Tenant */}
            <div className="rounded-2xl border border-[#D9DED7] bg-white p-4 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#253449]">
                  Matched Tenant Org
                </p>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    request.matchedTenantId
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-slate-100 text-slate-600 border border-slate-200"
                  }`}
                >
                  {request.matchedTenantId ? "Matched" : "No Match"}
                </span>
              </div>

              {request.matchedTenantId ? (
                <div className="text-xs space-y-1 text-[#2F3D34]">
                  <p className="font-bold text-sm text-[#17251D] flex items-center gap-1.5">
                    <Building2 size={14} className="text-[#28513D]" />
                    <span>{matchedTenant?.name || String(request.matchedTenantId)}</span>
                  </p>
                  {matchedTenant?.code && (
                    <p className="font-mono text-[#5C6960]">Code: {matchedTenant.code}</p>
                  )}
                  {matchedTenant?.contactMobile && (
                    <p className="font-mono">{formatPhoneDisplay(matchedTenant.contactMobile)}</p>
                  )}
                  {matchedTenant?.status && (
                    <span className="inline-block mt-1 px-2 py-0.5 rounded bg-[#F5F1E8] text-[#17251D] font-mono text-[10px]">
                      {matchedTenant.status}
                    </span>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-500 leading-relaxed">
                  No tenant organization automatically matched this code.
                </p>
              )}
            </div>
          </div>

          {/* Processing Audit Info */}
          {(request.processedBy || request.processedAt) && (
            <div className="rounded-xl border border-[#D9DED7] bg-[#F5F1E8]/60 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#4F5D54]">
              <span className="flex items-center gap-1.5">
                <Calendar size={13} className="text-[#28513D]" />
                <span>
                  Processed by{" "}
                  <strong className="text-[#17251D]">
                    {processedByObj
                      ? getUserDisplayName(processedByObj)
                      : String(request.processedBy || "Admin")}
                  </strong>
                </span>
              </span>
              <span className="font-mono">{formatDateTime(request.processedAt)}</span>
            </div>
          )}

          {/* Review Decision Controls */}
          <div className="rounded-2xl border border-[#28513D]/25 bg-white p-4 sm:p-5 space-y-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#28513D]">
              Update Review Status
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {STATUS_OPTIONS.map((opt) => {
                const active = selectedStatus === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSelectedStatus(opt.value)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? opt.value === "REJECTED"
                          ? "border-rose-400 bg-rose-50"
                          : opt.value === "COMPLETED"
                            ? "border-[#28513D] bg-emerald-50"
                            : "border-[#28513D] bg-[#E8EEE7]/60"
                        : "border-[#D9DED7] bg-white hover:bg-[#F5F1E8]/60"
                    }`}
                  >
                    <p className="text-xs font-bold text-[#17251D]">{opt.label}</p>
                    <p className="text-[10.5px] text-[#5C6960] mt-0.5 leading-snug">
                      {opt.hint}
                    </p>
                  </button>
                );
              })}
            </div>

            <div>
              <label
                htmlFor="admin-deletion-notes"
                className="block text-xs font-semibold text-[#253449] mb-1.5"
              >
                Admin Review Notes{" "}
                {selectedStatus === "REJECTED" ? (
                  <span className="text-[#A64A42]">* (Required for rejection)</span>
                ) : (
                  <span className="text-[#5C6960] font-normal">(Optional)</span>
                )}
              </label>
              <textarea
                id="admin-deletion-notes"
                rows={3}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Document verification checks, bed release confirmation, statutory records retained, or rejection reason..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] text-xs sm:text-sm text-[#17251D] placeholder:text-slate-400 focus:outline-none focus:border-[#28513D] focus:ring-2 focus:ring-[#28513D]/15 resize-none"
              />
            </div>
          </div>
        </>
      ) : null}
    </Modal>
  );
};

export default DeletionRequestDetailModal;
