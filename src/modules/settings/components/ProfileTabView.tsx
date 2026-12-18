import React, { useState } from "react";
import {
  User,
  Phone,
  Calendar,
  MapPin,
  Edit3,
  HeartHandshake,
  Shield,
  ArrowRight,
  Plus,
  CreditCard,
} from "lucide-react";
import type { AuthUser } from "../../auth/auth.types";
import type { TenantDetails, UserProfileDetails } from "../../../types/management.types";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";

interface ProfileTabViewProps {
  displayedUser: AuthUser | null;
  profile: UserProfileDetails | null;
  effectiveTenant: TenantDetails | null;
  fullName: string;
  onEditProfile: () => void;
  onSwitchToOrganization: () => void;
  onNavigateToSubscription: () => void;
}

export const ProfileTabView: React.FC<ProfileTabViewProps> = ({
  displayedUser,
  profile,
  effectiveTenant,
  fullName,
  onEditProfile,
  onSwitchToOrganization,
  onNavigateToSubscription,
}) => {
  const [failedPhotoUrl, setFailedPhotoUrl] = useState<string | null>(null);
  const showProfilePhoto = Boolean(
    profile?.profilePhoto && failedPhotoUrl !== profile.profilePhoto
  );

  const formattedAddress = profile?.address
    ? [
        profile.address.street,
        profile.address.city,
        profile.address.state,
        profile.address.zipCode,
      ]
        .filter(Boolean)
        .join(", ")
    : "";

  const hasEmergencyContact = Boolean(
    profile?.emergencyContact?.name ||
      profile?.emergencyContact?.phone ||
      profile?.emergencyContact?.relationship
  );

  const initials = (fullName?.trim()?.[0] || "A").toUpperCase();

  return (
    <div className="space-y-4 sm:space-y-6 animate-in fade-in duration-200">
      {/* Admin Hero Card */}
      <div className="p-4 sm:p-6 bg-white border border-[#D9DED7] rounded-2xl sm:rounded-3xl shadow-2xs space-y-4 sm:space-y-0 sm:flex sm:items-center sm:justify-between sm:gap-4">
        <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#28513D] flex items-center justify-center text-white text-xl sm:text-2xl font-bold shadow-lg shadow-[#28513D]/20 overflow-hidden shrink-0">
            {showProfilePhoto && profile?.profilePhoto ? (
              <img
                src={profile.profilePhoto}
                alt={fullName}
                className="w-full h-full object-cover"
                onError={() => setFailedPhotoUrl(profile.profilePhoto || null)}
              />
            ) : (
              initials
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-lg sm:text-xl font-black text-[#17251D] tracking-tight leading-snug break-words">
              {fullName}
            </h2>

            <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-mono font-bold bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7]">
                {displayedUser?.role || "PG_ADMIN"}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                ● {displayedUser?.status || "ACTIVE"}
              </span>
            </div>

            <div className="text-xs text-slate-500 mt-2 flex items-center gap-x-2 gap-y-1 flex-wrap">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                <Phone size={12} className="text-[#28513D] shrink-0" />
                <span>{formatPhoneDisplay(displayedUser?.mobile) || "Not specified"}</span>
              </span>
              {effectiveTenant?.name && (
                <>
                  <span className="text-slate-300">•</span>
                  <span className="text-slate-600 font-medium truncate max-w-[220px] sm:max-w-none">
                    {effectiveTenant.name}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="pt-1 sm:pt-0 shrink-0">
          <button
            type="button"
            onClick={onEditProfile}
            className="w-full sm:w-auto h-11 sm:h-10 px-4 rounded-xl bg-[#28513D] hover:bg-[#19382A] active:scale-[0.99] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-[#28513D]/20 transition cursor-pointer"
          >
            <Edit3 size={15} />
            <span>Edit Profile</span>
          </button>
        </div>
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        {/* Personal & Contact Details */}
        <div className="md:col-span-2 p-4 sm:p-6 bg-white border border-[#D9DED7] rounded-2xl sm:rounded-3xl space-y-4 sm:space-y-5 shadow-2xs">
          <div className="flex items-center justify-between pb-3 border-b border-[#D9DED7]">
            <h3 className="text-sm sm:text-base font-bold text-[#17251D] flex items-center gap-2">
              <User size={16} className="text-[#28513D]" />
              <span>Personal & Contact Details</span>
            </h3>
            <button
              type="button"
              onClick={onEditProfile}
              className="sm:hidden inline-flex items-center gap-1 text-[11px] font-bold text-[#28513D] px-2.5 py-1 rounded-lg bg-[#F5F1E8] border border-[#D9DED7] active:scale-95 transition cursor-pointer"
            >
              <Edit3 size={12} />
              <span>Edit</span>
            </button>
          </div>

          {/* Primary Info Grid: full-width name/phone on xs, 2-col gender/DOB on xs */}
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 text-xs">
            <div className="col-span-2 sm:col-span-1 p-3 sm:p-3.5 rounded-xl sm:rounded-2xl bg-[#F5F1E8] border border-[#D9DED7]">
              <span className="text-[10px] uppercase tracking-wider text-[#647168] font-bold block mb-1">
                Full Name
              </span>
              <span className="font-semibold text-[#17251D] break-words">{fullName}</span>
            </div>

            <div className="col-span-2 sm:col-span-1 p-3 sm:p-3.5 rounded-xl sm:rounded-2xl bg-[#F5F1E8] border border-[#D9DED7]">
              <span className="text-[10px] uppercase tracking-wider text-[#647168] font-bold block mb-1">
                Mobile Number
              </span>
              {displayedUser?.mobile ? (
                <a
                  href={`tel:${displayedUser.mobile}`}
                  className="font-semibold text-[#17251D] hover:text-[#28513D] inline-flex items-center gap-1.5 transition"
                >
                  <Phone size={12} className="text-[#28513D] shrink-0" />
                  <span>{formatPhoneDisplay(displayedUser.mobile)}</span>
                </a>
              ) : (
                <span className="font-medium text-slate-400 italic">Not specified</span>
              )}
            </div>

            <div className="col-span-1 p-3 sm:p-3.5 rounded-xl sm:rounded-2xl bg-[#F5F1E8] border border-[#D9DED7]">
              <span className="text-[10px] uppercase tracking-wider text-[#647168] font-bold block mb-1">
                Gender
              </span>
              <span className="font-semibold text-[#17251D]">
                {profile?.gender || "Not specified"}
              </span>
            </div>

            <div className="col-span-1 p-3 sm:p-3.5 rounded-xl sm:rounded-2xl bg-[#F5F1E8] border border-[#D9DED7]">
              <span className="text-[10px] uppercase tracking-wider text-[#647168] font-bold block mb-1">
                Date of Birth
              </span>
              <span className="font-semibold text-[#17251D] flex items-center gap-1.5">
                <Calendar size={13} className="text-[#28513D] shrink-0" />
                <span className="truncate">
                  {profile?.dateOfBirth
                    ? new Date(profile.dateOfBirth).toLocaleDateString()
                    : "Not specified"}
                </span>
              </span>
            </div>
          </div>

          {/* Residential Address */}
          <div className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#17251D]">
                <MapPin size={14} className="text-[#28513D] shrink-0" />
                <span>Residential Address</span>
              </div>
              {!formattedAddress && (
                <button
                  type="button"
                  onClick={onEditProfile}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#28513D] hover:underline cursor-pointer"
                >
                  <Plus size={12} />
                  <span>Add</span>
                </button>
              )}
            </div>
            {formattedAddress ? (
              <p className="text-xs text-slate-600 leading-relaxed break-words">{formattedAddress}</p>
            ) : (
              <p className="text-xs text-slate-400 italic">No address on file.</p>
            )}
          </div>

          {/* Emergency Contact */}
          <div className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#17251D]">
                <HeartHandshake size={14} className="text-[#28513D] shrink-0" />
                <span>Emergency Contact</span>
              </div>
              {!hasEmergencyContact && (
                <button
                  type="button"
                  onClick={onEditProfile}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#28513D] hover:underline cursor-pointer"
                >
                  <Plus size={12} />
                  <span>Add</span>
                </button>
              )}
            </div>

            {hasEmergencyContact ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="p-2.5 rounded-xl bg-white/75 border border-[#D9DED7]/80">
                  <span className="text-[10px] uppercase tracking-wider text-[#647168] font-bold block mb-0.5">
                    Name
                  </span>
                  <span className="font-semibold text-[#17251D] break-words">
                    {profile?.emergencyContact?.name || "—"}
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-white/75 border border-[#D9DED7]/80">
                  <span className="text-[10px] uppercase tracking-wider text-[#647168] font-bold block mb-0.5">
                    Phone
                  </span>
                  {profile?.emergencyContact?.phone ? (
                    <a
                      href={`tel:${profile.emergencyContact.phone}`}
                      className="font-semibold text-[#28513D] hover:underline inline-flex items-center gap-1"
                    >
                      <Phone size={11} className="shrink-0" />
                      <span>{formatPhoneDisplay(profile.emergencyContact.phone)}</span>
                    </a>
                  ) : (
                    <span className="font-semibold text-slate-400">—</span>
                  )}
                </div>

                <div className="p-2.5 rounded-xl bg-white/75 border border-[#D9DED7]/80">
                  <span className="text-[10px] uppercase tracking-wider text-[#647168] font-bold block mb-0.5">
                    Relation
                  </span>
                  <span className="font-semibold text-[#17251D]">
                    {profile?.emergencyContact?.relationship || "—"}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">No emergency contact provided.</p>
            )}
          </div>
        </div>

        {/* Account Privileges & Security */}
        <div className="p-4 sm:p-6 bg-white border border-[#D9DED7] rounded-2xl sm:rounded-3xl space-y-4 sm:space-y-5 shadow-2xs flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#D9DED7]">
              <h3 className="text-sm sm:text-base font-bold text-[#17251D] flex items-center gap-2">
                <Shield size={16} className="text-emerald-600" />
                <span>Security & Privileges</span>
              </h3>
            </div>

            <div className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-emerald-50/60 border border-emerald-100 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-emerald-800">
                  Authorized Administrator
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-white text-emerald-700 border border-emerald-200 shrink-0">
                  Full Access
                </span>
              </div>
              <p className="text-xs text-emerald-700 leading-relaxed">
                You have administrative control over properties, rooms, beds, resident records, and
                collections for your PG organization.
              </p>
            </div>

            <div className="text-xs text-slate-500 divide-y divide-[#D9DED7]/70 bg-[#F5F1E8] px-3.5 sm:px-4 rounded-xl sm:rounded-2xl border border-[#D9DED7]">
              <div className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-[#647168]">Account Role</span>
                <span className="font-semibold text-[#17251D] font-mono">
                  {displayedUser?.role || "PG_ADMIN"}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-[#647168]">Status</span>
                <span className="font-semibold text-emerald-700">● Active Session</span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-[#647168]">Linked Tenant</span>
                <span className="font-semibold text-[#17251D] font-mono truncate max-w-[140px]">
                  {effectiveTenant?.code || "PG_TENANT"}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={onSwitchToOrganization}
              className="w-full h-11 sm:h-10 px-4 rounded-xl border border-[#D9DED7] bg-[#F5F1E8] hover:bg-[#EDE8DA] text-[#28513D] text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <span>View Organization Settings</span>
              <ArrowRight size={14} />
            </button>

            <button
              type="button"
              onClick={onNavigateToSubscription}
              className="sm:hidden w-full h-11 px-4 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <CreditCard size={14} className="text-[#28513D]" />
              <span>Manage Subscription & Billing</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
