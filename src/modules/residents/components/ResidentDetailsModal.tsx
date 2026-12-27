import React from "react";
import { ArrowUpRight, BedDouble, ShieldCheck, User } from "lucide-react";
import { Modal } from "../../../components/common/Modal";
import { IdProofStatusBadge } from "./IdProofStatusBadge";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";
import {
  formatDate,
  formatRoomType,
  getOrdinalSuffix,
  getResidentAllocation,
  getResidentDisplayName,
  getResidentId,
  getResidentIdProofRejectionReason,
  getResidentIdProofStatus,
  type ResidentBedMapEntry,
} from "../utils/residentHelpers";
import type { PgResidentUser } from "../../../types/management.types";

interface ResidentDetailsModalProps {
  resident: PgResidentUser;
  residentBedMap: Map<string, ResidentBedMapEntry>;
  onClose: () => void;
  onAssignBed: (residentId: string) => void;
  onViewBed: (searchName: string) => void;
  onVerifyIdProof: (resident: PgResidentUser) => void;
}

export const ResidentDetailsModal: React.FC<ResidentDetailsModalProps> = ({
  resident,
  residentBedMap,
  onClose,
  onAssignBed,
  onViewBed,
  onVerifyIdProof,
}) => {
  const residentId = getResidentId(resident);
  const alloc = getResidentAllocation(resident, residentBedMap);
  const displayName = getResidentDisplayName(resident);
  const docStatus = getResidentIdProofStatus(resident);
  const rejectionReason = getResidentIdProofRejectionReason(resident);
  const docType =
    resident.idProof?.documentType ||
    (resident.profile as any)?.idProof?.documentType;

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={displayName}
      subtitle={formatPhoneDisplay(resident.mobile)}
      icon={User}
      maxWidth="max-w-md"
    >
      <div className="p-5 space-y-3.5 text-xs">
        {/* Allocation Info */}
        <div className="p-4 rounded-2xl bg-[#F8FAF8] border border-[#DCE5DF] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase text-[#164E35] tracking-wider">
              Assigned Accommodation
            </span>
            {alloc.isAllocated ? (
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#EEF5F0] text-[#1E6042] border border-[#CBEAD6]">
                Allocated
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                Unallocated
              </span>
            )}
          </div>

          {alloc.isAllocated ? (
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-white border border-[#DCE5DF] text-[#164E35] flex items-center justify-center shrink-0">
                    <BedDouble size={18} />
                  </div>
                  <div>
                    <p className="font-bold text-[#17251D] text-sm">
                      {alloc.bedNumber} • {alloc.roomNumber}
                    </p>
                    {(alloc.roomType || alloc.propertyName) && (
                      <p className="text-[11px] text-[#5C6B62] capitalize">
                        {alloc.roomType ? formatRoomType(alloc.roomType) : ""}
                        {alloc.roomType && alloc.propertyName ? " • " : ""}
                        {alloc.propertyName || ""}
                        {alloc.pgName ? ` (${alloc.pgName})` : ""}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewBed(resident.profile?.firstName || "");
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#DCE5DF] text-[#164E35] text-[10.5px] font-bold inline-flex items-center gap-1 hover:bg-[#EEF5F0] transition cursor-pointer shrink-0"
                >
                  View Bed <ArrowUpRight size={11} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-white border border-[#E5ECE7] text-[11px]">
                <div>
                  <span className="text-[#6B7A71] block text-[10px]">
                    Monthly Rent
                  </span>
                  <span className="font-bold text-[#164E35] text-xs tabular-nums">
                    {alloc.rentAmount !== undefined && alloc.rentAmount !== null
                      ? `₹${Number(alloc.rentAmount).toLocaleString()} / mo`
                      : "—"}
                  </span>
                </div>
                <div>
                  <span className="text-[#6B7A71] block text-[10px]">
                    Security Deposit
                  </span>
                  <span className="font-bold text-[#17251D] text-xs tabular-nums">
                    {alloc.depositAmount !== undefined &&
                    alloc.depositAmount !== null
                      ? `₹${Number(alloc.depositAmount).toLocaleString()}`
                      : "—"}
                  </span>
                </div>
                <div>
                  <span className="text-[#6B7A71] block text-[10px]">
                    Rent Due Date
                  </span>
                  <span className="font-semibold text-amber-800">
                    {alloc.dueDayOfMonth
                      ? `${getOrdinalSuffix(alloc.dueDayOfMonth)} of month`
                      : "—"}
                  </span>
                </div>
                <div>
                  <span className="text-[#6B7A71] block text-[10px]">
                    Allocated Date
                  </span>
                  <span className="font-semibold text-[#17251D]">
                    {alloc.allocatedAt ? formatDate(alloc.allocatedAt) : "—"}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between pt-1">
              <span className="text-[#5C6B62] italic text-[11px]">
                No bed currently allocated
              </span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onAssignBed(residentId);
                }}
                className="px-3 py-1.5 rounded-lg bg-[#164E35] hover:bg-[#103A27] text-white text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
              >
                <BedDouble size={12} /> Assign Bed
              </button>
            </div>
          )}
        </div>

        {/* Personal Details */}
        <div className="p-3.5 rounded-2xl bg-white border border-[#E5ECE7] space-y-2">
          <span className="text-[10px] font-bold uppercase text-[#5C6B62] tracking-wider">
            Personal Details
          </span>
          <div className="grid grid-cols-1 min-[375px]:grid-cols-3 gap-2 text-[11px]">
            <div>
              <span className="text-[#6B7A71] block">Gender</span>
              <span className="font-semibold text-[#17251D]">
                {resident.profile?.gender || "—"}
              </span>
            </div>
            <div>
              <span className="text-[#6B7A71] block">Date of Birth</span>
              <span className="font-semibold text-[#17251D]">
                {resident.profile?.dateOfBirth
                  ? new Date(resident.profile.dateOfBirth).toLocaleDateString()
                  : "—"}
              </span>
            </div>
            <div>
              <span className="text-[#6B7A71] block">Joining Date</span>
              <span className="font-semibold text-[#164E35]">
                {resident.joiningDate || resident.profile?.joiningDate
                  ? new Date(
                      resident.joiningDate || resident.profile?.joiningDate || "",
                    ).toLocaleDateString()
                  : "—"}
              </span>
            </div>
          </div>
        </div>

        {/* Security Deposit Details */}
        {(resident.deposit || resident.depositRecord) && (
          <div className="p-3.5 rounded-2xl bg-[#F2FBF5] border border-[#CBEAD6] space-y-1.5">
            <span className="text-[10px] font-bold uppercase text-[#1E6042] tracking-wider">
              Security Deposit Details
            </span>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div>
                <span className="text-[#5C6B62] block">Deposit Amount</span>
                <span className="font-bold text-[#164E35] tabular-nums">
                  ₹
                  {Number(
                    resident.deposit?.depositAmount ??
                      resident.deposit?.amount ??
                      resident.depositRecord?.amount ??
                      0,
                  ).toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-[#5C6B62] block">Deposit Status</span>
                <span className="font-semibold text-[#1E6042]">
                  {resident.deposit?.status ||
                    resident.depositRecord?.status ||
                    "RECORDED"}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Emergency Contact */}
        <div className="p-3.5 rounded-2xl bg-white border border-[#E5ECE7] space-y-1.5">
          <span className="text-[10px] font-bold uppercase text-[#5C6B62] tracking-wider">
            Emergency Contact
          </span>
          {resident.profile?.emergencyContact?.name ? (
            <div className="text-[11px] space-y-0.5">
              <p className="font-semibold text-[#17251D]">
                {resident.profile.emergencyContact.name}{" "}
                {resident.profile.emergencyContact.relationship &&
                  `(${resident.profile.emergencyContact.relationship})`}
              </p>
              <p className="text-[#5C6B62]">
                {resident.profile.emergencyContact.phone}
              </p>
            </div>
          ) : (
            <p className="text-slate-400 italic text-[11px]">
              No emergency contact provided.
            </p>
          )}
        </div>

        {/* ID Proof / KYC Verification */}
        <div className="p-3.5 rounded-2xl bg-[#F8FAF8] border border-[#DCE5DF] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase text-[#164E35] tracking-wider">
              ID Proof &amp; KYC Verification
            </span>
            <IdProofStatusBadge
              status={docStatus}
              rejectionReason={rejectionReason}
              size="sm"
            />
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <div>
              <span className="text-[#6B7A71] block text-[10px]">
                Document Type
              </span>
              <span className="font-semibold text-[#17251D]">
                {docType
                  ? String(docType).replace(/_/g, " ")
                  : "No Document Uploaded"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onVerifyIdProof(resident);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-[#164E35] hover:bg-[#103A27] text-white text-[10.5px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
            >
              <ShieldCheck size={12} />
              <span>Review / Verify</span>
            </button>
          </div>
        </div>

        <div className="pt-1">
          <button
            type="button"
            onClick={onClose}
            className="w-full h-9 rounded-xl bg-white hover:bg-[#F4F7F5] text-[#17251D] text-xs font-semibold transition cursor-pointer border border-[#DCE5DF]"
          >
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
};
