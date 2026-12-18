import React, { useState, useEffect } from "react";
import {
  X,
  Phone,
  Building2,
  Clock,
  Send,
  MessageSquare,
  AlertCircle,
  ExternalLink,
  Loader2,
  RefreshCw,
  Info,
} from "lucide-react";
import type {
  Enquiry,
  EnquiryStatus,
  EnquiryResponseItem,
} from "../../../types/enquiry.types";
import { EnquiryStatusBadge } from "./EnquiryStatusBadge";
import { EnquiryPriorityBadge } from "./EnquiryPriorityBadge";
import { EnquiryCategoryBadge } from "./EnquiryCategoryBadge";
import { EnquiryImageLightbox } from "./EnquiryImageLightbox";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";
import {
  showToastSuccess,
  showConfirmDialog,
} from "../../../lib/sweetalert";

interface EnquiryDetailDrawerProps {
  enquiryId: string | null;
  enquiry: Enquiry | null;
  isOpen: boolean;
  isLoading: boolean;
  isSubmittingResponse: boolean;
  isUpdatingStatus: boolean;
  onClose: () => void;
  onRefreshDetail: (id: string) => void;
  onSubmitResponse: (
    enquiryId: string,
    payload: { message: string; status?: EnquiryStatus },
  ) => Promise<boolean>;
  onUpdateStatus: (
    enquiryId: string,
    payload: { status: EnquiryStatus; message?: string },
  ) => Promise<boolean>;
}

