import React from "react";
import {
  BedDouble,
  User,
  UserCheck,
  UserMinus,
  ArrowLeftRight,
  SlidersHorizontal,
  Edit,
  Trash2,
  DoorOpen,
  LayoutGrid,
  IndianRupee,
  Phone,
} from "lucide-react";
import { Modal } from "../../../components/common/Modal";
import type { Bed, Room } from "../../../types/roomBed.types";
import { formatBedLabel, getEffectiveRoomSharingLabel } from "../../../types/roomBed.types";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";

interface BedDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  bed: Bed | null;
  room: Room | null;
  occupantName?: string | null;
  occupantMobile?: string | null;
  onAllocate: (bed: Bed) => void;
  onTransfer: (bed: Bed) => void;
  onRelease: (bed: Bed) => void;
  onUpdateStatus: (bed: Bed) => void;
  onEdit: (bed: Bed) => void;
  onDelete: (bed: Bed) => void;
  hideAllocateAction?: boolean;
}

export const BedDetailsModal: React.FC<BedDetailsModalProps> = ({
  isOpen,
  onClose,
  bed,
  room,
  occupantName,
  occupantMobile,
  onAllocate,
  onTransfer,
  onRelease,
  onUpdateStatus,
  onEdit,
  onDelete,
  hideAllocateAction = false,
}) => {
  if (!isOpen || !bed) return null;

  const isOccupied = bed.status === "OCCUPIED";
  const isAvailable = bed.status === "AVAILABLE";
  const isMaintenance = bed.status === "MAINTENANCE";
  const isReserved = bed.status === "RESERVED";

  const bedLabel = formatBedLabel(bed.bedNumber);
  const rent = bed.rentAmount ?? bed.allocation?.rentAmount;
  const deposit = bed.depositAmount ?? bed.allocation?.depositAmount;
  const dueDay = bed.dueDayOfMonth ?? bed.allocation?.dueDayOfMonth;

  const statusPill = isOccupied
    ? "bg-[#FDECEC] text-[#B42318] border-[#F6C8C8]"
    : isAvailable
      ? "bg-[#E7F6EC] text-[#1F6A43] border-[#BDE5CA]"
      : isMaintenance
        ? "bg-[#FEF6E0] text-[#9A6700] border-[#F5DDA0]"
        : "bg-[#F3F0FF] text-[#5B3CC4] border-[#DDD6FE]";

  const statusDot = isOccupied
    ? "bg-[#D92D20]"
    : isAvailable
      ? "bg-[#15803D]"
      : isMaintenance
        ? "bg-[#D97706]"
        : "bg-[#6D28D9]";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={bedLabel}
      subtitle={
        room
          ? `Room ${room.roomNumber} • ${bed.sectionName || getEffectiveRoomSharingLabel(room)}`
          : bed.sectionName || "Bed details & actions"
      }
      icon={BedDouble}
      maxWidth="max-w-md"
    >
      <div className="p-5 space-y-4">
        {/* Status & Location Summary */}
        <div className="p-3.5 rounded-2xl bg-[#F8FAF8] border border-[#E2EAE4] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#5C6B62] flex items-center gap-1.5">
              <DoorOpen size={13} className="text-[#28513D]" />
              <span>Location</span>
            </span>
            <span className="text-xs font-bold text-[#17251D]">
              {room ? `Room ${room.roomNumber}` : "—"} • {bedLabel}
            </span>
          </div>

          {bed.sectionName && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#5C6B62] flex items-center gap-1.5">
                <LayoutGrid size={13} className="text-[#28513D]" />
                <span>Section</span>
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-[#E7F6EC] text-[#1F6A43] border border-[#BDE5CA]">
                {bed.sectionName}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#5C6B62]">Status</span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusPill}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${statusDot}`} />
              <span>{bed.status}</span>
            </span>
          </div>
        </div>

        {/* Occupied Resident Block */}
        {isOccupied && (
          <div className="p-4 rounded-2xl bg-[#FDF4F4] border border-[#F3D1D1] space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white border border-[#F1CACA] text-[#B42318] flex items-center justify-center shrink-0">
                <User size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#9A3A3A]">
                  Assigned Resident
                </p>
                <p className="text-sm font-extrabold text-[#17251D] truncate">
                  {occupantName || "Occupied Resident"}
                </p>
                {occupantMobile && (
                  <p className="text-[11px] font-mono text-[#5C6B62] flex items-center gap-1 mt-0.5">
                    <Phone size={11} className="shrink-0" />
                    <span>{formatPhoneDisplay(occupantMobile)}</span>
                  </p>
                )}
              </div>
            </div>

            {(rent !== undefined || deposit !== undefined || dueDay !== undefined) && (
              <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-[#F3D1D1] text-xs">
                <div>
                  <span className="text-[10px] text-[#7A5454] block">Rent</span>
                  <span className="font-bold text-[#17251D] flex items-center gap-0.5">
                    <IndianRupee size={11} />
                    {rent !== undefined ? Number(rent).toLocaleString("en-IN") : "—"}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-[#7A5454] block">Deposit</span>
                  <span className="font-bold text-[#17251D]">
                    {deposit !== undefined
                      ? `₹${Number(deposit).toLocaleString("en-IN")}`
                      : "—"}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-[#7A5454] block">Due Day</span>
                  <span className="font-bold text-[#17251D]">
                    {dueDay ? `Day ${dueDay}` : "—"}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Reserved / Maintenance info */}
        {(isReserved || isMaintenance) && (
          <div
            className={`p-3.5 rounded-2xl border text-xs ${
              isMaintenance
                ? "bg-[#FFFBEB] border-[#F5DDA0] text-[#7A5200]"
                : "bg-[#F5F3FF] border-[#DDD6FE] text-[#4C2FA8]"
            }`}
          >
            <p className="font-bold">
              {isMaintenance ? "Bed Under Maintenance" : "Bed Reserved"}
            </p>
            <p className="text-[11px] opacity-90 mt-0.5">
              {bed.remarks ||
                (isMaintenance
                  ? "Mark this bed as AVAILABLE once maintenance is complete."
                  : "This bed is reserved. You can change its status or edit its details below.")}
            </p>
          </div>
        )}

        {/* Primary Actions */}
        <div className="space-y-2">
          {isOccupied && (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onTransfer(bed);
                }}
                className="h-10 px-3 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition cursor-pointer"
              >
                <ArrowLeftRight size={14} />
                <span>Transfer</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRelease(bed);
                }}
                className="h-10 px-3 rounded-xl bg-[#FDF2F2] hover:bg-[#FCE4E4] text-[#B42318] border border-[#F1CACA] text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <UserMinus size={14} />
                <span>Release</span>
              </button>
            </div>
          )}

          {isAvailable && !hideAllocateAction && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onAllocate(bed);
              }}
              className="w-full h-10 px-4 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition cursor-pointer"
            >
              <UserCheck size={14} />
              <span>Assign Bed to Resident</span>
            </button>
          )}
        </div>

        {/* Secondary Management Actions */}
        <div className="pt-3 border-t border-[#E6ECE7] flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onUpdateStatus(bed);
              }}
              className="h-8 px-3 rounded-lg border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-xs font-semibold text-[#17251D] flex items-center gap-1.5 transition cursor-pointer"
            >
              <SlidersHorizontal size={12} />
              <span>Status</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(bed);
              }}
              className="h-8 px-3 rounded-lg border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-xs font-semibold text-[#17251D] flex items-center gap-1.5 transition cursor-pointer"
            >
              <Edit size={12} />
              <span>Edit</span>
            </button>
          </div>

          {!isOccupied && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onDelete(bed);
              }}
              className="h-8 px-3 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-xs font-semibold text-rose-600 flex items-center gap-1.5 transition cursor-pointer"
            >
              <Trash2 size={12} />
              <span>Delete</span>
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
};
