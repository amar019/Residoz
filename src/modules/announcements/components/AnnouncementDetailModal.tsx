import React from "react";
import {
  Megaphone,
  Pin,
  Calendar,
  Building2,
  Bell,
  Clock,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { Modal } from "../../../components/common/Modal";
import { AnnouncementCategoryBadge } from "./AnnouncementCategoryBadge";
import type { Announcement } from "../../../types/announcement.types";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  announcement: Announcement | null;
  onEdit?: (announcement: Announcement) => void;
}

export const AnnouncementDetailModal: React.FC<Props> = ({
  isOpen,
  onClose,
  announcement,
  onEdit,
}) => {
  if (!announcement) return null;

  const isExpired =
    announcement.expiresAt && new Date(announcement.expiresAt).getTime() < Date.now();

  const formattedCreated = new Date(announcement.createdAt).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const formattedExpiry = announcement.expiresAt
    ? new Date(announcement.expiresAt).toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2 flex-wrap">
          <span className="truncate">{announcement.title}</span>
          {announcement.isPinned && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#28513D]/10 text-[#28513D] border border-[#28513D]/20">
              <Pin size={10} /> Pinned
            </span>
          )}
        </div>
      }
      subtitle={
        <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
          <AnnouncementCategoryBadge category={announcement.category} />
          <span>•</span>
          <span className="flex items-center gap-1">
            <Clock size={12} /> {formattedCreated}
          </span>
        </div>
      }
      icon={Megaphone}
      maxWidth="max-w-2xl"
      maxHeight="calc(100vh - 40px)"
      className="h-auto max-h-[calc(100vh-40px)] w-[calc(100vw-32px)] sm:w-full flex flex-col"
      contentClassName="min-h-0 flex-1 overflow-y-auto custom-scrollbar"
    >
      <div className="p-5 sm:p-6 pb-8 space-y-6">
        {/* Status ribbon */}
        <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-[#D9DED7] text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-500">Visibility:</span>
            {announcement.isActive ? (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                <CheckCircle2 size={10} /> Active
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-600">
                Inactive / Hidden
              </span>
            )}

            {isExpired && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-1">
                <AlertCircle size={10} /> Expired
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 text-slate-600 font-semibold">
            <Building2 size={13} className="text-[#28513D]" />
            <span>
              {announcement.propertyId?.name
                ? `${announcement.propertyId.name} (${announcement.propertyId.code || ""})`
                : "Organization Broadcast (All Active Residents)"}
            </span>
          </div>
        </div>

        {/* Full Message Box */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-[#17251D] uppercase tracking-wider block">
            Notice Details
          </label>
          <div className="p-4 rounded-2xl bg-white border border-[#D9DED7] text-xs text-[#17251D] leading-relaxed whitespace-pre-wrap font-sans">
            {announcement.message}
          </div>
        </div>

        {/* Metadata info cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Expiry info */}
          <div className="p-3.5 rounded-xl border border-[#D9DED7] bg-white space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Calendar size={13} />
              <span>Auto-Expiry Schedule</span>
            </div>
            <div className="text-xs font-bold text-[#17251D]">
              {formattedExpiry || "Never expires (Manual retirement)"}
            </div>
            {isExpired && (
              <p className="text-[11px] text-rose-600">
                This notice has exceeded its scheduled validity.
              </p>
            )}
          </div>

          {/* Delivery & Notified Count */}
          <div className="p-3.5 rounded-xl border border-[#D9DED7] bg-white space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Bell size={13} />
              <span>Residents Notified</span>
            </div>
            <div className="text-xs font-bold text-[#17251D]">
              {announcement.notifiedResidents ?? announcement.notifiedCount ?? "N/A"}{" "}
              active residents
            </div>
            <p className="text-[11px] text-slate-400">
              Delivered via in-app notification feed and FCM push alerts.
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-[#D9DED7]">
          <span className="text-[11px] text-slate-400">
            ID: {announcement._id}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-xs font-semibold text-slate-700 transition cursor-pointer"
            >
              Close
            </button>

            {onEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(announcement);
                }}
                className="h-9 px-4 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold transition shadow-xs cursor-pointer"
              >
                Edit Notice
              </button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default AnnouncementDetailModal;
