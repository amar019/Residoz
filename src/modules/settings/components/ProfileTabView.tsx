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
} from "lucide-react";
import type { AuthUser } from "../../auth/auth.types";
import type {
  TenantDetails,
  UserProfileDetails,
} from "../../../types/management.types";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";

interface ProfileTabViewProps {
  displayedUser: AuthUser | null;
  profile: UserProfileDetails | null;
  effectiveTenant: TenantDetails | null;
  fullName: string;
  onEditProfile: () => void;
  onSwitchToOrganization: () => void;
}

export const ProfileTabView: React.FC<ProfileTabViewProps> = ({
  displayedUser,
  profile,
  effectiveTenant,
  fullName,
  onEditProfile,
  onSwitchToOrganization,
}) => {
  const [failedPhotoUrl, setFailedPhotoUrl] = useState<string | null>(null);
  const showProfilePhoto = Boolean(
    profile?.profilePhoto && failedPhotoUrl !== profile.profilePhoto,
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
      profile?.emergencyContact?.relationship,
  );

  const initials = (fullName?.trim()?.[0] || "A").toUpperCase();

  return (
    <div className="space-y-4">
      {/* Admin Hero Card */}
      <div className="p-4 sm:p-5 bg-white border border-[#DCE5DF] rounded-2xl shadow-[0_1px_2px_rgba(23,37,29,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-[#164E35] flex items-center justify-center text-white text-lg sm:text-xl font-bold overflow-hidden shrink-0">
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
            <h2 className="text-base sm:text-lg font-extrabold text-[#17251D] tracking-tight truncate">
              {fullName}
            </h2>

            <div className="flex items-center gap-1.5 flex-wrap mt-1">
              <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-[#F4F7F5] text-[#28513D] border border-[#DCE5DF]">
                {displayedUser?.role || "PG_ADMIN"}
              </span>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#EEF5F0] text-[#1E6042] border border-[#CBEAD6]">
                {displayedUser?.status || "ACTIVE"}
              </span>
            </div>

            <div className="text-xs text-[#5C6B62] mt-1.5 flex items-center gap-x-2 gap-y-0.5 flex-wrap">
              <span className="inline-flex items-center gap-1 font-medium">
                <Phone size={12} className="text-[#164E35] shrink-0" />
                <span>
                  {formatPhoneDisplay(displayedUser?.mobile) || "Not specified"}
                </span>
              </span>
              {effectiveTenant?.name && (
                <>
                  <span className="text-[#B8C4BC]">•</span>
                  <span className="truncate max-w-[220px] sm:max-w-none">
                    {effectiveTenant.name}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onEditProfile}
          className="h-9 px-4 rounded-xl bg-[#164E35] hover:bg-[#103A27] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer shrink-0 w-full sm:w-auto"
        >
          <Edit3 size={14} />
          <span>Edit Profile</span>
        </button>
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Personal & Contact Details (flattened divided rows) */}
        <div className="lg:col-span-2 bg-white border border-[#DCE5DF] rounded-2xl shadow-[0_1px_2px_rgba(23,37,29,0.03)] overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-[#EDF1EE] flex items-center gap-2">
            <User size={15} className="text-[#164E35]" />
            <h3 className="text-sm font-bold text-[#17251D]">
              Personal &amp; Contact Details
            </h3>
          </div>

          <div className="divide-y divide-[#EDF1EE] text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#EDF1EE]">
              <div className="px-4 sm:px-5 py-3.5">
                <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#6B7A71] block">
                  Full Name
                </span>
                <span className="font-semibold text-[#17251D] block mt-1 break-words">
                  {fullName}
                </span>
              </div>
              <div className="px-4 sm:px-5 py-3.5">
                <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#6B7A71] block">
                  Mobile Number
                </span>
                {displayedUser?.mobile ? (
                  <a
                    href={`tel:${displayedUser.mobile}`}
                    className="font-semibold text-[#17251D] hover:text-[#164E35] inline-flex items-center gap-1.5 mt-1 transition font-mono"
                  >
                    <Phone size={12} className="text-[#164E35] shrink-0" />
                    <span>{formatPhoneDisplay(displayedUser.mobile)}</span>
                  </a>
                ) : (
                  <span className="text-slate-400 italic block mt-1">
                    Not specified
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 divide-x divide-[#EDF1EE]">
              <div className="px-4 sm:px-5 py-3.5">
                <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#6B7A71] block">
                  Gender
                </span>
                <span className="font-semibold text-[#17251D] block mt-1">
                  {profile?.gender || "Not specified"}
                </span>
              </div>
              <div className="px-4 sm:px-5 py-3.5">
                <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#6B7A71] block">
                  Date of Birth
                </span>
                <span className="font-semibold text-[#17251D] inline-flex items-center gap-1.5 mt-1">
                  <Calendar size={12} className="text-[#164E35] shrink-0" />
                  <span>
                    {profile?.dateOfBirth
                      ? new Date(profile.dateOfBirth).toLocaleDateString()
                      : "Not specified"}
                  </span>
                </span>
              </div>
            </div>

            <div className="px-4 sm:px-5 py-3.5 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#6B7A71] inline-flex items-center gap-1">
                  <MapPin size={12} className="text-[#164E35]" />
                  <span>Residential Address</span>
                </span>
                {!formattedAddress && (
                  <button
                    type="button"
                    onClick={onEditProfile}
                    className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#164E35] hover:underline cursor-pointer"
                  >
                    <Plus size={12} />
                    <span>Add</span>
                  </button>
                )}
              </div>
              {formattedAddress ? (
                <p className="text-xs text-[#17251D] font-medium leading-relaxed break-words">
                  {formattedAddress}
                </p>
              ) : (
                <p className="text-xs text-slate-400 italic">
                  No address on file.
                </p>
              )}
            </div>

            <div className="px-4 sm:px-5 py-3.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#6B7A71] inline-flex items-center gap-1">
                  <HeartHandshake size={12} className="text-[#164E35]" />
                  <span>Emergency Contact</span>
                </span>
                {!hasEmergencyContact && (
                  <button
                    type="button"
                    onClick={onEditProfile}
                    className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#164E35] hover:underline cursor-pointer"
                  >
                    <Plus size={12} />
                    <span>Add</span>
                  </button>
                )}
              </div>

              {hasEmergencyContact ? (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                  <span className="font-semibold text-[#17251D]">
                    {profile?.emergencyContact?.name || "—"}
                    {profile?.emergencyContact?.relationship && (
                      <span className="font-normal text-[#5C6B62]">
                        {" "}
                        ({profile.emergencyContact.relationship})
                      </span>
                    )}
                  </span>
                  {profile?.emergencyContact?.phone && (
                    <a
                      href={`tel:${profile.emergencyContact.phone}`}
                      className="font-semibold text-[#164E35] hover:underline inline-flex items-center gap-1 font-mono"
                    >
                      <Phone size={11} />
                      <span>
                        {formatPhoneDisplay(profile.emergencyContact.phone)}
                      </span>
                    </a>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">
                  No emergency contact provided.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Account Security & Privileges */}
        <div className="bg-white border border-[#DCE5DF] rounded-2xl shadow-[0_1px_2px_rgba(23,37,29,0.03)] p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3.5">
            <div className="flex items-center gap-2 pb-3 border-b border-[#EDF1EE]">
              <Shield size={15} className="text-[#164E35]" />
              <h3 className="text-sm font-bold text-[#17251D]">
                Security &amp; Privileges
              </h3>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F2FBF5] border border-[#CBEAD6] space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#1E6042]">
                  Authorized Administrator
                </span>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-white text-[#164E35] border border-[#CBEAD6] shrink-0">
                  Full Access
                </span>
              </div>
              <p className="text-[11.5px] text-[#2F6A4A] leading-relaxed">
                Full administrative access to properties, rooms, beds,
                residents, and collections.
              </p>
            </div>

            <div className="divide-y divide-[#EDF1EE] text-xs">
              <div className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-[#5C6B62]">Account Role</span>
                <span className="font-semibold text-[#17251D] font-mono">
                  {displayedUser?.role || "PG_ADMIN"}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-[#5C6B62]">Session Status</span>
                <span className="font-semibold text-[#1E6042]">Active</span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-[#5C6B62]">Organization Code</span>
                <span className="font-semibold text-[#17251D] font-mono truncate max-w-[140px]">
                  {effectiveTenant?.code || "—"}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onSwitchToOrganization}
            className="w-full h-9 px-4 rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] hover:bg-[#EEF5F0] text-[#164E35] text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <span>View Organization Settings</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </div>
    </div>
  );
};
