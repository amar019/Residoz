import React, { useState, useRef, useEffect } from "react";
import {
  Pin,
  Building2,
  Clock,
  Edit2,
  Trash2,
  EyeOff,
  MoreVertical,
  Copy,
  ArrowRight,
} from "lucide-react";
import { AnnouncementCategoryBadge } from "./AnnouncementCategoryBadge";
import { AnnouncementPriorityBadge } from "./AnnouncementPriorityBadge";
import type { Announcement } from "../../../types/announcement.types";

interface Props {
  announcement: Announcement;
  onView: (announcement: Announcement) => void;
  onEdit: (announcement: Announcement) => void;
  onDelete: (id: string, title: string) => void;
  onTogglePin: (announcement: Announcement) => void;
  onToggleActive: (announcement: Announcement) => void;
  onDuplicate?: (announcement: Announcement) => void;
  isActionLoading?: boolean;
}

export const AnnouncementCard: React.FC<Props> = ({
  announcement,
  onView,
  onEdit,
  onDelete,
  onTogglePin,
  onToggleActive,
  onDuplicate,
  isActionLoading = false,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close dropdown menu when clicking outside or pressing Escape
  useEffect(() => {
    if (!isMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMenuOpen]);

  const isExpired =
    announcement.expiresAt &&
    new Date(announcement.expiresAt).getTime() < Date.now();

  const formattedDate = new Date(announcement.createdAt).toLocaleDateString(
    undefined,
    {
      month: "short",
      day: "numeric",
      year: "numeric",
    }
  );

  const priority =
    (announcement as unknown as { priority?: string }).priority ||
    (announcement.category === "URGENT" ? "URGENT" : "NORMAL");

  return (
    <div
      className={`relative rounded-2xl border transition-all duration-200 bg-white p-5 sm:p-5.5 flex flex-col justify-between shadow-2xs hover:shadow-md hover:border-[#28513D]/30 ${
        announcement.isPinned
          ? "border-[#28513D]/40 ring-1 ring-[#28513D]/10"
          : "border-[#D9DED7]"
      } ${!announcement.isActive ? "opacity-75 bg-slate-50/40" : ""}`}
    >
      {/* 1. Header – Proper Badge Alignment (Horizontal container with 3-dot menu aligned right) */}
      <div className="flex items-start justify-between gap-3">
        {/* Single horizontal flex container for all badges in order: Category, Priority, Status, Pinned */}
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          {/* 1. Category Badge */}
          <AnnouncementCategoryBadge category={announcement.category} />

          {/* 2. Priority Badge */}
          <AnnouncementPriorityBadge priority={priority} />

          {/* 3. Status Badge */}
          {isExpired ? (
            <span className="h-6 inline-flex items-center gap-1.5 px-2.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200/80 leading-none shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0"></span>
              <span>Expired</span>
            </span>
          ) : announcement.isActive ? (
            <span className="h-6 inline-flex items-center gap-1.5 px-2.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 leading-none shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span>
              <span>Published</span>
            </span>
          ) : (
            <span className="h-6 inline-flex items-center gap-1.5 px-2.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200/80 leading-none shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0"></span>
              <span>Hidden</span>
            </span>
          )}

          {/* 4. Pinned Badge */}
          {announcement.isPinned && (
            <span className="h-6 inline-flex items-center gap-1.5 px-2.5 rounded-full text-[11px] font-semibold bg-[#28513D]/10 text-[#28513D] border border-[#28513D]/20 leading-none shrink-0">
              <Pin size={11} className="fill-[#28513D] shrink-0" />
              <span>Pinned</span>
            </span>
          )}
        </div>

        {/* Action Menu (Three-dot trigger aligned with header badges) */}
        <div className="relative shrink-0 -mr-1" ref={menuRef}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsMenuOpen((prev) => !prev);
            }}
            aria-label="Actions menu"
            aria-expanded={isMenuOpen}
            className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100/80 transition-colors cursor-pointer"
          >
            <MoreVertical size={16} />
          </button>

          {/* Dropdown Menu */}
          {isMenuOpen && (
            <div
              role="menu"
              className="absolute right-0 top-full mt-1.5 w-48 bg-white rounded-2xl shadow-xl border border-slate-100 p-1.5 z-30 animate-in fade-in zoom-in-95 duration-100"
            >
              {/* 1. Edit Notice */}
              <button
                type="button"
                role="menuitem"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMenuOpen(false);
                  onEdit(announcement);
                }}
                disabled={isActionLoading}
                className="w-full text-left flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-xl transition cursor-pointer"
              >
                <Edit2 size={14} className="text-slate-500 shrink-0" />
                <span>Edit Notice</span>
              </button>

              {/* 2. Unpin / Pin Notice */}
              <button
                type="button"
                role="menuitem"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMenuOpen(false);
                  onTogglePin(announcement);
                }}
                disabled={isActionLoading}
                className="w-full text-left flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-xl transition cursor-pointer"
              >
                <Pin
                  size={14}
                  className={`shrink-0 ${
                    announcement.isPinned
                      ? "text-[#28513D] fill-[#28513D]"
                      : "text-slate-500"
                  }`}
                />
                <span>{announcement.isPinned ? "Unpin Notice" : "Pin Notice"}</span>
              </button>

              {/* 3. Archive / Hide */}
              <button
                type="button"
                role="menuitem"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMenuOpen(false);
                  onToggleActive(announcement);
                }}
                disabled={isActionLoading}
                className="w-full text-left flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-xl transition cursor-pointer"
              >
                <EyeOff size={14} className="text-slate-500 shrink-0" />
                <span>{announcement.isActive ? "Archive / Hide" : "Publish / Show"}</span>
              </button>

              {/* 4. Duplicate Notice */}
              <button
                type="button"
                role="menuitem"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMenuOpen(false);
                  if (onDuplicate) {
                    onDuplicate(announcement);
                  }
                }}
                disabled={isActionLoading}
                className="w-full text-left flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 rounded-xl transition cursor-pointer"
              >
                <Copy size={14} className="text-slate-500 shrink-0" />
                <span>Duplicate Notice</span>
              </button>

              {/* Divider */}
              <div className="my-1 border-t border-slate-100" />

              {/* 5. Delete Notice */}
              <button
                type="button"
                role="menuitem"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMenuOpen(false);
                  onDelete(announcement._id, announcement.title);
                }}
                disabled={isActionLoading}
                className="w-full text-left flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-xl transition cursor-pointer"
              >
                <Trash2 size={14} className="text-rose-500 shrink-0" />
                <span>Delete Notice</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 2. Announcement Title & Description */}
      <div className="space-y-2 flex-1 my-3.5">
        <h3
          onClick={() => onView(announcement)}
          className="text-[15px] sm:text-base font-bold text-[#17251D] hover:text-[#28513D] transition-colors cursor-pointer line-clamp-1 tracking-tight"
          title={announcement.title}
        >
          {announcement.title}
        </h3>

        <p className="text-xs sm:text-[13px] text-slate-500 leading-relaxed line-clamp-2 sm:line-clamp-3 font-normal whitespace-pre-line">
          {announcement.message}
        </p>
      </div>

      {/* 3. Property Information */}
      <div className="pt-3.5 mt-auto border-t border-slate-100/90 flex items-center gap-2 text-xs font-medium text-slate-600">
        <Building2 size={14} className="text-[#28513D] shrink-0" />
        <span
          className="truncate"
          title={announcement.propertyId?.name || "All Properties"}
        >
          {announcement.propertyId?.name || "All Properties (Broadcast)"}
        </span>
      </div>

      {/* 4. Date & View Details Footer */}
      <div className="pt-3 mt-3 border-t border-slate-100/90 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-1.5 text-slate-400 font-medium">
          <Clock size={13} className="text-slate-400 shrink-0" />
          <span>{formattedDate}</span>
        </div>

        <button
          type="button"
          onClick={() => onView(announcement)}
          className="h-8 px-3.5 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] hover:border-[#28513D]/40 text-xs font-bold text-[#17251D] hover:text-[#28513D] flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer shrink-0"
        >
          <span>View Details</span>
          <ArrowRight size={13} className="text-[#28513D]" />
        </button>
      </div>
    </div>
  );
};

export default AnnouncementCard;