export const EnquiryDetailDrawer: React.FC<EnquiryDetailDrawerProps> = ({
  enquiryId,
  enquiry,
  isOpen,
  isLoading,
  isSubmittingResponse,
  isUpdatingStatus,
  onClose,
  onRefreshDetail,
  onSubmitResponse,
  onUpdateStatus,
}) => {
  // Official Response Form State
  const [responseMessage, setResponseMessage] = useState("");
  const [responseStatus, setResponseStatus] = useState<EnquiryStatus>("IN_PROGRESS");
  const [formValidationError, setFormValidationError] = useState<string | null>(null);

  // Quick Status Transition Dialog State
  const [selectedQuickStatus, setSelectedQuickStatus] = useState<EnquiryStatus | "">("");
  const [quickStatusMessage, setQuickStatusMessage] = useState("");
  const [showStatusConfirmBox, setShowStatusConfirmBox] = useState(false);

  // Lightbox Image Preview State
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxInitialIndex, setLightboxInitialIndex] = useState(0);

  // Active Tab: Details & Responses vs Timeline
  const [activeTab, setActiveTab] = useState<"overview" | "history">("overview");

  // Reset or configure default status when enquiry changes
  useEffect(() => {
    if (enquiry) {
      if (enquiry.status === "OPEN") {
        setResponseStatus("IN_PROGRESS");
      } else if (enquiry.status === "IN_PROGRESS") {
        setResponseStatus("RESOLVED");
      } else {
        setResponseStatus(enquiry.status);
      }
      setSelectedQuickStatus("");
      setQuickStatusMessage("");
      setShowStatusConfirmBox(false);
      setFormValidationError(null);
    }
  }, [enquiry?._id, enquiry?.status]);

  if (!isOpen) return null;

  // Extract images safely
  const attachedImages =
    (enquiry?.images || enquiry?.photos || enquiry?.attachments || []) as string[];

  // Extract response history safely
  const responseHistory: EnquiryResponseItem[] =
    (enquiry?.responseHistory || enquiry?.responses || []) as EnquiryResponseItem[];

  // Helper to extract resident details
  const getResidentName = (): string => {
    if (enquiry?.residentName && enquiry.residentName.trim()) {
      return enquiry.residentName;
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
    if (enquiry?.mobileNumber) return enquiry.mobileNumber;
    if (typeof enquiry?.userId === "object" && enquiry.userId?.mobile) {
      return enquiry.userId.mobile;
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

  // Handle Official Response Form Submit
  const handleResponseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enquiryId) return;

    const trimmed = responseMessage.trim();
    if (!trimmed) {
      setFormValidationError("Please enter a response message before submitting.");
      return;
    }

    setFormValidationError(null);

    const success = await onSubmitResponse(enquiryId, {
      message: trimmed,
      status: responseStatus,
    });

    if (success) {
      setResponseMessage("");
      showToastSuccess("Response posted successfully");
    }
  };

  // Handle Quick Status Change
  const handleApplyStatusChange = async (targetStatus: EnquiryStatus) => {
    if (!enquiryId || !enquiry) return;

    if (targetStatus === enquiry.status) return;

    // For significant status updates (RESOLVED or CLOSED), ask for confirmation
    if (targetStatus === "RESOLVED" || targetStatus === "CLOSED") {
      const confirmed = await showConfirmDialog({
        title: `Mark enquiry as ${targetStatus.toLowerCase()}?`,
        text: `This will update the ticket lifecycle status for the resident and staff.`,
        confirmButtonText: `Yes, mark as ${targetStatus.toLowerCase()}`,
        isDestructive: targetStatus === "CLOSED",
      });

      if (!confirmed) return;
    }

    const success = await onUpdateStatus(enquiryId, {
      status: targetStatus,
      message: quickStatusMessage.trim() || undefined,
    });

    if (success) {
      setShowStatusConfirmBox(false);
      setQuickStatusMessage("");
      showToastSuccess(`Enquiry status updated to ${targetStatus}`);
    }
  };

  // Status transitions available based on current status
  const getAvailableStatusTransitions = (): EnquiryStatus[] => {
    const current = enquiry?.status;
    switch (current) {
      case "OPEN":
        return ["IN_PROGRESS", "RESOLVED", "CLOSED"];
      case "IN_PROGRESS":
        return ["RESOLVED", "CLOSED", "OPEN"];
      case "RESOLVED":
        return ["CLOSED", "IN_PROGRESS", "OPEN"];
      case "CLOSED":
        return ["OPEN", "IN_PROGRESS"];
      default:
        return ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"];
    }
  };

  const residentName = getResidentName();
  const residentMobile = getResidentMobile();
  const propertyName = getPropertyName();
  const propertyCode = getPropertyCode();

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over Drawer Panel */}
      <div className="fixed inset-y-0 right-0 z-50 w-full max-w-2xl bg-white shadow-2xl border-l border-[#D9DED7] flex flex-col overflow-hidden animate-slideLeft">
        {/* Top Drawer Header */}
        <div className="p-4 sm:p-5 border-b border-[#D9DED7] bg-[#F5F1E8]/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white border border-[#D9DED7] text-[#28513D] flex items-center justify-center font-bold shadow-2xs shrink-0">
              <MessageSquare size={18} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-mono font-bold text-slate-400">
                  #{enquiry?._id.slice(-6).toUpperCase() || "TICKET"}
                </span>
                {enquiry && (
                  <>
                    <EnquiryStatusBadge status={enquiry.status} size="sm" />
                    <EnquiryPriorityBadge priority={enquiry.priority} size="sm" />
                  </>
                )}
              </div>
              <h2 className="text-base font-bold text-slate-900 truncate mt-0.5">
                {enquiry?.title || "Enquiry Details"}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {enquiryId && (
              <button
                onClick={() => onRefreshDetail(enquiryId)}
                disabled={isLoading}
                className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-white border border-transparent hover:border-[#D9DED7] transition cursor-pointer"
                title="Refresh enquiry details"
              >
                <RefreshCw size={16} className={isLoading ? "animate-spin text-[#28513D]" : ""} />
              </button>
            )}

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-white border border-transparent hover:border-[#D9DED7] transition cursor-pointer"
              aria-label="Close details"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-[#D9DED7] bg-white px-5 shrink-0">
          <button
            onClick={() => setActiveTab("overview")}
            className={`py-3 text-xs font-bold border-b-2 transition flex items-center gap-1.5 cursor-pointer mr-6 ${
              activeTab === "overview"
                ? "border-[#28513D] text-[#28513D]"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Info size={14} />
            <span>Overview & Details</span>
          </button>
          <button
            onClick={() => setActiveTab("history")}
            className={`py-3 text-xs font-bold border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === "history"
                ? "border-[#28513D] text-[#28513D]"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Clock size={14} />
            <span>Response History</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                activeTab === "history"
                  ? "bg-[#28513D] text-white"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {responseHistory.length}
            </span>
          </button>
        </div>

        {/* Drawer Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6 custom-scrollbar">
          {isLoading && !enquiry ? (
            <div className="flex flex-col items-center justify-center py-20 space-y-3">
              <Loader2 size={32} className="animate-spin text-[#28513D]" />
              <p className="text-xs text-slate-500">Loading enquiry details...</p>
            </div>
          ) : !enquiry ? (
            <div className="p-8 text-center text-slate-500">
              <AlertCircle size={32} className="mx-auto text-amber-500 mb-2" />
              <p className="text-sm font-semibold">Unable to load enquiry details</p>
              <p className="text-xs text-slate-400 mt-1">Please try closing and reopening this ticket.</p>
            </div>
          ) : (
            <>
              {activeTab === "overview" ? (
                <>
                  {/* Section 1: Resident & Room Info Card */}
                  <div className="bg-[#F5F1E8] p-4 rounded-3xl border border-[#D9DED7] space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Resident Profile & Allocation
                      </span>
                      <span className="text-[10.5px] font-semibold text-[#28513D] bg-white px-2 py-0.5 rounded-full border border-[#D9DED7]">
                        Verified Resident
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      {/* Name & Contact */}
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-white border border-[#D9DED7] text-[#28513D] flex items-center justify-center font-bold text-sm shrink-0">
                          {residentName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-sm text-slate-900 truncate">
                            {residentName}
                          </p>
                          {residentMobile ? (
                            <a
                              href={`tel:${residentMobile}`}
                              className="inline-flex items-center gap-1 text-xs text-[#28513D] hover:underline font-medium mt-0.5"
                            >
                              <Phone size={11} />
                              <span>{formatPhoneDisplay(residentMobile)}</span>
                            </a>
                          ) : (
                            <span className="text-xs text-slate-400">No mobile provided</span>
                          )}
                        </div>
                      </div>

                      {/* Property & Room Details */}
                      <div className="space-y-1 text-xs text-slate-700 sm:border-l sm:border-[#D9DED7] sm:pl-4">
                        <div className="flex items-center gap-1.5">
                          <Building2 size={13} className="text-[#28513D] shrink-0" />
                          <span className="font-semibold text-slate-900 truncate">
                            {propertyName}
                          </span>
                          {propertyCode && (
                            <span className="text-[10px] text-slate-400 font-mono">
                              ({propertyCode})
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 text-slate-600 mt-1">
                          <span className="px-2 py-0.5 rounded-md bg-white border border-[#D9DED7] font-semibold text-slate-800">
                            Room {enquiry.roomNumber || "—"}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-white border border-[#D9DED7] font-semibold text-slate-800">
                            Bed {enquiry.bedNumber || "—"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Enquiry Details */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Enquiry Description
                      </span>
                      <div className="flex items-center gap-2">
                        <EnquiryCategoryBadge category={enquiry.category} size="sm" />
                        <span className="text-[11px] text-slate-400">
                          Submitted {formatDate(enquiry.createdAt)}
                        </span>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-white border border-slate-200 text-xs sm:text-sm text-slate-800 leading-relaxed space-y-2">
                      <p className="font-bold text-slate-900 text-sm">{enquiry.title}</p>
                      <p className="text-slate-700 whitespace-pre-wrap">{enquiry.message || "No description provided."}</p>
                    </div>
                  </div>

                  {/* Section 3: Attached Photos & Evidence */}
                  {attachedImages.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Attached Photos ({attachedImages.length})
                        </span>
                        <span className="text-[11px] text-slate-400">Click to enlarge</span>
                      </div>

                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                        {attachedImages.map((img, idx) => (
                          <div
                            key={idx}
                            onClick={() => {
                              setLightboxInitialIndex(idx);
                              setLightboxOpen(true);
                            }}
                            className="group relative aspect-square rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 hover:border-[#28513D] transition shadow-2xs cursor-pointer"
                          >
                            <img
                              src={img}
                              alt={`Attachment ${idx + 1}`}
                              className="w-full h-full object-cover group-hover:scale-105 transition duration-200"
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = "none";
                              }}
                            />
                            <div className="absolute inset-0 bg-slate-900/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white">
                              <ExternalLink size={16} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Section 4: Lifecycle Status Management */}
                  <div className="bg-slate-50 p-4 rounded-3xl border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        Ticket Lifecycle Status
                      </span>
                      <EnquiryStatusBadge status={enquiry.status} size="sm" />
                    </div>

                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs text-slate-500 font-medium mr-1">
                          Transition to:
                        </span>
                        {getAvailableStatusTransitions().map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => {
                              setSelectedQuickStatus(st);
                              setShowStatusConfirmBox(true);
                            }}
                            disabled={isUpdatingStatus}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer disabled:opacity-50 ${
                              selectedQuickStatus === st && showStatusConfirmBox
                                ? "bg-[#28513D] text-white border-[#28513D] shadow-xs"
                                : "border-slate-300 bg-white hover:bg-[#F5F1E8] hover:text-[#28513D] hover:border-[#28513D]/40 text-slate-700"
                            }`}
                          >
                            {st.replace("_", " ")}
                          </button>
                        ))}
                      </div>

                      {showStatusConfirmBox && selectedQuickStatus && (
                        <div className="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-2.5 animate-fadeIn">
                          <p className="text-xs font-semibold text-slate-800">
                            Add an optional status note for {selectedQuickStatus.replace("_", " ")}:
                          </p>
                          <input
                            type="text"
                            value={quickStatusMessage}
                            onChange={(e) => setQuickStatusMessage(e.target.value)}
                            placeholder={`e.g. Issue verified and resolved by maintenance team...`}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D]"
                          />
                          <div className="flex items-center justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                setShowStatusConfirmBox(false);
                                setSelectedQuickStatus("");
                                setQuickStatusMessage("");
                              }}
                              className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-800 cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleApplyStatusChange(selectedQuickStatus as EnquiryStatus)}
                              disabled={isUpdatingStatus}
                              className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#28513D] text-white hover:brightness-110 disabled:opacity-50 cursor-pointer shadow-xs"
                            >
                              {isUpdatingStatus ? (
                                <span className="inline-flex items-center gap-1.5">
                                  <Loader2 size={12} className="animate-spin" /> Updating...
                                </span>
                              ) : (
                                `Confirm ${selectedQuickStatus.replace("_", " ")}`
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Section 5: Official Response Form */}
                  <form
                    onSubmit={handleResponseSubmit}
                    className="bg-white p-5 rounded-3xl border border-[#D9DED7] shadow-sm space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-[#28513D]/10 text-[#28513D] flex items-center justify-center">
                          <Send size={14} />
                        </div>
                        <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                          Post Official Admin Response
                        </h4>
                      </div>
                      <span className="text-[11px] text-slate-400">Notifies resident</span>
                    </div>

                    {/* Textarea */}
                    <div className="space-y-1.5">
                      <textarea
                        rows={3}
                        value={responseMessage}
                        onChange={(e) => {
                          setResponseMessage(e.target.value);
                          if (formValidationError) setFormValidationError(null);
                        }}
                        placeholder="Write a clear, professional response for the resident..."
                        className={`w-full p-3.5 bg-slate-50 border rounded-2xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] transition resize-y ${
                          formValidationError ? "border-rose-400 bg-rose-50/20" : "border-slate-200"
                        }`}
                      />
                      {formValidationError && (
                        <p className="text-[11px] text-rose-600 font-medium">
                          {formValidationError}
                        </p>
                      )}
                    </div>

                    {/* Bottom controls: Status Selector & Submit */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500 font-semibold whitespace-nowrap">
                          Set status to:
                        </span>
                        <select
                          value={responseStatus}
                          onChange={(e) => setResponseStatus(e.target.value as EnquiryStatus)}
                          className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#28513D] cursor-pointer"
                        >
                          <option value="IN_PROGRESS">In Progress</option>
                          <option value="RESOLVED">Resolved</option>
                          <option value="CLOSED">Closed</option>
                        </select>
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmittingResponse || !responseMessage.trim()}
                        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs bg-[#28513D] text-white hover:brightness-110 disabled:opacity-50 disabled:pointer-events-none shadow-xs transition cursor-pointer"
                      >
                        {isSubmittingResponse ? (
                          <>
                            <Loader2 size={14} className="animate-spin" />
                            <span>Sending...</span>
                          </>
                        ) : (
                          <>
                            <Send size={13} />
                            <span>Send Official Response</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </>
              ) : (
                /* Tab 2: Response History Timeline */
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Response Timeline
                    </span>
                    <span className="text-xs text-slate-400">
                      {responseHistory.length} recorded update{responseHistory.length === 1 ? "" : "s"}
                    </span>
                  </div>

                  {responseHistory.length === 0 ? (
                    <div className="bg-slate-50 p-8 rounded-3xl border border-slate-200 text-center space-y-2">
                      <Clock size={28} className="mx-auto text-slate-400" />
                      <p className="text-xs font-semibold text-slate-700">No responses recorded yet</p>
                      <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                        Use the response form on the Overview tab to send your first message to the resident.
                      </p>
                    </div>
                  ) : (
                    <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                      {responseHistory.map((item, idx) => {
                        const responderName =
                          item.responderName ||
                          (typeof item.adminId === "object" ? item.adminId?.name : null) ||
                          "Property Admin";

                        return (
                          <div key={item._id || idx} className="relative group">
                            {/* Timeline bullet dot */}
                            <div className="absolute -left-6 top-1.5 w-3 h-3 rounded-full bg-white border-2 border-[#28513D] shadow-2xs group-hover:scale-125 transition" />

                            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-2">
                              <div className="flex items-center justify-between gap-2 flex-wrap">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-bold text-slate-900">
                                    {responderName}
                                  </span>
                                  {item.status && (
                                    <EnquiryStatusBadge status={item.status} size="sm" />
                                  )}
                                </div>
                                <span className="text-[10px] text-slate-400">
                                  {formatDate(item.createdAt)}
                                </span>
                              </div>

                              <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                                {item.message}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Bottom Drawer Footer */}
        <div className="p-4 border-t border-[#D9DED7] bg-white flex items-center justify-between shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
          >
            Close
          </button>

          <span className="text-[11px] text-slate-400">
            Tenant: Residoz Secure Cloud
          </span>
        </div>
      </div>

      {/* Lightbox for Previewing Attached Images */}
      <EnquiryImageLightbox
        images={attachedImages}
        initialIndex={lightboxInitialIndex}
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
      />
    </>
  );
};

export default EnquiryDetailDrawer;
