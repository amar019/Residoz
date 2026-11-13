import React, { useState, useEffect } from "react";
import {
  Megaphone,
  Pin,
  Calendar,
  Building2,
  Bell,
  AlertTriangle,
  Loader2,
  Send,
  X,
  CheckCircle2,
} from "lucide-react";
import { Modal } from "../../../components/common/Modal";
import { useAppDispatch, useAppSelector } from "../../../Redux/store";
import { createAnnouncementThunk } from "../announcementSlice";
import { getPropertiesAPI } from "../../properties/propertyAPI";
import type { Property } from "../../../types/property.types";
import type { AnnouncementCategory } from "../../../types/announcement.types";
import { showToastSuccess, showErrorAlert } from "../../../lib/sweetalert";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  defaultPropertyId?: string | null;
}

const CATEGORIES: { value: AnnouncementCategory; label: string; desc: string }[] = [
  { value: "GENERAL", label: "General", desc: "General PG updates or information" },
  { value: "MAINTENANCE", label: "Maintenance", desc: "Repairs, plumbing, electrical, water" },
  { value: "FOOD", label: "Food & Mess", desc: "Menu changes, timings, meal announcements" },
  { value: "RULE_UPDATE", label: "Rule Update", desc: "Hostel rules, gate timings, guidelines" },
  { value: "EVENT", label: "Event", desc: "Celebrations, gatherings, resident meetings" },
  { value: "URGENT", label: "Urgent", desc: "High priority alerts requiring immediate attention" },
];

