import React from "react";
import {
  Building2,
  Phone,
  Edit3,
  Layers,
  DoorOpen,
  BedDouble,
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
    title: "Property Portfolio",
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
    description: "Room sharings, amenities, and bed states",
    path: "/rooms-beds",
    icon: DoorOpen,
  },
  {
    id: "bed-allocation",
    title: "Bed Allocations",
    description: "Assign beds, set rent terms, and release",
    path: "/bed-allocation",
    icon: BedDouble,
  },
] as const;

export const OrganizationTabView: React.FC<OrganizationTabViewProps> = ({
  effectiveTenant,
  onEditPg,
  onNavigate,
}) => {
  const contactMobile = formatPhoneDisplay(effectiveTenant?.contactMobile) || "9876543210";

  return (
    <div className="space-y-4 sm:space-y-6 animate-in fade-in duration-200">
      {/* PG Tenant Overview Card */}
      <div className="p-4 sm:p-6 bg-white rounded-2xl sm:rounded-3xl border border-[#D9DED7] shadow-2xs space-y-4 sm:space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#D9DED7]">
          <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#28513D] flex items-center justify-center text-white shadow-lg shadow-[#28513D]/20 shrink-0">
              <Building2 size={24} className="sm:w-7 sm:h-7" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg sm:text-xl font-black text-[#17251D] tracking-tight leading-snug break-words">
                {effectiveTenant?.name || "Assigned PG Organization"}
              </h2>

              <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7]">
                  {effectiveTenant?.code || "PG_TENANT"}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  ● {effectiveTenant?.status || "ACTIVE"}
                </span>
              </div>

              <div className="text-xs text-slate-500 mt-2 flex items-center gap-x-2 gap-y-1 flex-wrap">
                <a
                  href={`tel:${contactMobile}`}
                  className="inline-flex items-center gap-1.5 font-medium text-[#28513D] hover:underline"
                >
                  <Phone size={12} className="shrink-0" />
                  <span>{contactMobile}</span>
                </a>
                <span className="text-slate-300">•</span>
                <span>Official Branch Contact</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onEditPg}
              className="w-full sm:w-auto h-11 sm:h-10 px-4 rounded-xl bg-[#28513D] hover:bg-[#19382A] active:scale-[0.99] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-[#28513D]/20 transition cursor-pointer"
            >
              <Edit3 size={15} />
              <span>Update PG Details</span>
            </button>
          </div>
        </div>

        {/* Branch Quick Summary Strip */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <div className="p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] min-w-0">
            <span className="text-[9px] sm:text-[10px] uppercase tracking-wider text-[#647168] font-bold block">
              Branch Code
            </span>
            <span className="text-xs font-bold font-mono text-[#17251D] truncate block mt-0.5">
              {effectiveTenant?.code || "PG_TENANT"}
            </span>
          </div>

          <div className="p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] min-w-0">
            <span className="text-[9px] sm:text-[10px] uppercase tracking-wider text-[#647168] font-bold block">
              Branch Status
            </span>
            <span className="text-xs font-bold text-emerald-700 truncate block mt-0.5">
              {effectiveTenant?.status || "ACTIVE"}
            </span>
          </div>

          <div className="p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] min-w-0">
            <span className="text-[9px] sm:text-[10px] uppercase tracking-wider text-[#647168] font-bold block">
              Plan Tier
            </span>
            <span className="text-xs font-bold text-[#28513D] truncate block mt-0.5">
              {effectiveTenant?.subscription?.status || "ACTIVE"}
            </span>
          </div>
        </div>

        {/* Quick Navigation to PG Resources */}
        <div className="space-y-2.5 sm:space-y-3 pt-1">
          <h4 className="text-[11px] sm:text-xs font-bold text-slate-700 uppercase tracking-wider">
            Management Modules & Resources
          </h4>

          {/* Mobile: touch-friendly grouped list rows | Tablet/Desktop: 2/4-col card grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3">
            {MANAGEMENT_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => onNavigate(mod.path)}
                  className="p-3.5 sm:p-4 rounded-2xl bg-[#F5F1E8] hover:bg-[#EDE8DA]/70 border border-[#D9DED7] hover:border-[#28513D]/40 text-left transition cursor-pointer group flex items-center sm:flex-col sm:items-start gap-3 sm:gap-2 active:scale-[0.99]"
                >
                  <div className="w-10 h-10 sm:w-8 sm:h-8 rounded-xl bg-white border border-[#D9DED7] flex items-center justify-center text-[#28513D] group-hover:scale-105 transition shrink-0">
                    <Icon size={17} className="sm:w-4 sm:h-4" />
                  </div>

                  <div className="min-w-0 flex-1 sm:w-full">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[#17251D] group-hover:text-[#28513D] transition truncate">
                        {mod.title}
                      </p>
                      <ArrowRight
                        size={13}
                        className="hidden sm:block text-slate-400 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-hover:text-[#28513D] transition shrink-0"
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1 sm:line-clamp-2">
                      {mod.description}
                    </p>
                  </div>

                  <ChevronRight
                    size={16}
                    className="sm:hidden text-slate-400 group-hover:text-[#28513D] shrink-0"
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Subscription & Billing Quick-Access Card */}
      <div className="p-4 sm:p-5 bg-white rounded-2xl sm:rounded-3xl border border-[#D9DED7] shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] text-[#28513D] flex items-center justify-center shrink-0">
            <CreditCard size={20} />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-[#17251D] truncate">
              Subscription & Platform Billing
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              View bed capacity limits, active plan validity, and UPI payment history.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate("/subscription")}
          className="w-full sm:w-auto h-11 sm:h-10 px-4 rounded-xl border border-[#D9DED7] bg-[#F5F1E8] hover:bg-[#28513D] text-[#28513D] hover:text-white text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer shrink-0"
        >
          <span>Open Billing</span>
          <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
};
