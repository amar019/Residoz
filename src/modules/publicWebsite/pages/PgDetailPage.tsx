import React, { useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  MapPin,
  Bed,
  CheckCircle2,
  Phone,
  Mail,
  Clock,
  ShieldCheck,
  Building,
  AlertCircle,
  Copy,
  Check,
  Share2,
} from "lucide-react";
import { useGetPublicPgByIdQuery } from "../api/publicPgApi";

export const PgDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, isError, error } = useGetPublicPgByIdQuery(id || "");
  const pg = data?.data;

  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const photos =
    pg?.photos && pg.photos.length > 0
      ? pg.photos
      : ["https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1200&q=80"];

  const handleCopyAddress = () => {
    if (!pg?.address) return;
    const full = `${pg.address.street ? pg.address.street + ", " : ""}${pg.address.city}, ${pg.address.state} ${pg.address.zipCode || ""}`;
    navigator.clipboard.writeText(full);
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 2000);
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FAFAF8] py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 animate-pulse space-y-6">
          <div className="h-6 bg-gray-200 rounded-md w-48" />
          <div className="h-96 bg-gray-200 rounded-3xl" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 h-64 bg-gray-200 rounded-3xl" />
            <div className="h-64 bg-gray-200 rounded-3xl" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !pg) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#FAFAF8] px-4">
        <div className="bg-white p-8 rounded-3xl border border-[#E8E0D8] text-center max-w-md shadow-xs">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-gray-900">Property Not Found</h2>
          <p className="text-xs text-gray-500 mt-1 mb-6">
            {(error as any)?.data?.message || "This PG listing might have been unlisted or is no longer active."}
          </p>
          <Link
            to="/explore"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#285F49] text-white text-xs font-bold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to PG Directory</span>
          </Link>
        </div>
      </div>
    );
  }

  const availableBeds = pg.occupancy?.availableBeds ?? 0;
  const totalBeds = pg.occupancy?.totalBeds ?? 0;
  const isAvailable = availableBeds > 0;

  const phone = pg.contact?.phone || pg.tenant?.contactMobile;
  const email = pg.contact?.email;

  return (
    <div className="min-h-screen bg-[#FAFAF8] py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Navigation & Actions */}
        <div className="flex items-center justify-between">
          <Link
            to="/explore"
            className="inline-flex items-center gap-2 text-xs font-bold text-gray-600 hover:text-[#285F49] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Listings</span>
          </Link>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#E8E0D8] text-xs font-semibold text-gray-700 hover:bg-gray-50 shadow-2xs transition-colors"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
            <span>{copiedLink ? "Link Copied!" : "Share PG"}</span>
          </button>
        </div>

        {/* Photo Gallery & Showcase */}
        <div className="space-y-3">
          <div className="relative h-80 sm:h-[460px] w-full rounded-3xl overflow-hidden bg-gray-900 shadow-md">
            <img
              src={photos[activePhotoIdx]}
              alt={pg.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />

            {/* Badges on hero */}
            <div className="absolute top-4 left-4 flex items-center gap-2">
              <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-[#285F49] text-white shadow-md">
                {pg.pgType === "BOYS" ? "Boys PG" : pg.pgType === "GIRLS" ? "Girls PG" : "Co-Living"}
              </span>
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold bg-white/95 text-emerald-800 shadow-md">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Verified Property
              </span>
            </div>

            <div className="absolute top-4 right-4">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold shadow-md ${
                  isAvailable ? "bg-white text-gray-900" : "bg-red-500 text-white"
                }`}
              >
                <Bed className="w-3.5 h-3.5 text-[#285F49]" />
                {isAvailable ? `${availableBeds} beds available` : "Sold Out"}
              </span>
            </div>

            {/* Title Overlay */}
            <div className="absolute bottom-6 left-6 right-6 text-white">
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight font-display text-white">
                {pg.name}
              </h1>
              <div className="flex items-center gap-2 mt-1 text-xs sm:text-sm text-gray-200">
                <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  {pg.address?.street ? `${pg.address.street}, ` : ""}
                  {pg.address?.city}, {pg.address?.state} {pg.address?.zipCode || ""}
                </span>
              </div>
            </div>
          </div>

          {/* Thumbnails strip */}
          {photos.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-2 custom-scrollbar">
              {photos.map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActivePhotoIdx(idx)}
                  className={`relative w-20 h-16 rounded-xl overflow-hidden shrink-0 border-2 transition-all ${
                    activePhotoIdx === idx
                      ? "border-[#285F49] ring-2 ring-[#285F49]/30 scale-102"
                      : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                >
                  <img src={p} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Two Column Content: Left Specs & Right Contact Card */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Column */}
          <div className="lg:col-span-2 space-y-8">
            {/* Description */}
            {pg.description && (
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E8E0D8] space-y-3 shadow-2xs">
                <h2 className="text-lg font-bold text-gray-900">About this PG</h2>
                <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">
                  {pg.description}
                </p>
              </div>
            )}

            {/* Room Sharing Options & Pricing */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E8E0D8] space-y-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Room & Sharing Options</h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Total Rooms: {pg.roomOptions?.totalRooms || "Multiple"} • Total Beds: {totalBeds}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block">Starting from</span>
                  <span className="text-2xl font-black text-[#285F49] font-display">
                    ₹{pg.pricing?.startingRent?.toLocaleString("en-IN")}
                  </span>
                  <span className="text-xs text-gray-500">/mo</span>
                </div>
              </div>

              {/* Room Types Pills */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {pg.roomOptions?.roomTypes && pg.roomOptions.roomTypes.length > 0 ? (
                  pg.roomOptions.roomTypes.map((type, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-[#FAFAF8] border border-[#E8E0D8] space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-gray-700">
                        <span>{type} ROOM</span>
                        <Bed className="w-4 h-4 text-[#285F49]" />
                      </div>
                      <p className="text-xs text-gray-500">Furnished with bed, mattress, and wardrobe</p>
                    </div>
                  ))
                ) : (
                  <div className="p-4 rounded-2xl bg-[#FAFAF8] border border-[#E8E0D8] sm:col-span-3 text-xs text-gray-500">
                    Single, Double & Triple sharing available. Contact host for specific vacancy per room.
                  </div>
                )}
              </div>
            </div>

            {/* Amenities Grid */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E8E0D8] space-y-4 shadow-2xs">
              <h2 className="text-lg font-bold text-gray-900">Included Amenities</h2>
              {pg.amenities && pg.amenities.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {pg.amenities.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2.5 p-3 rounded-xl bg-[#F7EEE5]/50 border border-[#E8E0D8]/60 text-xs font-bold text-gray-800"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#285F49] shrink-0" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-500">Standard PG amenities provided.</p>
              )}
            </div>

            {/* House Rules & Schedule */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#E8E0D8] space-y-5 shadow-2xs">
              <h2 className="text-lg font-bold text-gray-900">House Rules & Timings</h2>

              {/* Timing info */}
              <div className="grid grid-cols-2 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-[#FAFAF8] border border-[#E8E0D8] flex items-center gap-3">
                  <Clock className="w-5 h-5 text-[#285F49] shrink-0" />
                  <div>
                    <span className="text-[11px] text-gray-500 font-medium block">Check-in Time</span>
                    <span className="text-sm font-bold text-gray-900">{pg.checkInTime || "09:00 AM"}</span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#FAFAF8] border border-[#E8E0D8] flex items-center gap-3">
                  <Clock className="w-5 h-5 text-[#285F49] shrink-0" />
                  <div>
                    <span className="text-[11px] text-gray-500 font-medium block">Check-out Time</span>
                    <span className="text-sm font-bold text-gray-900">{pg.checkOutTime || "12:00 PM"}</span>
                  </div>
                </div>
              </div>

              {/* Rules list */}
              {pg.rules && pg.rules.length > 0 && (
                <div className="space-y-2 pt-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Property Rules:</span>
                  <ul className="space-y-1.5 text-xs text-gray-700">
                    {pg.rules.map((rule, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#285F49] mt-1.5 shrink-0" />
                        <span>{rule}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Right Sticky Sidebar: Contact & Tenant Info */}
          <div className="space-y-6">
            <div className="sticky top-24 bg-white rounded-3xl p-6 border border-[#E8E0D8] shadow-md space-y-6">
              {/* Rent Highlight */}
              <div className="pb-5 border-b border-[#E8E0D8]">
                <span className="text-xs uppercase font-bold text-gray-500 block">Monthly Rent</span>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-3xl font-black text-[#285F49] font-display">
                    ₹{pg.pricing?.startingRent?.toLocaleString("en-IN")}
                  </span>
                  <span className="text-xs text-gray-500 font-medium">/ month onwards</span>
                </div>
                {pg.pricing?.maxRent && pg.pricing.maxRent > pg.pricing.startingRent && (
                  <p className="text-xs text-gray-500 mt-1">
                    Up to ₹{pg.pricing.maxRent.toLocaleString("en-IN")}/mo depending on sharing type
                  </p>
                )}
              </div>

              {/* Managed Tenant Info */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                  Managed By
                </span>
                <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#FAFAF8] border border-[#E8E0D8]">
                  <div className="w-10 h-10 rounded-xl bg-[#285F49]/10 text-[#285F49] flex items-center justify-center shrink-0">
                    <Building className="w-5 h-5" />
                  </div>
                  <div className="flex flex-col truncate">
                    <span className="text-xs font-bold text-gray-900 truncate">
                      {pg.tenant?.name || "Verified PG Operator"}
                    </span>
                    <span className="text-[10px] font-mono text-gray-500">
                      Org Code: {pg.tenant?.code || "VERIFIED"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Contact Buttons */}
              <div className="space-y-2.5">
                {phone && (
                  <a
                    href={`tel:${phone}`}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-[#285F49] hover:bg-[#1F4B39] text-white text-xs font-bold shadow-xs hover:shadow transition-all"
                  >
                    <Phone className="w-4 h-4" />
                    <span>Call Host ({phone})</span>
                  </a>
                )}

                {email && (
                  <a
                    href={`mailto:${email}?subject=Enquiry regarding ${encodeURIComponent(pg.name)}`}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-[#F7EEE5] hover:bg-[#EDE0D2] text-[#285F49] border border-[#E8E0D8] text-xs font-bold transition-all"
                  >
                    <Mail className="w-4 h-4" />
                    <span>Send Email Enquiry</span>
                  </a>
                )}

                <button
                  type="button"
                  onClick={handleCopyAddress}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-2xl bg-white hover:bg-gray-50 text-gray-700 border border-[#E8E0D8] text-xs font-semibold transition-all"
                >
                  {copiedAddress ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedAddress ? "Address Copied!" : "Copy Property Address"}</span>
                </button>
              </div>

              {/* Trust Badge */}
              <div className="pt-4 border-t border-[#E8E0D8] flex items-center gap-2 text-[11px] text-gray-500">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Zero reservation fee on Residoz. Direct payment to host.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PgDetailPage;