export const CreateAnnouncementModal: React.FC<Props> = ({
  isOpen,
  onClose,
  defaultPropertyId = null,
}) => {
  const dispatch = useAppDispatch();
  const { isActionLoading } = useAppSelector((state) => state.announcements);
  const { statusData: subscriptionStatus } = useAppSelector((state) => state.subscription);

  // Form State
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState<AnnouncementCategory>("GENERAL");
  const [propertyId, setPropertyId] = useState<string>(defaultPropertyId || "ALL");
  const [isPinned, setIsPinned] = useState(false);
  const [expiresAt, setExpiresAt] = useState("");
  const [sendPush, setSendPush] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  // Available PG Properties for selector
  const [properties, setProperties] = useState<Property[]>([]);
  const [isPropertiesLoading, setIsPropertiesLoading] = useState(false);

  const isSubscriptionExpired = subscriptionStatus?.status === "EXPIRED";

  // Load properties on modal open
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    setIsPropertiesLoading(true);

    getPropertiesAPI({ status: "ACTIVE" })
      .then((res) => {
        if (isMounted && res.success && Array.isArray(res.data)) {
          setProperties(res.data);
        }
      })
      .catch((err) => {
        console.error("Failed to load properties for announcement targeting", err);
      })
      .finally(() => {
        if (isMounted) setIsPropertiesLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setTitle("");
      setMessage("");
      setCategory("GENERAL");
      setPropertyId(defaultPropertyId || "ALL");
      setIsPinned(false);
      setExpiresAt("");
      setSendPush(true);
      setFormError(null);
    }
  }, [isOpen, defaultPropertyId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (isSubscriptionExpired) {
      showErrorAlert(
        "Subscription Expired",
        "Your account is in read-only mode. Please renew your subscription to publish new notices."
      );
      return;
    }

    const trimmedTitle = title.trim();
    const trimmedMessage = message.trim();

    if (!trimmedTitle) {
      setFormError("Please enter an announcement title.");
      return;
    }
    if (!trimmedMessage) {
      setFormError("Please enter an announcement message.");
      return;
    }

    try {
      const payload = {
        title: trimmedTitle,
        message: trimmedMessage,
        category,
        propertyId: propertyId === "ALL" ? null : propertyId,
        isPinned,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        sendPush,
      };

      const result = await dispatch(createAnnouncementThunk(payload)).unwrap();

      const notifiedCount = result.notifiedResidents ?? 0;
      showToastSuccess(
        "Announcement published!",
        notifiedCount > 0
          ? `${notifiedCount} active residents were notified.`
          : "Published to Notice Board."
      );

      onClose();
    } catch (err: any) {
      const msg = typeof err === "string" ? err : "Failed to publish announcement.";
      setFormError(msg);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create Notice / Announcement"
      subtitle="Publish an organization broadcast or target a specific PG property with push notifications"
      icon={Megaphone}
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
                Your subscription has expired. Creating announcements and sending push notifications is disabled until renewed.
              </span>
            </div>
          </div>
        )}

        {/* Form Validation Error Banner */}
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

        {/* Notice Title */}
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
            placeholder="e.g. Water Tank Cleaning & Supply Maintenance"
            disabled={isActionLoading || isSubscriptionExpired}
            className="w-full h-11 px-3.5 rounded-xl border border-[#D9DED7] bg-white focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs text-[#17251D] transition placeholder:text-slate-400"
          />
        </div>

        {/* Category Selector */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-[#17251D] block">
            Category <span className="text-rose-500">*</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {CATEGORIES.map((cat) => {
              const isSelected = category === cat.value;
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCategory(cat.value)}
                  disabled={isActionLoading || isSubscriptionExpired}
                  className={`p-2.5 rounded-xl border text-left transition flex flex-col justify-between cursor-pointer ${
                    isSelected
                      ? "border-[#28513D] bg-[#28513D]/5 text-[#28513D] shadow-xs"
                      : "border-[#D9DED7] bg-white hover:bg-[#F5F1E8]/50 text-slate-600"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">{cat.label}</span>
                    {isSelected && <CheckCircle2 size={13} className="text-[#28513D]" />}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1 line-clamp-1">
                    {cat.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Target Audience / Property Selection */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[#17251D] flex items-center gap-1.5">
            <Building2 size={14} className="text-[#28513D]" />
            <span>Target PG Property</span>
          </label>
          <select
            value={propertyId}
            onChange={(e) => setPropertyId(e.target.value)}
            disabled={isActionLoading || isSubscriptionExpired || isPropertiesLoading}
            className="w-full h-11 px-3.5 rounded-xl border border-[#D9DED7] bg-white focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs text-[#17251D] transition"
          >
            <option value="ALL">
              📢 Broadcast to All Properties (All Active Organization Residents)
            </option>
            {properties.map((prop) => (
              <option key={prop._id} value={prop._id}>
                🏢 {prop.name} {prop.code ? `(${prop.code})` : ""}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-slate-400">
            {propertyId === "ALL"
              ? "This notice will be visible to all active residents across all PG branches."
              : "This notice will only be sent and shown to residents staying at the selected PG property."}
          </p>
        </div>

        {/* Notice Message Content */}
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
            placeholder="Water supply will be paused tomorrow between 10 AM and 1 PM due to overhead tank maintenance. Please store adequate water in advance."
            disabled={isActionLoading || isSubscriptionExpired}
            className="w-full p-3.5 rounded-xl border border-[#D9DED7] bg-white focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs text-[#17251D] transition placeholder:text-slate-400 leading-relaxed"
          />
        </div>

        {/* Additional Controls Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          {/* Expiration Date / Time */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#17251D] flex items-center gap-1.5">
              <Calendar size={14} className="text-slate-500" />
              <span>Auto-Expiry Date & Time (Optional)</span>
            </label>
            <input
              type="datetime-local"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              disabled={isActionLoading || isSubscriptionExpired}
              className="w-full h-11 px-3.5 rounded-xl border border-[#D9DED7] bg-white focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs text-[#17251D] transition"
            />
            <span className="text-[10px] text-slate-400 block">
              Notice will automatically retire from the resident notice board after this time.
            </span>
          </div>

          {/* Toggles (Pinned & Push Notification) */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold text-[#17251D] block">
              Notice Delivery Options
            </label>

            {/* Pin to Top Toggle */}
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
                  Pin notice to top of board
                </span>
              </div>
            </label>

            {/* Send Push & In-App Notification */}
            <label className="flex items-center gap-3 p-2.5 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8]/40 transition cursor-pointer">
              <input
                type="checkbox"
                checked={sendPush}
                onChange={(e) => setSendPush(e.target.checked)}
                disabled={isActionLoading || isSubscriptionExpired}
                className="w-4 h-4 rounded text-[#28513D] focus:ring-[#28513D] accent-[#28513D]"
              />
              <div className="flex items-center gap-2">
                <Bell size={14} className={sendPush ? "text-[#28513D]" : "text-slate-400"} />
                <span className="text-xs font-semibold text-[#17251D]">
                  Send In-App & FCM Push alert
                </span>
              </div>
            </label>
          </div>
        </div>

        {/* Action Buttons */}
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
            className="h-10 px-5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold shadow-md shadow-[#28513D]/20 transition flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isActionLoading ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                <span>Publishing & Dispatching...</span>
              </>
            ) : (
              <>
                <Send size={15} />
                <span>Publish Notice</span>
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default CreateAnnouncementModal;

