import React, { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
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
import {
  fetchEnquiryDetailThunk,
  respondToEnquiryThunk,
} from "../enquirySlice";
import type {
  EnquiryResponseItem,
} from "../../../types/enquiry.types";
import EnquiryStatusBadge from "../components/EnquiryStatusBadge";
import EnquiryPriorityBadge from "../components/EnquiryPriorityBadge";
import EnquiryCategoryBadge from "../components/EnquiryCategoryBadge";
import EnquiryImageLightbox from "../components/EnquiryImageLightbox";
import EnquiryChangeStatusModal from "../components/EnquiryChangeStatusModal";
import {
  showToastSuccess,
  showToastError,
  showToastInfo,
} from "../../../lib/sweetalert";

export const EnquiryDetailPage: React.FC = () => {
  const { enquiryId } = useParams<{ enquiryId: string }>();
  const navigate = useNavigate();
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

  // Separate Change Status Modal State
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);

  // Lightbox Image Preview State
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxImages, setLightboxImages] = useState<string[]>([]);
  const [lightboxInitialIndex, setLightboxInitialIndex] = useState(0);

  // Load Enquiry Detail on mount or when enquiryId changes
  const loadDetail = useCallback(() => {
    if (enquiryId) {
      dispatch(fetchEnquiryDetailThunk(enquiryId));
    }
  }, [dispatch, enquiryId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    if (enquiry) {
      setResponseFormError(null);
    }
  }, [enquiry?._id]);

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

  // Extract resident details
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
      return `Resident (${enquiry.userId.mobile})`;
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
      loadDetail();
    } else {
      showToastError((result.payload as string) || "Failed to post response");
    }
  };

  // Attached images
  const attachedImages = (enquiry?.images ||
    enquiry?.photos ||
    enquiry?.attachments ||
    []) as string[];

  // Response History
  const responseHistory = (enquiry?.responseHistory ||
    enquiry?.responses ||
    []) as EnquiryResponseItem[];

  // 1. Loading Skeleton State
  if (isDetailLoading && !enquiry) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto min-h-screen">
        {/* Header Skeleton */}
        <div className="space-y-3 pb-4 border-b border-[#E8E0D8]">
          <div className="h-6 w-36 bg-slate-100 rounded-xl animate-pulse" />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="h-7 w-64 sm:w-96 bg-slate-100 rounded-xl animate-pulse" />
              <div className="h-4 w-48 bg-slate-100 rounded-md animate-pulse" />
            </div>
            <div className="flex items-center gap-2">
              <div className="h-7 w-20 bg-slate-100 rounded-full animate-pulse" />
              <div className="h-7 w-24 bg-slate-100 rounded-full animate-pulse" />
            </div>
          </div>
        </div>

        {/* 2-Column Grid Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="h-48 bg-slate-100 rounded-3xl animate-pulse" />
            <div className="h-48 bg-slate-100 rounded-3xl animate-pulse" />
            <div className="h-40 bg-slate-100 rounded-3xl animate-pulse" />
          </div>
          <div className="space-y-5">
            <div className="h-44 bg-slate-100 rounded-3xl animate-pulse" />
            <div className="h-40 bg-slate-100 rounded-3xl animate-pulse" />
            <div className="h-52 bg-slate-100 rounded-3xl animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  // 2. Error / Not Found State
  if (!enquiry || detailError) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto min-h-screen">
        <button
          onClick={() => navigate("/enquiries")}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold bg-white hover:bg-slate-50 text-slate-700 border border-[#E8E0D8] transition cursor-pointer mb-6"
        >
          <ArrowLeft size={14} />
          <span>Back to Enquiries</span>
        </button>

        <div className="bg-white rounded-3xl border border-[#E8E0D8] p-10 sm:p-14 text-center shadow-xs">
          <div className="w-14 h-14 rounded-3xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto mb-4">
            <AlertCircle size={28} />
          </div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            Enquiry not found
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto leading-relaxed">
            {detailError || "The requested enquiry does not exist or you may not have access to it."}
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <button
              onClick={loadDetail}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
            >
              Retry
            </button>
            <button
              onClick={() => navigate("/enquiries")}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[#285F49] hover:bg-[#1f4b39] text-white transition shadow-xs cursor-pointer"
            >
              Back to Enquiries
            </button>
          </div>
        </div>
      </div>
    );
  }

  const residentName = getResidentName();
  const residentMobile = getResidentMobile();
  const propertyName = getPropertyName();
  const propertyCode = getPropertyCode();

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto min-h-screen">
      {/* Lightbox for attached photos */}
      <EnquiryImageLightbox
        images={lightboxImages}
        initialIndex={lightboxInitialIndex}
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
      />

      {/* 1. COMPACT PAGE HEADER */}
      <div className="space-y-3 pb-3 border-b border-[#E8E0D8]">
        {/* Back Link */}
        <div>
          <button
            onClick={() => navigate("/enquiries")}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 hover:text-[#285F49] bg-white hover:bg-[#FAF7F2] border border-[#E8E0D8] transition shadow-2xs cursor-pointer"
          >
            <ArrowLeft size={14} />
            <span>Back to Enquiries</span>
          </button>
        </div>

        {/* Title, Room/Bed Reference, and Badges */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight truncate">
              {enquiry.title}
            </h1>

            <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500 mt-1">
              <span className="font-semibold text-slate-800">
                {enquiry.roomNumber ? `Room ${enquiry.roomNumber}` : "Room —"}
                {enquiry.bedNumber ? ` · Bed ${enquiry.bedNumber}` : ""}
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

          {/* Badges & Refresh */}
          <div className="flex items-center flex-wrap gap-2 shrink-0">
            <div className="flex items-center gap-1.5">
              <EnquiryStatusBadge status={enquiry.status} size="md" />
              <button
                onClick={() => setIsStatusModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-[#285F49] bg-white hover:bg-[#FAF7F2] border border-[#E8E0D8] hover:border-[#285F49]/40 transition cursor-pointer shadow-2xs"
                title="Change status in separate modal"
              >
                <RotateCcw size={12} />
                <span>Change Status</span>
              </button>
            </div>
            <EnquiryPriorityBadge priority={enquiry.priority} size="md" />
            <EnquiryCategoryBadge category={enquiry.category} size="md" />

            <button
              onClick={loadDetail}
              disabled={isDetailLoading}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-[#FAF7F2] border border-[#E8E0D8] bg-white transition cursor-pointer disabled:opacity-50"
              title="Refresh enquiry details"
            >
              <RefreshCw
                size={14}
                className={isDetailLoading ? "animate-spin text-[#285F49]" : ""}
              />
            </button>
          </div>
        </div>
      </div>

      {/* 2. RESPONSIVE TWO-COLUMN WORKSPACE */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* ======================================================== */}
        {/* LEFT / MAIN CONTENT COLUMN (lg:col-span-2)               */}
        {/* ======================================================== */}
        <div className="lg:col-span-2 space-y-6">
          {/* A. Issue Description */}
          <div className="bg-white rounded-3xl border border-[#E8E0D8] p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <FileText size={16} className="text-[#285F49]" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
                  Issue Description
                </h2>
              </div>
              <span className="text-xs text-slate-400">
                Submitted {formatDate(enquiry.createdAt)}
              </span>
            </div>

            <div className="space-y-2">
              <h3 className="text-base font-bold text-slate-900">
                {enquiry.title}
              </h3>
              <p className="text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                {enquiry.message || "No detailed message provided by the resident."}
              </p>
            </div>

            <div className="pt-2 flex items-center flex-wrap gap-2 text-xs text-slate-500">
              <span className="text-slate-400">Classification:</span>
              <EnquiryCategoryBadge category={enquiry.category} size="sm" />
              <EnquiryPriorityBadge priority={enquiry.priority} size="sm" />
            </div>
          </div>

          {/* B. Attached Photos */}
          <div className="bg-white rounded-3xl border border-[#E8E0D8] p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <ImageIcon size={16} className="text-[#285F49]" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
                  Attached Photos ({attachedImages.length})
                </h2>
              </div>
              {attachedImages.length > 0 && (
                <span className="text-xs text-slate-400">
                  Click to view full image
                </span>
              )}
            </div>

            {attachedImages.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                {attachedImages.map((imgUrl, idx) => (
                  <button
                    key={idx}
                    onClick={() => openLightbox(attachedImages, idx)}
                    className="group relative aspect-4/3 rounded-2xl overflow-hidden border border-slate-200 hover:border-[#285F49] bg-slate-100 transition cursor-pointer shadow-2xs"
                  >
                    <img
                      src={imgUrl}
                      alt={`Attachment ${idx + 1}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-200"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=400";
                      }}
                    />
                    <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white">
                      <ExternalLink size={18} />
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-slate-400 text-xs">
                <ImageIcon size={28} className="mx-auto text-slate-300 mb-2" />
                <p className="font-semibold text-slate-600">
                  No photos attached
                </p>
                <p className="mt-0.5">
                  The resident did not include any photo attachments with this enquiry.
                </p>
              </div>
            )}
          </div>

          {/* C. Response History */}
          <div className="bg-white rounded-3xl border border-[#E8E0D8] p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Clock size={16} className="text-[#285F49]" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
                  Response History ({responseHistory.length})
                </h2>
              </div>
            </div>

            {responseHistory.length > 0 ? (
              <div className="space-y-3.5">
                {responseHistory.map((item, idx) => (
                  <div
                    key={item._id || idx}
                    className="p-4 rounded-2xl bg-[#FAF7F2]/70 border border-[#E8E0D8] text-xs space-y-2 shadow-2xs"
                  >
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-800 text-xs">
                          {item.adminName || item.responderName || "PG Admin Staff"}
                        </span>
                        {item.adminRole && (
                          <span className="px-1.5 py-0.2 rounded bg-white text-[10px] font-semibold text-slate-600 border border-[#E8E0D8]">
                            {item.adminRole}
                          </span>
                        )}
                      </div>
                      <span>{formatDate(item.createdAt)}</span>
                    </div>

                    <p className="text-slate-800 text-xs sm:text-sm whitespace-pre-wrap leading-relaxed">
                      {item.message}
                    </p>

                    {item.status && (
                      <div className="pt-1 flex items-center gap-1.5 text-[11px] text-slate-500">
                        <span>Status set to:</span>
                        <EnquiryStatusBadge status={item.status} size="sm" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-slate-400 text-xs">
                <Clock size={28} className="mx-auto text-slate-300 mb-2" />
                <p className="font-semibold text-slate-600">
                  No responses recorded yet
                </p>
                <p className="mt-0.5">
                  Use the official response form below to communicate with the resident.
                </p>
              </div>
            )}
          </div>

          {/* D. Official Admin Response */}
          <div className="bg-white rounded-3xl border border-[#E8E0D8] p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Send size={16} className="text-[#285F49]" />
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
                  Official Admin Response
                </h2>
              </div>
            </div>

            <form onSubmit={handleResponseSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Response Message to Resident
                </label>
                <textarea
                  value={responseMessage}
                  onChange={(e) => {
                    setResponseMessage(e.target.value);
                    if (responseFormError) setResponseFormError(null);
                  }}
                  rows={4}
                  placeholder="Type your official response to the resident regarding investigation, repairs, or updates..."
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#285F49]/20 focus:border-[#285F49] transition resize-none"
                />
                {responseFormError && (
                  <p className="text-xs text-rose-600 font-semibold mt-1">
                    {responseFormError}
                  </p>
                )}
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={isSubmittingResponse || !responseMessage.trim()}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#285F49] hover:bg-[#1f4b39] text-white text-xs font-bold transition shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingResponse ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Send size={14} />
                  )}
                  <span>Send Response</span>
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* ======================================================== */}
        {/* RIGHT / SECONDARY INFORMATION COLUMN (lg:col-span-1)     */}
        {/* ======================================================== */}
        <div className="space-y-5">
          {/* Card 1: Resident Profile */}
          <div className="bg-white rounded-3xl border border-[#E8E0D8] p-5 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                <User size={14} className="text-[#285F49]" />
                <span>Resident Profile</span>
              </div>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#285F49] bg-[#FAF7F2] px-2 py-0.5 rounded-full border border-[#E8E0D8]">
                <ShieldCheck size={11} />
                <span>Verified Resident</span>
              </span>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#FAF7F2] border border-[#E8E0D8] text-[#285F49] flex items-center justify-center font-bold text-base shrink-0">
                {residentName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-sm text-slate-900 truncate">
                  {residentName}
                </p>

                {residentMobile ? (
                  <div className="flex items-center gap-2 mt-1">
                    <a
                      href={`tel:${residentMobile}`}
                      className="inline-flex items-center gap-1 text-xs text-[#285F49] hover:underline font-mono font-medium"
                    >
                      <Phone size={11} />
                      <span>{residentMobile}</span>
                    </a>
                    <button
                      onClick={() => copyMobileToClipboard(residentMobile)}
                      className="text-slate-400 hover:text-slate-600 transition p-0.5 cursor-pointer"
                      title="Copy phone"
                    >
                      {copiedPhone ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                    </button>
                  </div>
                ) : (
                  <span className="text-xs text-slate-400 mt-1 block">
                    No phone recorded
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Card 2: Property & Allocation */}
          <div className="bg-white rounded-3xl border border-[#E8E0D8] p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 border-b border-slate-100 pb-2.5">
              <Building2 size={14} className="text-[#285F49]" />
              <span>Property & Allocation</span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Property</span>
                <span className="font-semibold text-slate-800 text-right truncate max-w-[180px]">
                  {propertyName}
                </span>
              </div>

              {((enquiry as any).buildingName || (enquiry as any).building?.name) && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Building</span>
                  <span className="font-semibold text-slate-800">
                    {(enquiry as any).buildingName || (enquiry as any).building?.name}
                  </span>
                </div>
              )}

              {((enquiry as any).floorName || (enquiry as any).floorNumber) && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Floor</span>
                  <span className="font-semibold text-slate-800">
                    {(enquiry as any).floorName || `Floor ${(enquiry as any).floorNumber}`}
                  </span>
                </div>
              )}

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

          {/* Card 3: Enquiry Management Overview */}
          <div className="bg-white rounded-3xl border border-[#E8E0D8] p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                <RotateCcw size={14} className="text-[#285F49]" />
                <span>Status & Overview</span>
              </div>
              <button
                onClick={() => setIsStatusModalOpen(true)}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-xl text-xs font-bold text-[#285F49] bg-[#FAF7F2] hover:bg-[#F3EFEA] border border-[#E8E0D8] transition cursor-pointer shadow-2xs"
              >
                <RotateCcw size={11} />
                <span>Change Status</span>
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Current Status</span>
                <EnquiryStatusBadge status={enquiry.status} size="sm" />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-400">Priority</span>
                <EnquiryPriorityBadge priority={enquiry.priority} size="sm" />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-400">Category</span>
                <EnquiryCategoryBadge category={enquiry.category} size="sm" />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-400">Submitted</span>
                <span className="text-slate-700 font-medium">
                  {formatDate(enquiry.createdAt)}
                </span>
              </div>

              {enquiry.resolvedAt && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Resolved At</span>
                  <span className="text-emerald-700 font-medium">
                    {formatDate(enquiry.resolvedAt)}
                  </span>
                </div>
              )}

              {enquiry.closedAt && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Closed At</span>
                  <span className="text-slate-600 font-medium">
                    {formatDate(enquiry.closedAt)}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Dedicated Change Status Modal */}
      <EnquiryChangeStatusModal
        isOpen={isStatusModalOpen}
        enquiry={enquiry}
        onClose={() => setIsStatusModalOpen(false)}
        onStatusUpdated={loadDetail}
      />
    </div>
  );
};

export default EnquiryDetailPage;
