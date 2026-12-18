import React from "react";
import { useLocation, Link } from "react-router-dom";
import {
  CheckCircle2,
  Clock,
  ShieldCheck,
  Building2,
  PlusCircle,
  Home,
  MapPin,
  User,
  Phone,
  IndianRupee,
  FileText,
} from "lucide-react";
import type { SubmissionLocationState } from "../types/publicPg.types";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";
import { SeoHead } from "../../../components/common/SeoHead";

export const ListingSubmittedPage: React.FC = () => {
  const location = useLocation();
  const state = (location.state as SubmissionLocationState) || {};

  // If someone directly opens /listing-submitted without state, we can still show a friendly message or fallback
  const pgName = state.pgName || "Your PG Property";

  const hasRent =
    state.startingRent !== undefined &&
    state.startingRent !== null &&
    state.startingRent !== "";

  return (
    <div className="min-h-[85vh] bg-[#FDFCF8] py-12 sm:py-16 flex items-center justify-center px-4">
      <SeoHead
        title="Listing Submitted | Residoz"
        description="Your PG listing submission has been received by Residoz."
        noindex
      />
      <div className="max-w-xl w-full bg-white rounded-3xl border border-[#D9DED7] p-6 sm:p-10 shadow-sm text-center space-y-6">
        {/* Success Icon */}
        <div className="w-16 h-16 rounded-full bg-[#E7EEE8] text-[#28513D] flex items-center justify-center mx-auto shadow-2xs">
          <CheckCircle2 className="w-9 h-9" />
        </div>

        {/* Headings */}
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight font-display">
            Your PG has been submitted successfully!
          </h1>
          <p className="text-sm text-gray-600 max-w-md mx-auto leading-relaxed">
            Thank you for choosing Residoz. Our team will review your property details. Your listing will go live after approval.
          </p>
        </div>

        {/* Submitted Listing Summary Card */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#F5F1E8] border border-[#EFE8DF] text-left space-y-3.5">
          <div className="flex items-start justify-between flex-wrap gap-3">
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                Submitted Property
              </span>
              <h2 className="text-base font-bold text-gray-900 font-display mt-0.5 break-words">
                {pgName}
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 shrink-0">
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              <span>Pending Review</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#D9DED7] text-xs">
            {state.city && (
              <div className="flex items-center gap-1.5 text-gray-600">
                <MapPin className="w-3.5 h-3.5 text-[#28513D] shrink-0" />
                <span className="truncate">
                  {state.city}
                  {state.state ? `, ${state.state}` : ""}
                </span>
              </div>
            )}
            {state.ownerName && (
              <div className="flex items-center gap-1.5 text-gray-600">
                <User className="w-3.5 h-3.5 text-[#28513D] shrink-0" />
                <span className="truncate">{state.ownerName}</span>
              </div>
            )}
            {(state.mobile || state.contactMobile) && (
              <div className="flex items-center gap-1.5 text-gray-600">
                <Phone className="w-3.5 h-3.5 text-[#28513D] shrink-0" />
                <span>{formatPhoneDisplay(state.mobile || state.contactMobile)}</span>
              </div>
            )}
            {hasRent && (
              <div className="flex items-center gap-1.5 text-gray-800 font-bold">
                <IndianRupee className="w-3.5 h-3.5 text-[#28513D] shrink-0" />
                <span>
                  ₹{Number(state.startingRent).toLocaleString("en-IN")}
                  {state.maxRent && Number(state.maxRent) > Number(state.startingRent)
                    ? ` - ₹${Number(state.maxRent).toLocaleString("en-IN")}`
                    : ""}
                  <span className="text-gray-500 font-normal text-[11px]"> / mo</span>
                </span>
              </div>
            )}
          </div>

          {/* Description / Additional Details */}
          {state.description && (
            <div className="pt-3 border-t border-[#D9DED7] text-xs space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1">
                <FileText className="w-3 h-3 text-[#28513D]" />
                <span>Additional Details / Rules</span>
              </span>
              <p className="text-gray-700 leading-relaxed whitespace-pre-wrap bg-white/70 p-3 rounded-xl border border-[#D9DED7]/70">
                {state.description}
              </p>
            </div>
          )}

          {/* House Rules */}
          {state.rules && state.rules.length > 0 && (
            <div className="pt-3 border-t border-[#D9DED7] text-xs space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#28513D]" />
                <span>House Rules Specified</span>
              </span>
              <div className="flex flex-wrap gap-1.5">
                {state.rules.map((rule, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#E7EEE8] text-[#28513D] border border-[#28513D]/20"
                  >
                    <CheckCircle2 className="w-3 h-3 text-[#28513D] shrink-0" />
                    <span>{rule}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Timeline / What happens next */}
        <div className="p-4 rounded-2xl bg-white border border-[#D9DED7] text-left space-y-3">
          <span className="text-xs font-bold text-gray-800 uppercase tracking-wide flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#28513D]" />
            <span>Next Steps</span>
          </span>
          <ul className="space-y-2 text-xs text-gray-600 leading-relaxed list-disc list-inside">
            <li>Our operations team verifies your address and amenities.</li>
            <li>Verification is usually completed within <strong>24 to 48 hours</strong>.</li>
            <li>Once approved, your PG will appear in public search and explore feeds automatically.</li>
          </ul>
        </div>

        {/* CTAs */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            to="/explore"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold transition-all shadow-xs"
          >
            <Building2 className="w-4 h-4" />
            <span>Explore All PGs</span>
          </Link>
          <Link
            to="/list-your-pg"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#F5F1E8] hover:bg-[#FAF0E4] border border-[#D9DED7] text-gray-800 text-xs font-bold transition-colors"
          >
            <PlusCircle className="w-4 h-4 text-[#28513D]" />
            <span>Submit Another PG</span>
          </Link>
          <Link
            to="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-gray-600 hover:text-gray-900 text-xs font-bold transition-colors"
          >
            <Home className="w-4 h-4" />
            <span>Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ListingSubmittedPage;
