import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Building2,
  Phone,
  Clock,
  Send,
  Loader2,
  RefreshCw,
  AlertCircle,
  ExternalLink,
  Copy,
  Check,
  FileText,
  User,
  ShieldCheck,
  RotateCcw,
  Image as ImageIcon,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../../Redux/store";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";
import {
  fetchEnquiryDetailThunk,
  respondToEnquiryThunk,
} from "../enquirySlice";
import type {
  Enquiry,
  EnquiryResponseItem,
} from "../../../types/enquiry.types";
import EnquiryStatusBadge from "./EnquiryStatusBadge";
import EnquiryPriorityBadge from "./EnquiryPriorityBadge";
import EnquiryCategoryBadge from "./EnquiryCategoryBadge";
import EnquiryImageLightbox from "./EnquiryImageLightbox";
import {
  showToastSuccess,
  showToastError,
  showToastInfo,
} from "../../../lib/sweetalert";

interface EnquiryDetailsModalProps {
  isOpen: boolean;
  enquiryId: string | null;
  onClose: () => void;
  onEnquiryUpdated?: () => void;
  onOpenChangeStatus?: (enquiry: Enquiry) => void;
}

export const EnquiryDetailsModal: React.FC<EnquiryDetailsModalProps> = ({
  isOpen,
  enquiryId,
  onClose,
  onEnquiryUpdated,
  onOpenChangeStatus,
}) => {
  const dispatch = useAppDispatch();

  // Redux state
  const {
    selectedEnquiry: enquiry,
    isDetailLoading,
    detailError,
    isSubmittingResponse,
  } = useAppSelector((state) => state.enquiry);

  // Official Response Form State
  const [responseMessage, setResponseMessage] = useState("");
  const [responseFormError, setResponseFormError] = useState<string | null>(null);

  const [copiedPhone, setCopiedPhone] = useState(false);

  // Lightbox Image Preview State
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxImages, setLightboxImages] = useState<string[]>([]);
  const [lightboxInitialIndex, setLightboxInitialIndex] = useState(0);

  // Fetch full details whenever modal opens or enquiryId changes
  useEffect(() => {
    if (isOpen && enquiryId) {
      dispatch(fetchEnquiryDetailThunk(enquiryId));
    }
  }, [dispatch, isOpen, enquiryId]);

  // Clear errors when enquiry data changes
  useEffect(() => {
    if (enquiry) {
      setResponseFormError(null);
    }
  }, [enquiry]);

  // Body scroll locking and ESC key handling
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (lightboxOpen) {
          setLightboxOpen(false);
        } else {
          onClose();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, lightboxOpen, onClose]);

  if (!isOpen) return null;

  // Format date helper
  const formatDate = (dateString?: string): string => {
    if (!dateString) return "—";
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return "—";
      return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(date);
    } catch {
      return "—";
    }
  };

  // Helper getters
  const getResidentName = (): string => {
    if (enquiry?.residentName && enquiry.residentName.trim()) {
      return enquiry.residentName.trim();
    }
    if (typeof enquiry?.userId === "object" && enquiry.userId?.profile) {
      const { firstName, lastName } = enquiry.userId.profile;
      const combined = `${firstName || ""} ${lastName || ""}`.trim();
      if (combined) return combined;
    }
    if (typeof enquiry?.userId === "object" && enquiry.userId?.mobile) {
      return `Resident (${formatPhoneDisplay(enquiry.userId.mobile)})`;
    }
    return "Resident";
  };

  const getResidentMobile = (): string | null => {
    if (enquiry?.mobileNumber && enquiry.mobileNumber.trim()) {
      return enquiry.mobileNumber.trim();
    }
    if (typeof enquiry?.userId === "object" && enquiry.userId?.mobile) {
      return enquiry.userId.mobile.trim();
    }
    return null;
  };

  const getPropertyName = (): string => {
    if (typeof enquiry?.propertyId === "object" && enquiry.propertyId?.name) {
      return enquiry.propertyId.name;
    }
    if (typeof enquiry?.propertyId === "string" && enquiry.propertyId.trim()) {
      return enquiry.propertyId;
    }
    return "Property";
  };

  const getPropertyCode = (): string | null => {
    if (typeof enquiry?.propertyId === "object" && enquiry.propertyId?.code) {
      return enquiry.propertyId.code;
    }
    return null;
  };

  const copyMobileToClipboard = (phone: string) => {
    navigator.clipboard.writeText(phone);
    setCopiedPhone(true);
    showToastInfo("Phone number copied to clipboard");
    setTimeout(() => setCopiedPhone(false), 2000);
  };

  const openLightbox = (images: string[], index = 0) => {
    setLightboxImages(images);
    setLightboxInitialIndex(index);
    setLightboxOpen(true);
  };

  const handleRefresh = () => {
    if (enquiryId) {
      dispatch(fetchEnquiryDetailThunk(enquiryId));
    }
  };

  // Submit Official Response
  const handleResponseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enquiryId) return;

    const trimmed = responseMessage.trim();
    if (!trimmed) {
      setResponseFormError("Please enter a response message.");
      return;
    }

    setResponseFormError(null);
    const result = await dispatch(
      respondToEnquiryThunk({
        enquiryId,
        payload: {
          message: trimmed,
        },
      }),
    );

    if (respondToEnquiryThunk.fulfilled.match(result)) {
      setResponseMessage("");
      showToastSuccess("Official response posted successfully");
      if (onEnquiryUpdated) onEnquiryUpdated();
    } else {
      showToastError((result.payload as string) || "Failed to post response");
    }
  };

  // Extract attached photos and responses
  const attachedImages = (enquiry?.images ||
    enquiry?.photos ||
    enquiry?.attachments ||
    []) as string[];

  const responseHistory = (enquiry?.responseHistory ||
    enquiry?.responses ||
    []) as EnquiryResponseItem[];

  const residentName = getResidentName();
  const residentMobile = getResidentMobile();
  const propertyName = getPropertyName();
  const propertyCode = getPropertyCode();

  return (
    <>
      {/* Lightbox for attached photos */}
      <EnquiryImageLightbox
        images={lightboxImages}
        initialIndex={lightboxInitialIndex}
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
      />

      {/* Backdrop */}
      {createPortal(
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            backgroundColor: "rgba(15, 23, 42, 0.45)",
            backdropFilter: "blur(4px)",
          }}
          className="flex items-center justify-center p-3 sm:p-4 md:p-6 animate-in fade-in duration-200"
          onClick={onClose}
        >
          {/* Modal Window */}
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-enquiry-title"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl lg:max-w-5xl max-h-[90vh] bg-white rounded-[20px] border border-[#D9DED7] shadow-2xl shadow-slate-900/25 flex flex-col overflow-hidden animate-in zoom-in-95 duration-200"
          >
          {/* 1. STICKY MODAL HEADER */}
          <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md px-5 sm:px-6 py-4 border-b border-[#D9DED7] flex items-center justify-between gap-4 shrink-0">
            <div className="min-w-0 flex-1">
              <h2
                id="modal-enquiry-title"
                className="text-base sm:text-lg font-black text-slate-900 tracking-tight truncate"
              >
                {enquiry?.title || "Enquiry Details"}
              </h2>

              <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500 mt-0.5">
                <span className="font-semibold text-slate-800">
                  {enquiry?.roomNumber ? `Room ${enquiry.roomNumber}` : "Room —"}
                  {enquiry?.bedNumber ? ` · Bed ${enquiry.bedNumber}` : ""}
                </span>
                <span>·</span>
                <span className="truncate">{propertyName}</span>
                {propertyCode && (
                  <span className="text-[11px] font-mono text-slate-400">
                    ({propertyCode})
                  </span>
                )}
              </div>
            </div>

            {/* Badges, Refresh, and Close */}
            <div className="flex items-center flex-wrap gap-2 shrink-0">
              {enquiry && (
                <>
                  <div className="flex items-center gap-1.5">
                    <EnquiryStatusBadge status={enquiry.status} size="sm" />
                    {onOpenChangeStatus && (
                      <button
                        onClick={() => onOpenChangeStatus(enquiry)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold text-[#28513D] bg-[#F5F1E8] hover:bg-[#F3EFEA] border border-[#D9DED7] transition cursor-pointer"
                        title="Change Status in separate modal"
                      >
                        <RotateCcw size={11} />
                        <span>Change Status</span>
                      </button>
                    )}
                  </div>
                  <EnquiryPriorityBadge priority={enquiry.priority} size="sm" />
                  <span className="hidden sm:inline-block">
                    <EnquiryCategoryBadge category={enquiry.category} size="sm" />
                  </span>
                </>
              )}

              <button
                onClick={handleRefresh}
                disabled={isDetailLoading}
                className="p-1.5 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 border border-transparent hover:border-slate-200 transition cursor-pointer disabled:opacity-50"
                title="Refresh enquiry details"
              >
                <RefreshCw
                  size={14}
                  className={isDetailLoading ? "animate-spin text-[#28513D]" : ""}
                />
              </button>

              <button
                onClick={onClose}
                className="p-1.5 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 border border-transparent hover:border-slate-200 transition cursor-pointer"
                title="Close modal (Esc)"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* 2. SCROLLABLE MODAL BODY */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 custom-scrollbar">
            {isDetailLoading && !enquiry ? (
              <div className="flex flex-col items-center justify-center py-20 space-y-3">
                <Loader2 size={32} className="animate-spin text-[#28513D]" />
                <p className="text-xs text-slate-500 font-medium">
                  Loading enquiry details...
                </p>
              </div>
            ) : detailError && !enquiry ? (
              <div className="p-8 text-center text-slate-500">
                <AlertCircle size={32} className="mx-auto text-rose-500 mb-2" />
                <p className="text-sm font-semibold text-slate-900">
                  Unable to load enquiry
                </p>
                <p className="text-xs text-slate-400 mt-1">{detailError}</p>
                <button
                  onClick={handleRefresh}
                  className="mt-4 px-4 py-1.5 rounded-xl text-xs font-bold bg-[#28513D] text-white cursor-pointer"
                >
                  Retry
                </button>
              </div>
            ) : enquiry ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* ======================================================== */}
                {/* LEFT COLUMN: Issue Description, Photos, History (7 cols)  */}
                {/* ======================================================== */}
                <div className="lg:col-span-7 space-y-6">
                  {/* A. Issue Description */}
                  <div className="bg-[#F5F1E8]/60 rounded-3xl border border-[#D9DED7] p-5 shadow-xs space-y-3">
                    <div className="flex items-center justify-between border-b border-[#D9DED7] pb-2.5">
                      <div className="flex items-center gap-2">
                        <FileText size={15} className="text-[#28513D]" />
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                          Issue Description
                        </h3>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        Submitted {formatDate(enquiry.createdAt)}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <h4 className="text-sm font-bold text-slate-900">
                        {enquiry.title}
                      </h4>
                      <p className="text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                        {enquiry.message || "No detailed message provided by the resident."}
                      </p>
                    </div>

                    <div className="pt-1 flex items-center flex-wrap gap-2 text-xs">
                      <EnquiryCategoryBadge category={enquiry.category} size="sm" />
                      <EnquiryPriorityBadge priority={enquiry.priority} size="sm" />
                    </div>
                  </div>

                  {/* B. Attached Photos */}
                  <div className="bg-white rounded-3xl border border-[#D9DED7] p-5 shadow-xs space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                      <div className="flex items-center gap-2">
                        <ImageIcon size={15} className="text-[#28513D]" />
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                          Attached Photos ({attachedImages.length})
                        </h3>
                      </div>
                      {attachedImages.length > 0 && (
                        <span className="text-[11px] text-slate-400">
                          Click to enlarge
                        </span>
                      )}
                    </div>

                    {attachedImages.length > 0 ? (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {attachedImages.map((imgUrl, idx) => (
                          <button
                            key={idx}
                            onClick={() => openLightbox(attachedImages, idx)}
                            className="group relative aspect-4/3 rounded-2xl overflow-hidden border border-slate-200 hover:border-[#28513D] bg-slate-100 transition cursor-pointer shadow-2xs"
                          >
                            <img
                              src={imgUrl}
                              alt={`Evidence ${idx + 1}`}
                              className="w-full h-full object-cover group-hover:scale-105 transition duration-200"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src =
                                  "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=400";
                              }}
                            />
                            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white">
                              <ExternalLink size={16} />
                            </div>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="py-6 text-center text-slate-400 text-xs">
                        <ImageIcon size={24} className="mx-auto text-slate-300 mb-1" />
                        <p className="font-semibold text-slate-500">
                          No photos attached
                        </p>
                      </div>
                    )}
                  </div>

                  {/* C. Response History */}
                  <div className="bg-white rounded-3xl border border-[#D9DED7] p-5 shadow-xs space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                      <div className="flex items-center gap-2">
                        <Clock size={15} className="text-[#28513D]" />
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                          Response History ({responseHistory.length})
                        </h3>
                      </div>
                    </div>

                    {responseHistory.length > 0 ? (
                      <div className="space-y-3">
                        {responseHistory.map((item, idx) => (
                          <div
                            key={item._id || idx}
                            className="p-3.5 rounded-2xl bg-[#F5F1E8]/80 border border-[#D9DED7] text-xs space-y-1.5 shadow-2xs"
                          >
                            <div className="flex items-center justify-between text-[11px] text-slate-500">
                              <span className="font-bold text-slate-800">
                                {item.adminName || item.responderName || "PG Admin Staff"}
                              </span>
                              <span>{formatDate(item.createdAt)}</span>
                            </div>

                            <p className="text-slate-800 text-xs whitespace-pre-wrap leading-relaxed">
                              {item.message}
                            </p>

                            {item.status && (
                              <div className="pt-0.5 flex items-center gap-1.5 text-[10.5px] text-slate-500">
                                <span>Status changed to:</span>
                                <EnquiryStatusBadge status={item.status} size="sm" />
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="py-6 text-center text-slate-400 text-xs">
                        <Clock size={24} className="mx-auto text-slate-300 mb-1" />
                        <p className="font-semibold text-slate-500">
                          No responses recorded yet
                        </p>
                        <p className="text-[11px] mt-0.5">
                          Post an official response using the form on the right.
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* ======================================================== */}
                {/* RIGHT COLUMN: Resident, Status Mgmt, Response Form (5 cols)*/}
                {/* ======================================================== */}
                <div className="lg:col-span-5 space-y-5">
                  {/* Card 1: Resident Information */}
                  <div className="bg-white rounded-3xl border border-[#D9DED7] p-5 shadow-xs space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                        <User size={14} className="text-[#28513D]" />
                        <span>Resident Profile</span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#28513D] bg-[#F5F1E8] px-2 py-0.5 rounded-full border border-[#D9DED7]">
                        <ShieldCheck size={11} />
                        <span>Verified</span>
                      </span>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] text-[#28513D] flex items-center justify-center font-bold text-sm shrink-0">
                        {residentName.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-sm text-slate-900 truncate">
                          {residentName}
                        </p>

                        {residentMobile ? (
                          <div className="flex items-center gap-2 mt-0.5">
                            <a
                              href={`tel:${residentMobile}`}
                              className="inline-flex items-center gap-1 text-xs text-[#28513D] hover:underline font-mono font-medium"
                            >
                              <Phone size={10} />
                              <span>{formatPhoneDisplay(residentMobile)}</span>
                            </a>
                            <button
                              onClick={() => copyMobileToClipboard(formatPhoneDisplay(residentMobile))}
                              className="text-slate-400 hover:text-slate-600 transition p-0.5 cursor-pointer"
                              title="Copy phone"
                            >
                              {copiedPhone ? (
                                <Check size={11} className="text-emerald-600" />
                              ) : (
                                <Copy size={11} />
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">
                            No mobile recorded
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Card 2: Property & Allocation */}
                  <div className="bg-white rounded-3xl border border-[#D9DED7] p-5 shadow-xs space-y-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 border-b border-slate-100 pb-2">
                      <Building2 size={14} className="text-[#28513D]" />
                      <span>Property & Allocation</span>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Property</span>
                        <span className="font-semibold text-slate-800 text-right truncate max-w-[170px]">
                          {propertyName}
                        </span>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-slate-400">Room</span>
                        <span className="font-bold text-slate-900 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-md">
                          {enquiry.roomNumber ? `Room ${enquiry.roomNumber}` : "Unassigned"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Bed</span>
                        <span className="font-bold text-slate-900 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-md">
                          {enquiry.bedNumber ? `Bed ${enquiry.bedNumber}` : "Unassigned"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card 3: Status Summary & Change Action */}
                  <div className="bg-white rounded-3xl border border-[#D9DED7] p-4 shadow-xs flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500 font-medium">Status:</span>
                      <EnquiryStatusBadge status={enquiry.status} size="sm" />
                    </div>
                    {onOpenChangeStatus && (
                      <button
                        onClick={() => onOpenChangeStatus(enquiry)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-[#28513D] bg-[#F5F1E8] hover:bg-[#F3EFEA] border border-[#D9DED7] hover:border-[#28513D]/40 transition cursor-pointer shadow-2xs"
                      >
                        <RotateCcw size={12} />
                        <span>Change Status</span>
                      </button>
                    )}
                  </div>

                  {/* Card 4: Official Admin Response Form */}
                  <div className="bg-white rounded-3xl border border-[#D9DED7] p-5 shadow-xs space-y-3">
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 border-b border-slate-100 pb-2">
                      <Send size={14} className="text-[#28513D]" />
                      <span>Official Admin Response</span>
                    </div>

                    <form onSubmit={handleResponseSubmit} className="space-y-3">
                      <div>
                        <textarea
                          value={responseMessage}
                          onChange={(e) => {
                            setResponseMessage(e.target.value);
                            if (responseFormError) setResponseFormError(null);
                          }}
                          rows={3}
                          placeholder="Write response message to the resident..."
                          className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] transition resize-none"
                        />
                        {responseFormError && (
                          <p className="text-xs text-rose-600 font-semibold mt-1">
                            {responseFormError}
                          </p>
                        )}
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmittingResponse || !responseMessage.trim()}
                        className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold transition shadow-xs cursor-pointer disabled:opacity-50"
                      >
                        {isSubmittingResponse ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <Send size={13} />
                        )}
                        <span>Send Response</span>
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>,
      document.body
    )}
  </>
);
};

export default EnquiryDetailsModal;
