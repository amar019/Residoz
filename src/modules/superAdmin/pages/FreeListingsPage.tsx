import { useMemo } from "react";
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Building2,
} from "lucide-react";
import { FreeListingsTable } from "../components/listings/FreeListingsTable";
import { useGetListingsQuery } from "../../../Redux/services/residozApi";

export default function FreeListingsPage() {
  // Query listings without filter to calculate global overview metrics
  const { data: apiResponse } = useGetListingsQuery();

  const metrics = useMemo(() => {
    if (!apiResponse) {
      return { total: 0, pending: 0, approved: 0, matches: 0 };
    }

    const resData: any = apiResponse.data || apiResponse;
    const list: any[] = Array.isArray(resData)
      ? resData
      : Array.isArray(resData?.listings)
      ? resData.listings
      : Array.isArray(resData?.data)
      ? resData.data
      : [];

    const total = resData?.pagination?.total ?? resData?.total ?? list.length;
    const pending = list.filter((l) => {
      const s = String(l.status || "").toUpperCase();
      return s === "PENDING_APPROVAL" || s === "PENDING";
    }).length;
    const approved = list.filter((l) => {
      const s = String(l.status || "").toUpperCase();
      return s === "APPROVED" || s === "CLAIMED";
    }).length;
    const matches = list.filter(
      (l) =>
        Boolean(
          l.matchingAdmin ||
            l.matchedAdmin ||
            l.matchingRegisteredAdmin ||
            l.pgAdminMatch ||
            l.hasRegisteredMatch
        )
    ).length;

    return { total, pending, approved, matches };
  }, [apiResponse]);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* 1. HERO / BANNER HEADER */}
      <div className="relative overflow-hidden bg-white rounded-3xl border border-[#E8E0D8] shadow-[0_4px_24px_rgba(40,95,73,0.06)] p-6 sm:p-7 space-y-6">
        {/* Soft Decorative Ambient Background */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-[#285F49]/10 via-[#F0D8C0]/20 to-transparent rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
        <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-[#285F49]/5 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-[#285F49] to-[#1e4938] flex items-center justify-center text-white shadow-lg shadow-[#285F49]/25 shrink-0">
              <ClipboardList size={26} />
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black text-[#111827] tracking-tight">
                  Free PG Listings
                </h1>
                <span className="px-3 py-0.5 rounded-full text-[11px] font-mono font-bold bg-[#F7EEE5] text-[#285F49] border border-[#E8E0D8] shadow-2xs shrink-0">
                  PUBLIC DIRECTORY
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium max-w-xl">
                Moderate public PG listing submissions, verify duplicate owner accounts, approve verified properties, and link them to existing Tenant organizations.
              </p>
            </div>
          </div>
        </div>

        {/* 2. STATS OVERVIEW CARDS */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-2">
          {/* Card 1: Total Submissions */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-[#FAF7F2] via-white to-white border border-[#E8E0D8] shadow-2xs hover:shadow-md hover:border-[#285F49]/40 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                Total Listings
              </span>
              <div className="w-7 h-7 rounded-lg bg-[#285F49]/10 text-[#285F49] flex items-center justify-center">
                <Building2 size={15} />
              </div>
            </div>
            <div className="text-2xl font-black text-[#111827] mt-2 font-mono">
              {metrics.total}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Across all cities
            </div>
          </div>

          {/* Card 2: Pending Approval */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-50/50 via-white to-white border border-amber-200/80 shadow-2xs hover:shadow-md hover:border-amber-400 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wide">
                Pending Review
              </span>
              <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                <Clock size={15} />
              </div>
            </div>
            <div className="text-2xl font-black text-amber-900 mt-2 font-mono">
              {metrics.pending}
            </div>
            <div className="text-[11px] text-amber-700/80 mt-0.5">
              Requires Super Admin action
            </div>
          </div>

          {/* Card 3: Approved */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50/50 via-white to-white border border-emerald-200/80 shadow-2xs hover:shadow-md hover:border-emerald-400 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wide">
                Approved Listings
              </span>
              <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <CheckCircle2 size={15} />
              </div>
            </div>
            <div className="text-2xl font-black text-emerald-950 mt-2 font-mono">
              {metrics.approved}
            </div>
            <div className="text-[11px] text-emerald-700/80 mt-0.5">
              Live in public directory
            </div>
          </div>

          {/* Card 4: Duplicate Admin Matches */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-orange-50/50 via-white to-white border border-orange-200/80 shadow-2xs hover:shadow-md hover:border-orange-400 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-orange-700 uppercase tracking-wide">
                Admin Matches
              </span>
              <div className="w-7 h-7 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center">
                <AlertTriangle size={15} />
              </div>
            </div>
            <div className="text-2xl font-black text-orange-950 mt-2 font-mono">
              {metrics.matches}
            </div>
            <div className="text-[11px] text-orange-700/80 mt-0.5">
              Duplicate warning flagged
            </div>
          </div>
        </div>
      </div>

      {/* 3. MAIN TABLE & MANAGEMENT SECTION */}
      <FreeListingsTable />
    </div>
  );
}
