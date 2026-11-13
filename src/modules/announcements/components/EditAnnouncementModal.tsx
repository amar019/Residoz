import React, { useState, useEffect } from "react";
import {
  Edit3,
  Pin,
  Calendar,
  Building2,
  AlertTriangle,
  Loader2,
  Save,
  X,
  Eye,
  EyeOff,
} from "lucide-react";
import { Modal } from "../../../components/common/Modal";
import { useAppDispatch, useAppSelector } from "../../../Redux/store";
import { updateAnnouncementThunk } from "../announcementSlice";
import { getPropertiesAPI } from "../../properties/propertyAPI";
import type { Property } from "../../../types/property.types";
import type { Announcement, AnnouncementCategory } from "../../../types/announcement.types";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  announcement: Announcement | null;
}

const CATEGORIES: { value: AnnouncementCategory; label: string }[] = [
  { value: "GENERAL", label: "General Notice" },
  { value: "MAINTENANCE", label: "Maintenance" },
  { value: "FOOD", label: "Food & Mess" },
  { value: "RULE_UPDATE", label: "Rule Update" },
  { value: "EVENT", label: "Event" },
  { value: "URGENT", label: "Urgent Alert" },
];

export const EditAnnouncementModal: React.FC<Props> = ({
  isOpen,
  onClose,
  announcement,
}) => {
  const dispatch = useAppDispatch();
  const { isActionLoading } = useAppSelector((state) => state.announcements);
  const { statusData: subscriptionStatus } = useAppSelector((state) => state.subscription);

  // Form State
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState<AnnouncementCategory>("GENERAL");
  const [propertyId, setPropertyId] = useState<string>("ALL");
  const [isPinned, setIsPinned] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [expiresAt, setExpiresAt] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  // Available Properties
  const [properties, setProperties] = useState<Property[]>([]);
  const isSubscriptionExpired = subscriptionStatus?.status === "EXPIRED";

  // Load properties
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    getPropertiesAPI({ status: "ACTIVE" })
      .then((res) => {
        if (isMounted && res.success && Array.isArray(res.data)) {
          setProperties(res.data);
        }
      })
      .catch((err) => {
        console.error("Failed to load properties for announcement editor", err);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  // Sync state with selected announcement
  useEffect(() => {
    if (announcement && isOpen) {
      setTitle(announcement.title || "");
      setMessage(announcement.message || "");
      setCategory(announcement.category || "GENERAL");
      setPropertyId(announcement.propertyId?._id || "ALL");
      setIsPinned(Boolean(announcement.isPinned));
      setIsActive(announcement.isActive !== false);

      if (announcement.expiresAt) {
        try {
          const d = new Date(announcement.expiresAt);
          // Format as YYYY-MM-DDTHH:mm for datetime-local input
          const localIso = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
            .toISOString()
            .slice(0, 16);
          setExpiresAt(localIso);
        } catch {
          setExpiresAt("");
        }
      } else {
        setExpiresAt("");
      }

      setFormError(null);
    }
  }, [announcement, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!announcement) return;

    if (isSubscriptionExpired) {
      showErrorAlert(
        "Subscription Expired",
        "Your account is in read-only mode. Please renew your subscription to edit notices."
      );
      return;
    }

    const trimmedTitle = title.trim();
    const trimmedMessage = message.trim();

    if (!trimmedTitle) {
      setFormError("Notice title cannot be empty.");
      return;
    }
    if (!trimmedMessage) {
      setFormError("Notice message cannot be empty.");
      return;
    }

    try {
      const payload = {
        title: trimmedTitle,
        message: trimmedMessage,
        category,
        propertyId: propertyId === "ALL" ? null : propertyId,
        isPinned,
        isActive,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
      };

      await dispatch(
        updateAnnouncementThunk({ id: announcement._id, payload })
      ).unwrap();

      showToastSuccess("Announcement updated successfully");
      onClose();
    } catch (err: any) {
      const msg = typeof err === "string" ? err : "Failed to update announcement.";
      setFormError(msg);
    }
  };

  return (
    <Modal
      isOpen={isOpen && !!announcement}
      onClose={onClose}
      title="Edit Notice / Announcement"
      subtitle="Modify announcement details, change status, or update expiry settings"
      icon={Edit3}
      maxWidth="max-w-2xl"
      maxHeight="calc(100vh - 40px)"
      className="h-auto max-h-[calc(100vh-40px)] w-[calc(100vw-32px)] sm:w-full flex flex-col"
      contentClassName="min-h-0 flex-1 overflow-y-auto custom-scrollbar"
    >
      <form onSubmit={handleSubmit} className="p-5 sm:p-6 pb-8 space-y-5">
        {/* Subscription Expired Warning */}
        {isSubscriptionExpired && (
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
            <AlertTriangle size={18} className="text-amber-700 shrink-0 mt-0.5" />
            <div>
              <strong className="block font-bold">Subscription Expired (Read-Only Mode)</strong>
              <span>
                Your subscription has expired. Saving updates is disabled until renewed.
              </span>
            </div>
          </div>
        )}

        {/* Error Banner */}
        {formError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
            <span>{formError}</span>
            <button
              type="button"
              onClick={() => setFormError(null)}
              className="text-rose-500 hover:text-rose-700 p-1"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* Title */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[#17251D] flex items-center justify-between">
            <span>Notice Title <span className="text-rose-500">*</span></span>
            <span className="text-[11px] font-normal text-slate-400">
              {title.length}/120
            </span>
          </label>
          <input
            type="text"
            required
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={isActionLoading || isSubscriptionExpired}
            className="w-full h-11 px-3.5 rounded-xl border border-[#D9DED7] bg-white focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs text-[#17251D] transition"
          />
        </div>

        {/* Category & Property Dropdowns */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#17251D] block">
              Category <span className="text-rose-500">*</span>
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as AnnouncementCategory)}
              disabled={isActionLoading || isSubscriptionExpired}
              className="w-full h-11 px-3.5 rounded-xl border border-[#D9DED7] bg-white focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs text-[#17251D] transition"
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#17251D] flex items-center gap-1.5">
              <Building2 size={14} className="text-[#28513D]" />
              <span>Target PG Property</span>
            </label>
            <select
              value={propertyId}
              onChange={(e) => setPropertyId(e.target.value)}
              disabled={isActionLoading || isSubscriptionExpired}
              className="w-full h-11 px-3.5 rounded-xl border border-[#D9DED7] bg-white focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs text-[#17251D] transition"
            >
              <option value="ALL">📢 Broadcast to All Properties (Org-wide)</option>
              {properties.map((prop) => (
                <option key={prop._id} value={prop._id}>
                  🏢 {prop.name} {prop.code ? `(${prop.code})` : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Message */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[#17251D] flex items-center justify-between">
            <span>Detailed Message <span className="text-rose-500">*</span></span>
            <span className="text-[11px] font-normal text-slate-400">
              {message.length}/2000
            </span>
          </label>
          <textarea
            required
            rows={4}
            maxLength={2000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            disabled={isActionLoading || isSubscriptionExpired}
            className="w-full p-3.5 rounded-xl border border-[#D9DED7] bg-white focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs text-[#17251D] transition leading-relaxed"
          />
        </div>

        {/* Controls Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Expiry Date */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#17251D] flex items-center gap-1.5">
              <Calendar size={14} className="text-slate-500" />
              <span>Auto-Expiry Date & Time</span>
            </label>
            <input
              type="datetime-local"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              disabled={isActionLoading || isSubscriptionExpired}
              className="w-full h-11 px-3.5 rounded-xl border border-[#D9DED7] bg-white focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs text-[#17251D] transition"
            />
          </div>

          {/* Toggles (Active & Pinned) */}
          <div className="space-y-2 pt-1">
            <label className="text-xs font-bold text-[#17251D] block">
              Status & Visibility
            </label>

            {/* Is Active Toggle */}
            <label className="flex items-center gap-3 p-2.5 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8]/40 transition cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                disabled={isActionLoading || isSubscriptionExpired}
                className="w-4 h-4 rounded text-[#28513D] focus:ring-[#28513D] accent-[#28513D]"
              />
              <div className="flex items-center gap-2">
                {isActive ? (
                  <Eye size={14} className="text-emerald-600" />
                ) : (
                  <EyeOff size={14} className="text-slate-400" />
                )}
                <span className="text-xs font-semibold text-[#17251D]">
                  {isActive ? "Notice is Active (Visible)" : "Notice is Inactive (Hidden)"}
                </span>
              </div>
            </label>

            {/* Is Pinned Toggle */}
            <label className="flex items-center gap-3 p-2.5 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8]/40 transition cursor-pointer">
              <input
                type="checkbox"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
                disabled={isActionLoading || isSubscriptionExpired}
                className="w-4 h-4 rounded text-[#28513D] focus:ring-[#28513D] accent-[#28513D]"
              />
              <div className="flex items-center gap-2">
                <Pin size={14} className={isPinned ? "text-[#28513D]" : "text-slate-400"} />
                <span className="text-xs font-semibold text-[#17251D]">
                  Keep pinned to top
                </span>
              </div>
            </label>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#D9DED7]">
          <button
            type="button"
            onClick={onClose}
            disabled={isActionLoading}
            className="h-10 px-4 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-xs font-semibold text-slate-700 transition cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isActionLoading || isSubscriptionExpired}
            className="h-10 px-5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold shadow-md shadow-[#28513D]/20 transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isActionLoading ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                <span>Saving Changes...</span>
              </>
            ) : (
              <>
                <Save size={15} />
                <span>Save Changes</span>
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default EditAnnouncementModal;
