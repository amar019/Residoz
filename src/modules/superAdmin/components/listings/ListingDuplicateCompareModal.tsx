import React from "react";
import {
  AlertTriangle,
  Building2,
  Phone,
  User,
  MapPin,
  CheckCircle2,
  XCircle,
  Link2,
  ShieldAlert,
} from "lucide-react";
import { Modal } from "../../../../components/common/Modal";
import type { Listing, MatchingRegisteredAdmin } from "../../../../types/listing.types";
import { PGTypeBadge } from "./ListingStatusBadge";
import { getListingMobile } from "./listingUtils";
import { formatPhoneDisplay } from "../../../../utils/phoneUtils";

interface ListingDuplicateCompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  listing: Listing | null;
  onClaim?: () => void;
  onReject?: () => void;
  onApprove?: () => void;
}

export const ListingDuplicateCompareModal: React.FC<ListingDuplicateCompareModalProps> = ({
  isOpen,
  onClose,
  listing,
  onClaim,
  onReject,
  onApprove,
}) => {
  if (!listing) return null;

  const match: MatchingRegisteredAdmin | undefined =
    listing.matchingAdmin ||
    listing.matchedAdmin ||
    listing.matchingRegisteredAdmin ||
    listing.pgAdminMatch;

  const listingTitle = listing.pgName || listing.name || "Untitled PG";
  const listingMobile = getListingMobile(listing) || "—";
  const listingOwner = listing.ownerName || listing.contact?.name || "—";
  const listingCity = listing.city || listing.address?.city || listing.location || "—";
  const listingAddress =
    listing.address?.street || listing.address?.fullAddress || listing.location || "—";
  const listingRent =
    listing.startingRent ||
    listing.rent ||
    listing.minRent ||
    listing.rentRange?.min;

  // Registered Admin info
  const adminName =
    match?.name ||
    (match?.firstName ? `${match.firstName} ${match.lastName || ""}`.trim() : "Registered PG Admin");
  const adminMobile = formatPhoneDisplay(match?.mobile || match?.phone || match?.tenant?.contactMobile) || listingMobile;
  const adminTenantName = match?.tenant?.name || "Registered Tenant";
  const adminTenantCode = match?.tenant?.code || "—";
  const registeredProperty = match?.property || match?.properties?.[0];

  const regPropName = registeredProperty?.name || `${adminTenantName} Property`;
  const regPropCity =
    (typeof registeredProperty?.address === "object"
      ? registeredProperty.address?.city
      : undefined) || listingCity;
  const regPropAddress =
    (typeof registeredProperty?.address === "object"
      ? registeredProperty.address?.street || registeredProperty.address?.fullAddress
      : typeof registeredProperty?.address === "string"
      ? registeredProperty.address
      : "—") || "—";
  const regPropType = registeredProperty?.pgType || listing.pgType;
  const regPropRooms = registeredProperty?.totalRooms;
  const regPropBeds = registeredProperty?.totalBeds;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="max-w-3xl"
      title={
        <div className="flex items-center gap-2.5 text-[#17251D]">
          <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center border border-amber-300 shrink-0">
            <AlertTriangle size={18} />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#17251D]">
              Duplicate Detection & Property Comparison
            </h3>
            <p className="text-xs text-slate-500 font-normal">
              Compare submitted listing against existing registered PG Admin record
            </p>
          </div>
        </div>
      }
    >
      <div className="p-5 sm:p-6 space-y-5 font-sans text-xs">
        {/* Warning Banner */}
        <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-900 flex items-start gap-3 shadow-2xs">
          <ShieldAlert size={20} className="shrink-0 text-amber-600 mt-0.5" />
          <div className="space-y-1">
            <div className="font-bold text-xs text-amber-950">
              Registered PG Admin Match Found ({adminMobile})
            </div>
            <p className="text-[11.5px] text-amber-800 leading-relaxed">
              The phone number on this submission matches registered PG Admin{" "}
              <strong>{adminName}</strong> from organization{" "}
              <strong>{adminTenantName} ({adminTenantCode})</strong>.
              Review both records to avoid creating duplicate properties on the platform.
            </p>
          </div>
        </div>

        {/* Side-by-Side Comparison Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Left Column: Submitted Public Listing */}
          <div className="rounded-2xl border border-[#D9DED7] bg-[#F5F1E8] p-4 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#D9DED7]">
              <span className="font-bold text-xs text-[#28513D] uppercase tracking-wide">
                1. Submitted Public Listing
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                Public Submission
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <span className="text-[10.5px] font-bold text-slate-500 uppercase">PG Name</span>
                <div className="font-bold text-sm text-[#17251D]">{listingTitle}</div>
              </div>

              <div>
                <span className="text-[10.5px] font-bold text-slate-500 uppercase">Owner / Contact</span>
                <div className="text-slate-800 font-medium flex items-center gap-1.5 mt-0.5">
                  <User size={13} className="text-slate-500" />
                  <span>{listingOwner}</span>
                </div>
              </div>

              <div>
                <span className="text-[10.5px] font-bold text-slate-500 uppercase">Mobile Number</span>
                <div className="text-amber-800 font-bold font-mono flex items-center gap-1.5 mt-0.5 bg-amber-100/60 px-2 py-1 rounded-lg border border-amber-200">
                  <Phone size={13} className="text-amber-700" />
                  <span>{listingMobile}</span>
                  <span className="text-[10px] bg-amber-200 text-amber-900 px-1 rounded ml-auto">Matched</span>
                </div>
              </div>

              <div>
                <span className="text-[10.5px] font-bold text-slate-500 uppercase">City & Location</span>
                <div className="text-slate-800 flex items-start gap-1.5 mt-0.5">
                  <MapPin size={13} className="text-slate-500 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">{listingCity}</div>
                    <div className="text-[11px] text-slate-500">{listingAddress}</div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <div>
                  <span className="text-[10.5px] font-bold text-slate-500 uppercase">PG Type</span>
                  <div className="mt-0.5">
                    <PGTypeBadge pgType={listing.pgType} size="sm" />
                  </div>
                </div>

                {listingRent && (
                  <div className="text-right">
                    <span className="text-[10.5px] font-bold text-slate-500 uppercase">Starting Rent</span>
                    <div className="font-bold text-xs text-[#28513D] mt-0.5 font-mono">
                      ₹{listingRent.toLocaleString()}/mo
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Registered PG Admin Record */}
          <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-4 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-blue-200">
              <span className="font-bold text-xs text-blue-800 uppercase tracking-wide">
                2. Registered Property & Admin
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                Registered Platform Entity
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div>
                <span className="text-[10.5px] font-bold text-slate-500 uppercase">
                  Registered Property
                </span>
                <div className="font-bold text-sm text-[#17251D]">
                  {regPropName}
                </div>
              </div>

              <div>
                <span className="text-[10.5px] font-bold text-slate-500 uppercase">
                  PG Admin Name & Tenant
                </span>
                <div className="text-slate-800 font-medium flex items-center gap-1.5 mt-0.5">
                  <Building2 size={13} className="text-blue-600 shrink-0" />
                  <span className="font-semibold">{adminName}</span>
                  <span className="text-slate-400">•</span>
                  <span className="text-slate-600 font-mono text-[11px]">{adminTenantCode}</span>
                </div>
              </div>

              <div>
                <span className="text-[10.5px] font-bold text-slate-500 uppercase">Registered Mobile</span>
                <div className="text-blue-900 font-bold font-mono flex items-center gap-1.5 mt-0.5 bg-blue-100/60 px-2 py-1 rounded-lg border border-blue-200">
                  <Phone size={13} className="text-blue-700" />
                  <span>{adminMobile}</span>
                  <span className="text-[10px] bg-blue-200 text-blue-900 px-1 rounded ml-auto">Verified</span>
                </div>
              </div>

              <div>
                <span className="text-[10.5px] font-bold text-slate-500 uppercase">Registered Location</span>
                <div className="text-slate-800 flex items-start gap-1.5 mt-0.5">
                  <MapPin size={13} className="text-slate-500 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">{regPropCity}</div>
                    <div className="text-[11px] text-slate-500">{regPropAddress}</div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <div>
                  <span className="text-[10.5px] font-bold text-slate-500 uppercase">Registered Type</span>
                  <div className="mt-0.5">
                    <PGTypeBadge pgType={regPropType} size="sm" />
                  </div>
                </div>

                {(regPropRooms !== undefined || regPropBeds !== undefined) && (
                  <div className="text-right">
                    <span className="text-[10.5px] font-bold text-slate-500 uppercase">Capacity</span>
                    <div className="font-semibold text-xs text-slate-700 mt-0.5">
                      {regPropRooms ? `${regPropRooms} Rooms` : ""} {regPropBeds ? `• ${regPropBeds} Beds` : ""}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Action Guidance */}
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 text-xs space-y-1">
          <div className="font-bold text-slate-800">Recommended Super Admin Actions:</div>
          <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-600">
            <li>
              <strong>If it's the exact same property:</strong> Link it to the existing tenant via{" "}
              <span className="text-[#28513D] font-bold">Claim Listing</span>, or reject it as a duplicate submission.
            </li>
            <li>
              <strong>If it's a new separate branch / building:</strong> You can approve it as a distinct listing and optionally link it to their tenant account later.
            </li>
          </ul>
        </div>

        {/* Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-[#D9DED7] text-slate-700 hover:bg-slate-50 font-bold text-xs transition-all cursor-pointer"
          >
            Close Comparison
          </button>

          <div className="flex items-center gap-2">
            {onReject && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onReject();
                }}
                className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <XCircle size={14} />
                <span>Reject as Duplicate</span>
              </button>
            )}

            {onClaim && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onClaim();
                }}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
              >
                <Link2 size={14} />
                <span>Link to Tenant (Claim)</span>
              </button>
            )}

            {onApprove && listing.status !== "APPROVED" && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onApprove();
                }}
                className="px-4 py-2 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-[#28513D]/20 transition-all cursor-pointer"
              >
                <CheckCircle2 size={14} />
                <span>Approve Listing</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};

