import { useEffect, useState } from "react";
import {
  AlertTriangle,
  BedDouble,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Inbox,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  UserX,
  XCircle,
} from "lucide-react";
import { useGetAccountDeletionRequestsQuery } from "../../../Redux/services/residozApi";
import {
  DeletionRoleBadge,
  DeletionScopeBadge,
  DeletionStatusBadge,
} from "../components/accountDeletion/DeletionStatusBadge";
import { DeletionRequestDetailModal } from "../components/accountDeletion/DeletionRequestDetailModal";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";
import type {
  AccountDeletionRequest,
  AccountDeletionStatus,
  DeletionRequestRole,
} from "../../../types/accountDeletion.types";

const PAGE_LIMIT = 15;

const formatShortDate = (value?: string): string => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export default function AccountDeletionRequestsPage() {
  const [statusFilter, setStatusFilter] = useState<AccountDeletionStatus | "ALL">("ALL");
  const [roleFilter, setRoleFilter] = useState<DeletionRequestRole | "ALL">("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);

  const [selectedRequest, setSelectedRequest] =
    useState<AccountDeletionRequest | null>(null);

  // Debounce search input
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const {
    data: apiResponse,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetAccountDeletionRequestsQuery({
    status: statusFilter,
    role: roleFilter,
    search: debouncedSearch || undefined,
    page,
    limit: PAGE_LIMIT,
  });

  const payload = apiResponse?.data;
  const requests = payload?.requests ?? [];
  const summary = payload?.summary ?? {
    total: 0,
    pending: 0,
    verified: 0,
    completed: 0,
    rejected: 0,
  };
  const pagination = payload?.pagination ?? {
    total: requests.length,
    page,
    limit: PAGE_LIMIT,
    totalPages: 1,
  };

  const handleStatusChange = (next: AccountDeletionStatus | "ALL") => {
    setStatusFilter(next);
    setPage(1);
  };

  const handleRoleChange = (next: DeletionRequestRole | "ALL") => {
    setRoleFilter(next);
    setPage(1);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* 1. HERO / HEADER BANNER */}
      <div className="relative overflow-hidden bg-white rounded-3xl border border-[#D9DED7] shadow-[0_4px_24px_rgba(40,95,73,0.06)] p-6 sm:p-7 space-y-6">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-[#28513D]/10 via-[#F0D8C0]/20 to-transparent rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-[#28513D] to-[#19382A] flex items-center justify-center text-white shadow-lg shadow-[#28513D]/25 shrink-0">
              <UserX size={25} />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black text-[#17251D] tracking-tight">
                  Account Deletion Requests
                </h1>
                <span className="px-3 py-0.5 rounded-full text-[11px] font-mono font-bold bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7]">
                  DPDP ACT 2023
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium max-w-xl">
                Review and verify public erasure requests from residents and PG
                administrators. Always check active bed allocations and statutory
                retention requirements before marking a request completed.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-xs font-semibold text-[#17251D] transition cursor-pointer shrink-0 disabled:opacity-60"
          >
            <RefreshCw size={14} className={isFetching ? "animate-spin" : ""} />
            <span>Refresh Queue</span>
          </button>
        </div>

        {/* 2. SUMMARY STATS CARDS */}
        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 pt-1">
          <button
            type="button"
            onClick={() => handleStatusChange("ALL")}
            className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
              statusFilter === "ALL"
                ? "border-[#28513D] bg-[#E8EEE7]/60 shadow-sm"
                : "border-[#D9DED7] bg-white hover:border-[#28513D]/40"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                Total
              </span>
              <Inbox size={15} className="text-[#28513D]" />
            </div>
            <div className="text-2xl font-black text-[#17251D] mt-2 font-mono">
              {summary.total}
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleStatusChange("PENDING")}
            className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
              statusFilter === "PENDING"
                ? "border-amber-400 bg-amber-50/70 shadow-sm"
                : "border-amber-200/80 bg-white hover:border-amber-400"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wide">
                Pending
              </span>
              <Clock size={15} className="text-amber-600" />
            </div>
            <div className="text-2xl font-black text-amber-900 mt-2 font-mono">
              {summary.pending}
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleStatusChange("VERIFIED")}
            className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
              statusFilter === "VERIFIED"
                ? "border-blue-400 bg-blue-50/70 shadow-sm"
                : "border-blue-200/80 bg-white hover:border-blue-400"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wide">
                Verified
              </span>
              <ShieldCheck size={15} className="text-blue-600" />
            </div>
            <div className="text-2xl font-black text-blue-950 mt-2 font-mono">
              {summary.verified}
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleStatusChange("COMPLETED")}
            className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
              statusFilter === "COMPLETED"
                ? "border-emerald-400 bg-emerald-50/70 shadow-sm"
                : "border-emerald-200/80 bg-white hover:border-emerald-400"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wide">
                Completed
              </span>
              <CheckCircle2 size={15} className="text-[#28513D]" />
            </div>
            <div className="text-2xl font-black text-emerald-950 mt-2 font-mono">
              {summary.completed}
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleStatusChange("REJECTED")}
            className={`col-span-2 sm:col-span-1 text-left p-4 rounded-2xl border transition-all cursor-pointer ${
              statusFilter === "REJECTED"
                ? "border-rose-400 bg-rose-50/70 shadow-sm"
                : "border-rose-200/80 bg-white hover:border-rose-400"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-rose-700 uppercase tracking-wide">
                Rejected
              </span>
              <XCircle size={15} className="text-rose-600" />
            </div>
            <div className="text-2xl font-black text-rose-950 mt-2 font-mono">
              {summary.rejected}
            </div>
          </button>
        </div>
      </div>

      {/* 3. FILTER BAR & DATA TABLE */}
      <div className="bg-white rounded-3xl border border-[#D9DED7] shadow-[0_2px_12px_rgba(37,52,73,0.04)] overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#E5EBE7] flex flex-col md:flex-row md:items-center gap-3 justify-between">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by name, mobile, email, or code..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-[#D9DED7] bg-[#FBF9F3] focus:bg-white text-xs sm:text-sm text-[#17251D] placeholder:text-slate-400 focus:outline-none focus:border-[#28513D] focus:ring-2 focus:ring-[#28513D]/15 transition-colors"
            />
          </div>

          {/* Dropdown Filters */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) =>
                handleStatusChange(e.target.value as AccountDeletionStatus | "ALL")
              }
              className="px-3 py-2 rounded-xl border border-[#D9DED7] bg-white text-xs font-semibold text-[#17251D] focus:outline-none focus:border-[#28513D]"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="VERIFIED">Verified</option>
              <option value="COMPLETED">Completed</option>
              <option value="REJECTED">Rejected</option>
            </select>

            <select
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(e) =>
                handleRoleChange(e.target.value as DeletionRequestRole | "ALL")
              }
              className="px-3 py-2 rounded-xl border border-[#D9DED7] bg-white text-xs font-semibold text-[#17251D] focus:outline-none focus:border-[#28513D]"
            >
              <option value="ALL">All Roles</option>
              <option value="PG_USER">Residents (PG_USER)</option>
              <option value="PG_ADMIN">PG Admins (PG_ADMIN)</option>
            </select>
          </div>
        </div>

        {/* Table Content */}
        {isLoading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin text-[#28513D]" />
            <p className="text-xs font-medium">Loading deletion requests...</p>
          </div>
        ) : isError ? (
          <div className="py-16 text-center space-y-3 px-4">
            <AlertTriangle className="w-8 h-8 text-[#A64A42] mx-auto" />
            <p className="text-sm font-bold text-[#17251D]">
              Failed to load account deletion requests
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="px-4 py-2 rounded-xl bg-[#28513D] text-white text-xs font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : requests.length === 0 ? (
          <div className="py-16 text-center px-4 space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#F5F1E8] text-[#28513D] flex items-center justify-center mx-auto">
              <Inbox size={22} />
            </div>
            <p className="text-sm font-bold text-[#17251D]">
              No deletion requests found
            </p>
            <p className="text-xs text-slate-500">
              {statusFilter !== "ALL" || roleFilter !== "ALL" || debouncedSearch
                ? "Try clearing your active filters or search query."
                : "Submitted DPDP account deletion requests will appear here."}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full min-w-[880px] text-left border-collapse">
                <thead>
                  <tr className="bg-[#F5F1E8]/70 border-b border-[#E5EBE7] text-[11px] font-bold uppercase tracking-wider text-[#253449]">
                    <th scope="col" className="px-5 py-3.5">
                      Requester
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Role &amp; Scope
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Property / Tenant Code
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Account Match
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Status
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Submitted
                    </th>
                    <th scope="col" className="px-5 py-3.5 text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F2EE] text-xs">
                  {requests.map((req) => {
                    const hasMatch = Boolean(req.matchedUserId || req.matchedTenantId);
                    return (
                      <tr
                        key={req._id}
                        className="hover:bg-[#FBF9F3] transition-colors"
                      >
                        <td className="px-5 py-4">
                          <p className="font-bold text-[#17251D] text-[13px]">
                            {req.fullName}
                          </p>
                          <p className="font-mono text-[11px] text-[#5C6960] mt-0.5">
                            {formatPhoneDisplay(req.mobile)}
                          </p>
                          {req.contactEmail && (
                            <p className="text-[11px] text-slate-400 truncate max-w-[200px]">
                              {req.contactEmail}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex flex-col items-start gap-1.5">
                            <DeletionRoleBadge role={req.role} />
                            <DeletionScopeBadge scope={req.deletionScope} />
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-lg bg-[#F5F1E8] border border-[#D9DED7] text-[#17251D]">
                            {req.propertyOrTenantCode}
                          </span>
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex flex-col items-start gap-1">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${
                                hasMatch
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-slate-100 text-slate-600 border border-slate-200"
                              }`}
                            >
                              {req.matchedUserId
                                ? "User Matched"
                                : req.matchedTenantId
                                  ? "Tenant Matched"
                                  : "Unmatched"}
                            </span>
                            {req.hasActiveBed && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                <BedDouble size={11} />
                                <span>Active Bed</span>
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          <DeletionStatusBadge status={req.status} size="sm" />
                        </td>

                        <td className="px-4 py-4 text-[#4F5D54] whitespace-nowrap font-mono text-[11px]">
                          {formatShortDate(req.createdAt)}
                        </td>

                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedRequest(req)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#28513D] hover:text-white hover:border-[#28513D] text-xs font-semibold text-[#17251D] transition-colors cursor-pointer"
                          >
                            <Eye size={13} />
                            <span>Review</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="px-5 py-3.5 border-t border-[#E5EBE7] flex items-center justify-between gap-3 flex-wrap text-xs text-[#4F5D54]">
                <p>
                  Showing page{" "}
                  <strong className="text-[#17251D]">{pagination.page}</strong> of{" "}
                  <strong className="text-[#17251D]">{pagination.totalPages}</strong>{" "}
                  ({pagination.total} total)
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={pagination.page <= 1 || isFetching}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] disabled:opacity-40 font-semibold text-[#17251D] cursor-pointer"
                  >
                    <ChevronLeft size={14} />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPage((p) => Math.min(pagination.totalPages, p + 1))
                    }
                    disabled={pagination.page >= pagination.totalPages || isFetching}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] disabled:opacity-40 font-semibold text-[#17251D] cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Review Modal */}
      <DeletionRequestDetailModal
        key={selectedRequest?._id ?? "closed"}
        requestId={selectedRequest?._id ?? null}
        initialRequest={selectedRequest}
        isOpen={Boolean(selectedRequest)}
        onClose={() => setSelectedRequest(null)}
      />
    </div>
  );
}
