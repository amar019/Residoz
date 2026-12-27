import React from "react";
import {
  Building2,
  Phone,
  Edit3,
  Layers,
  DoorOpen,
  ChevronRight,
  CreditCard,
  ArrowRight,
} from "lucide-react";
import type { TenantDetails } from "../../../types/management.types";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";

interface OrganizationTabViewProps {
  effectiveTenant: TenantDetails | null;
  onEditPg: () => void;
  onNavigate: (path: string) => void;
}

const MANAGEMENT_MODULES = [
  {
    id: "properties",
    title: "Properties",
    description: "Manage properties, addresses, and rules",
    path: "/properties",
    icon: Building2,
  },
  {
    id: "buildings-floors",
    title: "Buildings & Floors",
    description: "Configure blocks, floors, and layouts",
    path: "/buildings-floors",
    icon: Layers,
  },
  {
    id: "rooms-beds",
    title: "Rooms & Beds",
    description: "Manage rooms, assign, transfer, and release beds",
    path: "/rooms-beds",
    icon: DoorOpen,
  },
] as const;

export const OrganizationTabView: React.FC<OrganizationTabViewProps> = ({
  effectiveTenant,
  onEditPg,
  onNavigate,
}) => {
  const rawContactMobile = effectiveTenant?.contactMobile?.trim() || "";
  const formattedMobile = rawContactMobile
    ? formatPhoneDisplay(rawContactMobile)
    : "";
  const subscriptionStatus = effectiveTenant?.subscription?.status || "";

  return (
    <div className="space-y-4">
      {/* Organization Overview Card */}
      <div className="p-4 sm:p-5 bg-white rounded-2xl border border-[#DCE5DF] shadow-[0_1px_2px_rgba(23,37,29,0.03)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#EDF1EE]">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-[#164E35] flex items-center justify-center text-white shrink-0">
              <Building2 size={22} />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-base sm:text-lg font-extrabold text-[#17251D] tracking-tight truncate">
                {effectiveTenant?.name || "Assigned PG Organization"}
              </h2>

              <div className="flex items-center gap-1.5 flex-wrap mt-1">
                {effectiveTenant?.code && (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-[#F4F7F5] text-[#28513D] border border-[#DCE5DF]">
                    {effectiveTenant.code}
                  </span>
                )}
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#EEF5F0] text-[#1E6042] border border-[#CBEAD6]">
                  {effectiveTenant?.status || "ACTIVE"}
                </span>
              </div>

              <div className="text-xs text-[#5C6B62] mt-1.5 flex items-center gap-1.5">
                <Phone size={12} className="text-[#164E35] shrink-0" />
                {rawContactMobile ? (
                  <a
                    href={`tel:${rawContactMobile}`}
                    className="font-medium text-[#17251D] hover:text-[#164E35] hover:underline font-mono"
                  >
                    {formattedMobile || rawContactMobile}
                  </a>
                ) : (
                  <span className="text-slate-400 italic">Not specified</span>
                )}
                <span className="text-[#B8C4BC]">•</span>
                <span>Official Contact</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onEditPg}
            className="w-full sm:w-auto h-9 px-4 rounded-xl bg-[#164E35] hover:bg-[#103A27] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer shrink-0"
          >
            <Edit3 size={14} />
            <span>Edit Organization</span>
          </button>
        </div>

        {/* Management Modules (3 balanced columns matching 3 items) */}
        <div className="space-y-2.5">
          <h3 className="text-[11px] font-bold text-[#5C6B62] uppercase tracking-wider">
            Management Modules
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {MANAGEMENT_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => onNavigate(mod.path)}
                  className="p-3.5 rounded-xl bg-[#F8FAF8] hover:bg-[#EEF5F0]/70 border border-[#E5ECE7] hover:border-[#28513D]/35 text-left transition cursor-pointer group flex items-center sm:flex-col sm:items-start gap-3 sm:gap-2"
                >
                  <div className="w-9 h-9 rounded-lg bg-white border border-[#DCE5DF] flex items-center justify-center text-[#164E35] shrink-0">
                    <Icon size={16} />
                  </div>

                  <div className="min-w-0 flex-1 sm:w-full">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#17251D] group-hover:text-[#164E35] transition truncate">
                        {mod.title}
                      </p>
                      <ArrowRight
                        size={13}
                        className="hidden sm:block text-[#6B7A71] opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-hover:text-[#164E35] transition shrink-0"
                      />
                    </div>
                    <p className="text-[11px] text-[#5C6B62] mt-0.5 line-clamp-1 sm:line-clamp-2">
                      {mod.description}
                    </p>
                  </div>

                  <ChevronRight
                    size={15}
                    className="sm:hidden text-[#6B7A71] group-hover:text-[#164E35] shrink-0"
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Subscription & Platform Billing Card */}
      <div className="p-4 sm:p-5 bg-white rounded-2xl border border-[#DCE5DF] shadow-[0_1px_2px_rgba(23,37,29,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#EEF5F0] border border-[#D8E7DD] text-[#164E35] flex items-center justify-center shrink-0">
            <CreditCard size={18} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-[#17251D]">
                Subscription &amp; Billing
              </h3>
              {subscriptionStatus && (
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#EEF5F0] text-[#1E6042] border border-[#CBEAD6]">
                  Status: {subscriptionStatus}
                </span>
              )}
            </div>
            <p className="text-xs text-[#5C6B62] mt-0.5">
              View bed capacity limits, plan validity, and payment history.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate("/subscription")}
          className="w-full sm:w-auto h-9 px-4 rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] hover:bg-[#164E35] text-[#164E35] hover:text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0"
        >
          <span>Open Billing</span>
          <ArrowRight size={13} />
        </button>
      </div>
    </div>
  );
};
