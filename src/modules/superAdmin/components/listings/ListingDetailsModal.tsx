import React, { useState } from "react";
import {
  Building2,
  MapPin,
  User,
  CheckCircle2,
  XCircle,
  Edit,
  Link2,
  AlertTriangle,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  X,
  ExternalLink,
  ShieldCheck,
  Copy,
  Check,
  Sparkles,
  Info,
  RefreshCw,
} from "lucide-react";
import { Modal } from "../../../../components/common/Modal";
import { WhatsAppIcon } from "../../../../components/common/WhatsAppIcon";
import type { Listing } from "../../../../types/listing.types";
import {
  useGetListingByIdQuery,
} from "../../../../Redux/services/residozApi";
import { ListingStatusBadge, PGTypeBadge } from "./ListingStatusBadge";
import { ListingWhatsAppModal } from "./ListingWhatsAppModal";
import { useListingWhatsAppActions } from "./useListingWhatsAppActions";

interface ListingDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  listingId: string | null;
  onEdit: (listing: Listing) => void;
  onReject: (listing: Listing) => void;
  onClaim: (listing: Listing) => void;
  onCompare: (listing: Listing) => void;
  onStatusUpdated?: () => void;
}

export const ListingDetailsModal: React.FC<ListingDetailsModalProps> = ({
  isOpen,
  onClose,
  listingId,
  onEdit,
  onReject,
  onClaim,
  onCompare,
  onStatusUpdated,
}) => {
  const { data: responseData, isLoading, refetch } = useGetListingByIdQuery(
    listingId || "",
    { skip: !isOpen || !listingId }
  );

  const {
    isApproving,
    notifyingListingId,
    whatsAppPromptState,
    closeWhatsAppPrompt,
    approveWithWhatsAppPrompt,
    notifyOwnerOnWhatsApp,
  } = useListingWhatsAppActions();

  // Lightbox / photo viewer state
  const [activePhotoIdx, setActivePhotoIdx] = useState<number>(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState<boolean>(false);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2000);
  };

  if (!isOpen || !listingId) return null;

  const listing: Listing | null =
    responseData?.data || (responseData as any) || null;

  const listingTitle = listing?.pgName || listing?.name || "PG Listing Details";
  const listingMobile =
    listing?.mobileNumber ||
    listing?.mobile ||
    listing?.phone ||
    listing?.contact?.phone ||
    "";
  const listingOwner = listing?.ownerName || listing?.contact?.name || "—";
  const listingEmail = listing?.email || listing?.contact?.email || "";
  const listingCity = listing?.city || listing?.address?.city || listing?.location || "—";
  const listingStreet =
    listing?.address?.street || listing?.address?.fullAddress || listing?.location || "";
  const listingState = listing?.address?.state || "";
  const listingZip = listing?.address?.zipCode || "";
  const listingLandmark = listing?.address?.landmark || "";

  const photos = listing?.photos || listing?.images || [];
  const roomOptions =
    listing?.roomSharingOptions || listing?.sharingOptions || [];
  const amenities = listing?.amenities || [];
  const rules = listing?.rules || [];
  const rentVal =
    listing?.startingRent ||
    listing?.rent ||
    listing?.minRent ||
    listing?.rentRange?.min;

  // Duplicate match
  const match =
    listing?.matchingAdmin ||
    listing?.matchedAdmin ||
    listing?.matchingRegisteredAdmin ||
    listing?.pgAdminMatch;

  const isApproved =
    listing?.status === "APPROVED" || listing?.status === "CLAIMED";
  const isRejected = listing?.status === "REJECTED";

  const handleApprove = async () => {
    if (!listing) return;
    await approveWithWhatsAppPrompt({
      listingId,
      listingTitle,
      confirmText: `Are you sure you want to approve "${listingTitle}"? It will become visible on the public Residoz portal.`,
      onApproved: () => {
        refetch();
        onStatusUpdated?.();
      },
    });
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        preventClose={whatsAppPromptState.isOpen}
        maxWidth="max-w-4xl"
        title={
          <div className="flex items-center gap-3 text-[#17251D]">
            <div className="w-9 h-9 rounded-2xl bg-[#28513D]/10 text-[#28513D] flex items-center justify-center border border-[#28513D]/20 shrink-0">
              <Building2 size={20} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-[#17251D] truncate">
                  {listingTitle}
                </h3>
                {listing && <ListingStatusBadge status={listing.status} size="sm" />}
                {listing && <PGTypeBadge pgType={listing.pgType} size="sm" />}
              </div>
              <p className="text-xs text-slate-500 font-normal truncate">
                {listingCity} {listingStreet ? `• ${listingStreet}` : ""}
              </p>
            </div>
          </div>
        }
      >
        {isLoading ? (
          <div className="p-12 text-center text-slate-500 flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-3 border-[#28513D]/30 border-t-[#28513D] rounded-full animate-spin" />
            <span className="text-xs font-semibold">Loading listing details...</span>
          </div>
        ) : !listing ? (
          <div className="p-10 text-center text-slate-400">
            No listing details found.
          </div>
        ) : (
          <div className="p-5 sm:p-6 space-y-6 font-sans text-xs">
            {/* 1. DUPLICATE DETECTION WARNING BANNER (If Match Detected) */}
            {match && (
              <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-50 via-amber-50/70 to-orange-50 border border-amber-300 shadow-2xs space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-800 flex items-center justify-center shrink-0 border border-amber-400">
                      <AlertTriangle size={17} className="text-amber-700 animate-pulse" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-amber-950 flex items-center gap-2">
                        <span>Registered PG Admin Account Detected</span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-200 text-amber-900">
                          {listingMobile}
                        </span>
                      </div>
                      <p className="text-[11.5px] text-amber-800 mt-0.5 leading-relaxed">
                        This mobile number is registered with PG Admin:{" "}
                        <strong>
                          {match.name ||
                            `${match.firstName || ""} ${match.lastName || ""}`.trim()}
                        </strong>{" "}
                        at organization{" "}
                        <strong>{match.tenant?.name || "Registered Tenant"}</strong> (
                        <span className="font-mono">{match.tenant?.code || "—"}</span>).
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onCompare(listing)}
                    className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shrink-0 flex items-center gap-1.5 shadow-sm shadow-amber-600/20 cursor-pointer transition-all"
                  >
                    <span>Compare with Registered</span>
                    <ExternalLink size={12} />
                  </button>
                </div>

                <div className="flex items-center gap-2 text-[11px] text-amber-900 bg-amber-100/60 p-2 rounded-xl border border-amber-200/80">
                  <Info size={13} className="shrink-0 text-amber-700" />
                  <span>
                    To avoid accidentally creating duplicate property records, compare the
                    submitted details with the registered property. Claiming is kept separate
                    from public approval.
                  </span>
                </div>
              </div>
            )}

            {/* 2. REJECTION NOTICE (If Rejected) */}
            {isRejected && listing.rejectionReason && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-2.5">
                <XCircle size={16} className="text-rose-600 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <div className="font-bold text-xs">Rejection Reason:</div>
                  <div className="text-[11.5px] text-rose-700 leading-relaxed">
                    {listing.rejectionReason}
                  </div>
                </div>
              </div>
            )}

            {/* 3. CLAIM STATUS (If Claimed) */}
            {listing.claimedTenant && (
              <div className="p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-900 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck size={18} className="text-indigo-600 shrink-0" />
                  <div>
                    <span className="font-bold text-xs">Claimed by Tenant: </span>
                    <span className="font-semibold text-xs">
                      {listing.claimedTenant.name} ({listing.claimedTenant.code})
                    </span>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-200 font-mono">
                  Linked Record
                </span>
              </div>
            )}

            {/* 4. PHOTO GALLERY SECTION */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wide flex items-center gap-1.5">
                  <ImageIcon size={13} className="text-[#28513D]" />
                  <span>Photo Gallery ({photos.length})</span>
                </span>
                {photos.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setActivePhotoIdx(0);
                      setIsLightboxOpen(true);
                    }}
                    className="text-[11px] font-bold text-[#28513D] hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <span>Full View</span>
                    <ExternalLink size={11} />
                  </button>
                )}
              </div>

              {photos.length === 0 ? (
                <div className="p-6 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-slate-400">
                  <ImageIcon size={24} className="mx-auto mb-1 opacity-50" />
                  <span>No property photos uploaded</span>
                </div>
              ) : (
                <div className="space-y-2">
                  {/* Main Preview */}
                  <div
                    onClick={() => setIsLightboxOpen(true)}
                    className="relative w-full h-56 sm:h-72 rounded-2xl overflow-hidden border border-[#D9DED7] bg-slate-900 cursor-pointer group shadow-2xs"
                  >
                    <img
                      src={photos[activePhotoIdx]}
                      alt={`${listingTitle} preview`}
                      className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                      <span className="text-white text-xs font-semibold flex items-center gap-1.5">
                        <ExternalLink size={13} />
                        Click to enlarge (Photo {activePhotoIdx + 1} of {photos.length})
                      </span>
                    </div>
                    <span className="absolute top-3 right-3 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-black/60 text-white backdrop-blur-xs">
                      {activePhotoIdx + 1} / {photos.length}
                    </span>
                  </div>

                  {/* Thumbnail Strip */}
                  {photos.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto pb-1 custom-scrollbar">
                      {photos.map((url, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setActivePhotoIdx(idx)}
                          className={`relative w-16 h-14 rounded-xl overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                            activePhotoIdx === idx
                              ? "border-[#28513D] ring-2 ring-[#28513D]/20"
                              : "border-slate-200 hover:border-slate-400 opacity-70 hover:opacity-100"
                          }`}
                        >
                          <img
                            src={url}
                            alt={`Thumb ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 5. TWO COLUMN OVERVIEW: OWNER & PROPERTY DETAILS */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Owner / Contact Details Card */}
              <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-3">
                <span className="text-[11px] font-bold text-[#28513D] uppercase tracking-wide flex items-center gap-1.5">
                  <User size={13} />
                  <span>Owner & Contact Details</span>
                </span>

                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Contact Person:</span>
                    <span className="font-bold text-[#17251D]">{listingOwner}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Mobile Number:</span>
                    <div className="flex items-center gap-1.5">
                      <a
                        href={`tel:${listingMobile}`}
                        className="font-bold text-[#28513D] hover:underline font-mono"
                      >
                        {listingMobile || "—"}
                      </a>
                      {listingMobile && (
                        <button
                          type="button"
                          onClick={() => handleCopy(listingMobile, "mobile")}
                          title="Copy phone"
                          className="text-slate-400 hover:text-slate-700 cursor-pointer p-0.5"
                        >
                          {copiedText === "mobile" ? (
                            <Check size={12} className="text-[#28513D]" />
                          ) : (
                            <Copy size={12} />
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {listingEmail && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 font-medium">Email:</span>
                      <a
                        href={`mailto:${listingEmail}`}
                        className="text-[#28513D] hover:underline truncate max-w-[180px]"
                      >
                        {listingEmail}
                      </a>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1 border-t border-[#D9DED7]">
                    <span className="text-slate-500 font-medium">Submission Date:</span>
                    <span className="text-slate-700 font-semibold">
                      {listing.submissionDate || listing.createdAt
                        ? new Date(
                            listing.submissionDate || listing.createdAt || ""
                          ).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "—"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Location & Address Card */}
              <div className="p-4 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-3">
                <span className="text-[11px] font-bold text-[#28513D] uppercase tracking-wide flex items-center gap-1.5">
                  <MapPin size={13} />
                  <span>Address & Location</span>
                </span>

                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-medium">City:</span>
                    <span className="font-bold text-[#17251D]">{listingCity}</span>
                  </div>

                  <div className="flex items-start justify-between gap-3">
                    <span className="text-slate-500 font-medium shrink-0">Street:</span>
                    <span className="font-semibold text-slate-800 text-right">
                      {listingStreet || "—"}
                    </span>
                  </div>

                  {listingLandmark && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 font-medium">Landmark:</span>
                      <span className="text-slate-700 font-medium">{listingLandmark}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1 border-t border-[#D9DED7]">
                    <span className="text-slate-500 font-medium">State / Pin:</span>
                    <span className="text-slate-700 font-mono">
                      {listingState} {listingZip ? `- ${listingZip}` : ""}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 6. RENT & ROOM SHARING OPTIONS */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                  Rent & Room Sharing Options
                </span>
                {rentVal && (
                  <div className="text-right">
                    <span className="text-slate-500 text-[11px]">Starting from </span>
                    <span className="font-bold text-sm text-[#28513D] font-mono">
                      ₹{rentVal.toLocaleString()}/mo
                    </span>
                  </div>
                )}
              </div>

              {roomOptions.length === 0 ? (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-500 text-center">
                  Standard room sharing options apply.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {roomOptions.map((opt, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-2xl bg-white border border-[#D9DED7] shadow-2xs space-y-1 hover:border-[#28513D]/40 transition-all"
                    >
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#F5F1E8] text-slate-700 border border-[#D9DED7] block text-center uppercase tracking-wide">
                        {opt.sharingType} Sharing
                      </span>
                      <div className="text-center pt-1 font-mono">
                        <div className="text-sm font-black text-[#28513D]">
                          ₹{(Number(opt.rent) || 0).toLocaleString()}
                        </div>
                        <div className="text-[10px] text-slate-400">per month</div>
                      </div>
                      {opt.deposit ? (
                        <div className="text-[10px] text-center text-slate-500 border-t border-slate-100 pt-1">
                          Dep: ₹{opt.deposit.toLocaleString()}
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 7. AMENITIES GRID */}
            {amenities.length > 0 && (
              <div className="space-y-2">
                <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wide flex items-center gap-1.5">
                  <Sparkles size={13} className="text-[#28513D]" />
                  <span>Amenities & Facilities ({amenities.length})</span>
                </span>
                <div className="flex flex-wrap gap-2">
                  {amenities.map((item, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-xs font-medium"
                    >
                      <CheckCircle2 size={12} className="text-[#28513D]" />
                      <span>{item}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* 8. DESCRIPTION */}
            {listing.description && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                  Description
                </span>
                <div className="p-3.5 rounded-2xl bg-white border border-slate-200 text-slate-700 text-xs leading-relaxed whitespace-pre-wrap">
                  {listing.description}
                </div>
              </div>
            )}

            {/* 9. PG RULES */}
            {rules.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                  House Rules & Policies
                </span>
                <ul className="list-disc pl-5 space-y-1 text-slate-700 text-xs">
                  {rules.map((rule, idx) => (
                    <li key={idx}>{rule}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* 10. ACTION BUTTONS BAR */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-[#D9DED7] text-slate-700 hover:bg-slate-50 font-bold text-xs transition-all cursor-pointer"
              >
                Close Details
              </button>

              <div className="flex flex-wrap items-center gap-2">
                {/* Edit Button */}
                <button
                  type="button"
                  onClick={() => onEdit(listing)}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Edit size={13} />
                  <span>Edit Listing</span>
                </button>

                {/* Reject Button (Always available for Pending or Approved) */}
                {!isRejected && (
                  <button
                    type="button"
                    onClick={() => onReject(listing)}
                    className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <XCircle size={14} />
                    <span>Reject</span>
                  </button>
                )}

                {/* Approve Button (If not approved) */}
                {!isApproved && (
                  <button
                    type="button"
                    onClick={handleApprove}
                    disabled={isApproving}
                    className="px-4.5 py-2 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-[#28513D]/20 transition-all cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 size={14} />
                    <span>{isApproving ? "Approving..." : "Approve Listing"}</span>
                  </button>
                )}

                {/* Notify Owner on WhatsApp (If status === APPROVED) */}
                {listing.status === "APPROVED" && (
                  <button
                    type="button"
                    onClick={() => notifyOwnerOnWhatsApp(listingId)}
                    disabled={notifyingListingId === listingId}
                    className="px-4 py-2 rounded-xl bg-[#25D366] hover:bg-[#1FB858] text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-[#25D366]/20 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {notifyingListingId === listingId ? (
                      <RefreshCw size={14} className="animate-spin" />
                    ) : (
                      <WhatsAppIcon size={14} />
                    )}
                    <span>
                      {notifyingListingId === listingId
                        ? "Opening WhatsApp..."
                        : "Notify Owner on WhatsApp"}
                    </span>
                  </button>
                )}

                {/* Claim Button (For Approved or general linkage) */}
                {isApproved && !listing.claimedTenant && (
                  <button
                    type="button"
                    onClick={() => onClaim(listing)}
                    className="px-4.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
                  >
                    <Link2 size={14} />
                    <span>Link to Tenant (Claim)</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* FULL SCREEN LIGHTBOX MODAL */}
      {isLightboxOpen && photos.length > 0 && (
        <div
          className="fixed inset-0 z-[10000] bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setIsLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setIsLightboxOpen(false)}
            className="absolute top-5 right-5 text-white/80 hover:text-white p-2 rounded-full bg-white/10 hover:bg-white/20 transition-all cursor-pointer"
          >
            <X size={24} />
          </button>

          <div
            className="relative max-w-5xl max-h-[85vh] flex items-center justify-center select-none"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={photos[activePhotoIdx]}
              alt={`Full view ${activePhotoIdx + 1}`}
              className="max-w-full max-h-[80vh] rounded-2xl object-contain shadow-2xl"
            />

            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActivePhotoIdx((prev) => (prev > 0 ? prev - 1 : photos.length - 1))
                  }
                  className="absolute left-3 p-3 rounded-full bg-black/60 hover:bg-black text-white transition-all cursor-pointer"
                >
                  <ChevronLeft size={24} />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActivePhotoIdx((prev) => (prev < photos.length - 1 ? prev + 1 : 0))
                  }
                  className="absolute right-3 p-3 rounded-full bg-black/60 hover:bg-black text-white transition-all cursor-pointer"
                >
                  <ChevronRight size={24} />
                </button>
              </>
            )}
          </div>

          <div className="mt-4 text-white/80 text-xs font-mono">
            {activePhotoIdx + 1} of {photos.length}
          </div>
        </div>
      )}

      {/* Post-Approval WhatsApp Share Prompt */}
      <ListingWhatsAppModal
        isOpen={whatsAppPromptState.isOpen}
        onClose={closeWhatsAppPrompt}
        listingTitle={whatsAppPromptState.listingTitle}
        whatsAppShareLink={whatsAppPromptState.whatsAppShareLink}
      />
    </>
  );
};
