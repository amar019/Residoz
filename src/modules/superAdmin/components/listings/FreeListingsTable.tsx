import React, { useState, useMemo } from "react";
import {
  Search,
  RefreshCw,
  Building2,
  Phone,
  User,
  MapPin,
  Eye,
  Edit,
  CheckCircle2,
  XCircle,
  Link2,
  ChevronLeft,
  ChevronRight,
  Filter,
  X,
  Copy,
  Check,
  Calendar,
} from "lucide-react";
import type {
  Listing,
  ListingQueryParams,
  MatchingRegisteredAdmin,
} from "../../../../types/listing.types";
import {
  useGetListingsQuery,
  invalidateCacheTags,
} from "../../../../Redux/services/residozApi";
import { WhatsAppIcon } from "../../../../components/common/WhatsAppIcon";
import { ListingWhatsAppModal } from "./ListingWhatsAppModal";
import { useListingWhatsAppActions } from "./useListingWhatsAppActions";
import {
  ListingStatusBadge,
  PGTypeBadge,
  AdminMatchBadge,
} from "./ListingStatusBadge";
import { ListingDetailsModal } from "./ListingDetailsModal";
import { ListingEditModal } from "./ListingEditModal";
import { ListingRejectModal } from "./ListingRejectModal";
import { ListingClaimModal } from "./ListingClaimModal";
import { ListingDuplicateCompareModal } from "./ListingDuplicateCompareModal";
import { extractApiErrorMessage } from "../../../../utils/apiErrorHandler";

const STATUS_TABS: { id: string; label: string; queryValue?: string }[] = [
  { id: "ALL", label: "All" },
  { id: "PENDING_APPROVAL", label: "Pending Approval", queryValue: "PENDING_APPROVAL" },
  { id: "APPROVED", label: "Approved", queryValue: "APPROVED" },
  { id: "REJECTED", label: "Rejected", queryValue: "REJECTED" },
];

const COMMON_CITIES = [
  "Bengaluru",
  "Hyderabad",
  "Pune",
  "Delhi / NCR",
  "Noida",
  "Gurgaon",
  "Mumbai",
  "Chennai",
  "Kolkata",
  "Jaipur",
  "Kota",
];

export const FreeListingsTable: React.FC = () => {
  // Query Filter States
  const [activeTab, setActiveTab] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedCity, setSelectedCity] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(20);

  // Copied indicator
  const [copiedMobile, setCopiedMobile] = useState<string | null>(null);

  // Modals state
  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState<boolean>(false);

  const [modalListing, setModalListing] = useState<Listing | null>(null);
  const [isEditOpen, setIsEditOpen] = useState<boolean>(false);
  const [isRejectOpen, setIsRejectOpen] = useState<boolean>(false);
  const [isClaimOpen, setIsClaimOpen] = useState<boolean>(false);
  const [isCompareOpen, setIsCompareOpen] = useState<boolean>(false);

  // RTK Query API Hook
  const queryParams: ListingQueryParams = useMemo(() => {
    const params: ListingQueryParams = {
      page,
      limit,
    };
    if (activeTab !== "ALL") {
      params.status = activeTab;
    }
    if (searchQuery.trim()) {
      params.search = searchQuery.trim();
    }
    if (selectedCity) {
      params.city = selectedCity;
    }
    return params;
  }, [activeTab, searchQuery, selectedCity, page, limit]);

  const {
    data: apiResponse,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useGetListingsQuery(queryParams);

  const {
    isApproving,
    notifyingListingId,
    whatsAppPromptState,
    closeWhatsAppPrompt,
    approveWithWhatsAppPrompt,
    notifyOwnerOnWhatsApp,
  } = useListingWhatsAppActions();

  // Extract raw listings and pagination defensively
  const { listings, totalItems, totalPages } = useMemo(() => {
    if (!apiResponse) {
      return { listings: [] as Listing[], totalItems: 0, totalPages: 1 };
    }

    const resData: any = apiResponse.data || apiResponse;
    let list: Listing[] = [];

    if (Array.isArray(resData)) {
      list = resData;
    } else if (Array.isArray(resData?.listings)) {
      list = resData.listings;
    } else if (Array.isArray(resData?.data)) {
      list = resData.data;
    }

    const total =
      resData?.pagination?.total ??
      resData?.total ??
      list.length;

    const pages =
      resData?.pagination?.totalPages ??
      resData?.totalPages ??
      Math.max(1, Math.ceil(total / limit));

    return { listings: list, totalItems: total, totalPages: pages };
  }, [apiResponse, limit]);

  // Client-side fallback filter if backend returns array without params applied
  const filteredListings = useMemo(() => {
    let result = listings;

    // Filter by tab if not handled by server
    if (activeTab !== "ALL") {
      result = result.filter((l) => {
        const s = String(l.status || "").toUpperCase();
        if (activeTab === "PENDING_APPROVAL") {
          return s === "PENDING_APPROVAL" || s === "PENDING";
        }
        return s === activeTab;
      });
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter((l) => {
        const name = (l.pgName || l.name || "").toLowerCase();
        const owner = (l.ownerName || l.contact?.name || "").toLowerCase();
        const mobile = (l.mobileNumber || l.mobile || l.phone || l.contact?.phone || "").toLowerCase();
        const city = (l.city || l.address?.city || l.location || "").toLowerCase();
        return (
          name.includes(q) ||
          owner.includes(q) ||
          mobile.includes(q) ||
          city.includes(q)
        );
      });
    }

    // Filter by city
    if (selectedCity) {
      const c = selectedCity.toLowerCase();
      result = result.filter((l) => {
        const city = (l.city || l.address?.city || l.location || "").toLowerCase();
        return city.includes(c);
      });
    }

    return result;
  }, [listings, activeTab, searchQuery, selectedCity]);

  // Compute stats counts for tabs
  const tabCounts = useMemo(() => {
    const all = listings.length;
    const pending = listings.filter((l) => {
      const s = String(l.status || "").toUpperCase();
      return s === "PENDING_APPROVAL" || s === "PENDING";
    }).length;
    const approved = listings.filter((l) => {
      const s = String(l.status || "").toUpperCase();
      return s === "APPROVED" || s === "CLAIMED";
    }).length;
    const rejected = listings.filter(
      (l) => String(l.status || "").toUpperCase() === "REJECTED"
    ).length;

    return { ALL: all, PENDING_APPROVAL: pending, APPROVED: approved, REJECTED: rejected };
  }, [listings]);

  // Extracted unique cities
  const cityOptions = useMemo(() => {
    const set = new Set<string>(COMMON_CITIES);
    listings.forEach((l) => {
      const c = l.city || l.address?.city;
      if (c && typeof c === "string") set.add(c.trim());
    });
    return Array.from(set).sort();
  }, [listings]);

  // Copy mobile number
  const handleCopyMobile = (e: React.MouseEvent, mobile: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(mobile);
    setCopiedMobile(mobile);
    setTimeout(() => setCopiedMobile(null), 2000);
  };

  // Open details
  const handleOpenDetails = (listing: Listing) => {
    const id = listing._id || listing.id;
    if (id) {
      setSelectedListingId(id);
      setIsDetailsOpen(true);
    }
  };

  // Approve action
  const handleQuickApprove = async (e: React.MouseEvent, listing: Listing) => {
    e.stopPropagation?.();
    const listingTitle = listing.pgName || listing.name || "Untitled PG";
    const listingId = listing._id || listing.id;
    if (!listingId) return;

    await approveWithWhatsAppPrompt({
      listingId,
      listingTitle,
      confirmText: `Are you sure you want to approve "${listingTitle}"? It will become publicly visible.`,
      onApproved: () => {
        refetch();
      },
    });
  };

  const handleRefresh = () => {
    refetch();
    invalidateCacheTags(["listings"]);
  };

  return (
    <div className="space-y-4 font-sans text-xs">
      {/* 1. STATUS TABS */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D9DED7] pb-1">
        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 custom-scrollbar">
          {STATUS_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            const count = tabCounts[tab.id as keyof typeof tabCounts];

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setPage(1);
                }}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? "bg-[#28513D] text-white shadow-xs"
                    : "text-slate-600 hover:text-[#17251D] hover:bg-[#F5F1E8]"
                }`}
              >
                <span>{tab.label}</span>
                {count !== undefined && count > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-slate-200/80 text-slate-700"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Refresh / Invalidate Button */}
        <button
          type="button"
          onClick={handleRefresh}
          disabled={isFetching}
          title="Refresh listings cache"
          className="p-2 rounded-xl border border-[#D9DED7] bg-white hover:bg-[#F5F1E8] text-slate-700 hover:text-[#28513D] transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw
            size={14}
            className={`text-[#28513D] ${isFetching ? "animate-spin" : ""}`}
          />
          <span className="font-bold text-[11px] hidden sm:inline">Refresh</span>
        </button>
      </div>

      {/* 2. SEARCH & FILTER TOOLBAR */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-[#D9DED7] shadow-2xs">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by PG name, owner, or mobile..."
            className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs text-[#17251D] placeholder:text-slate-400 bg-slate-50/60 focus:bg-white transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* City Filter */}
        <div className="flex items-center gap-2">
          <div className="relative shrink-0">
            <select
              value={selectedCity}
              onChange={(e) => {
                setSelectedCity(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 pr-8 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs font-medium text-slate-700 bg-slate-50/60 cursor-pointer appearance-none"
            >
              <option value="">All Cities</option>
              {cityOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <Filter
              size={12}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
          </div>

          {(searchQuery || selectedCity || activeTab !== "ALL") && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedCity("");
                setActiveTab("ALL");
                setPage(1);
              }}
              className="px-2.5 py-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 font-bold text-[11px] transition-all cursor-pointer whitespace-nowrap"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* 3. LISTINGS TABLE CONTAINER */}
      <div className="bg-white rounded-3xl border border-[#D9DED7] shadow-[0_4px_24px_rgba(40,95,73,0.06)] overflow-hidden">
        {isLoading ? (
          /* Loading Skeleton */
          <div className="p-8 space-y-4">
            <div className="h-6 bg-slate-100 rounded-xl animate-pulse w-48" />
            <div className="space-y-3">
              {[...Array(6)].map((_, i) => (
                <div
                  key={i}
                  className="h-14 bg-slate-50 rounded-2xl border border-slate-100 animate-pulse"
                />
              ))}
            </div>
          </div>
        ) : error ? (
          /* Error State */
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
              <XCircle size={24} />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-[#17251D]">
                Failed to load free listings
              </h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {extractApiErrorMessage(error, "Could not fetch listing records from the server.")}
              </p>
            </div>
            <button
              type="button"
              onClick={handleRefresh}
              className="px-4 py-2 rounded-xl bg-[#28513D] text-white font-bold text-xs shadow-md shadow-[#28513D]/20 hover:bg-[#19382A] transition-all cursor-pointer"
            >
              Try Again
            </button>
          </div>
        ) : filteredListings.length === 0 ? (
          /* Empty State */
          <div className="p-16 text-center space-y-3">
            <div className="w-14 h-14 rounded-3xl bg-[#F5F1E8] text-[#28513D] flex items-center justify-center mx-auto border border-[#D9DED7]">
              <Building2 size={28} />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-[#17251D]">
                No PG Listings Found
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {searchQuery || selectedCity || activeTab !== "ALL"
                  ? "No submissions matched your current search filters. Try adjusting your search query or city."
                  : "There are currently no free PG listings submitted on the platform."}
              </p>
            </div>
            {(searchQuery || selectedCity || activeTab !== "ALL") && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCity("");
                  setActiveTab("ALL");
                }}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-all cursor-pointer"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          /* Actual Table */
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#D9DED7] bg-[#F5F1E8]/80 text-[11px] font-bold text-slate-600 uppercase tracking-wider select-none">
                  <th className="py-3.5 px-4 font-bold text-[#28513D]">PG Name</th>
                  <th className="py-3.5 px-3">Owner</th>
                  <th className="py-3.5 px-3">Mobile Number</th>
                  <th className="py-3.5 px-3">City / Location</th>
                  <th className="py-3.5 px-3">Type</th>
                  <th className="py-3.5 px-3">Starting Rent</th>
                  <th className="py-3.5 px-3">PG Admin Match</th>
                  <th className="py-3.5 px-3">Submitted</th>
                  <th className="py-3.5 px-3">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9DED7]/60 text-xs">
                {filteredListings.map((listing) => {
                  const id = listing._id || listing.id || "";
                  const title = listing.pgName || listing.name || "Untitled PG";
                  const owner =
                    listing.ownerName ||
                    listing.contact?.ownerName ||
                    listing.contact?.name ||
                    "—";
                  const mobile =
                    listing.mobileNumber ||
                    listing.mobile ||
                    listing.phone ||
                    listing.contact?.phone ||
                    "—";
                  const city =
                    listing.city ||
                    listing.address?.city ||
                    listing.location ||
                    "—";
                  const street =
                    listing.address?.street ||
                    listing.address?.fullAddress ||
                    listing.address?.landmark ||
                    "";
                  const rent =
                    listing.startingRent ||
                    listing.rent ||
                    listing.minRent ||
                    listing.rentRange?.min;
                  const thumb =
                    listing.photos?.[0] || listing.images?.[0];
                  const submissionDate =
                    listing.submissionDate || listing.createdAt;

                  const match: MatchingRegisteredAdmin | undefined =
                    listing.matchingAdmin ||
                    listing.matchedAdmin ||
                    listing.matchingRegisteredAdmin ||
                    listing.pgAdminMatch;

                  const isApproved =
                    listing.status === "APPROVED" || listing.status === "CLAIMED";
                  const isRejected = listing.status === "REJECTED";
                  const isPending =
                    listing.status === "PENDING_APPROVAL" ||
                    listing.status === "PENDING";

                  return (
                    <tr
                      key={id}
                      onClick={() => handleOpenDetails(listing)}
                      className={`hover:bg-[#F5F1E8]/50 transition-colors cursor-pointer group ${
                        match ? "bg-amber-50/20" : ""
                      }`}
                    >
                      {/* PG Name */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl overflow-hidden bg-[#F5F1E8] border border-[#D9DED7] shrink-0 flex items-center justify-center">
                            {thumb ? (
                              <img
                                src={thumb}
                                alt={title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                              />
                            ) : (
                              <Building2
                                size={18}
                                className="text-[#28513D]/70"
                              />
                            )}
                          </div>
                          <div className="min-w-0">
                            <span className="font-bold text-[#17251D] group-hover:text-[#28513D] transition-colors truncate block max-w-[180px]">
                              {title}
                            </span>
                            {listing.roomSharingOptions && listing.roomSharingOptions.length > 0 && (
                              <span className="text-[10px] text-slate-400 truncate block">
                                {listing.roomSharingOptions.length} sharing option(s)
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Owner */}
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-1.5 text-slate-700 font-medium">
                          <User size={13} className="text-slate-400 shrink-0" />
                          <span className="truncate max-w-[130px]">{owner}</span>
                        </div>
                      </td>

                      {/* Mobile */}
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-1.5 font-mono">
                          <Phone size={12} className="text-slate-400 shrink-0" />
                          <span className="font-semibold text-slate-800">
                            {mobile}
                          </span>
                          {mobile !== "—" && (
                            <button
                              type="button"
                              onClick={(e) => handleCopyMobile(e, mobile)}
                              title="Copy mobile number"
                              className="text-slate-400 hover:text-slate-700 p-0.5 cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              {copiedMobile === mobile ? (
                                <Check size={11} className="text-[#28513D]" />
                              ) : (
                                <Copy size={11} />
                              )}
                            </button>
                          )}
                        </div>
                      </td>

                      {/* City / Location */}
                      <td className="py-3.5 px-3">
                        <div className="space-y-0.5">
                          <div className="font-bold text-slate-800 flex items-center gap-1">
                            <MapPin size={12} className="text-slate-400 shrink-0" />
                            <span>{city}</span>
                          </div>
                          {street && (
                            <div className="text-[10.5px] text-slate-400 truncate max-w-[140px]">
                              {street}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* PG Type */}
                      <td className="py-3.5 px-3">
                        <PGTypeBadge pgType={listing.pgType} size="sm" />
                      </td>

                      {/* Starting Rent */}
                      <td className="py-3.5 px-3 font-mono">
                        {rent ? (
                          <div>
                            <span className="font-bold text-[#28513D]">
                              ₹{rent.toLocaleString()}
                            </span>
                            <span className="text-[10px] text-slate-400">/mo</span>
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      {/* Registered PG Admin Match */}
                      <td className="py-3.5 px-3">
                        <AdminMatchBadge
                          match={match}
                          onClick={() => {
                            setModalListing(listing);
                            setIsCompareOpen(true);
                          }}
                          size="sm"
                        />
                      </td>

                      {/* Submission Date */}
                      <td className="py-3.5 px-3 text-slate-500 whitespace-nowrap">
                        {submissionDate ? (
                          <div className="flex items-center gap-1 text-[11px]">
                            <Calendar size={11} className="text-slate-400 shrink-0" />
                            <span>
                              {new Date(submissionDate).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                            </span>
                          </div>
                        ) : (
                          "—"
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-3">
                        <ListingStatusBadge status={listing.status} size="sm" />
                      </td>

                      {/* Actions */}
                      <td
                        className="py-3.5 px-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-end gap-1">
                          {/* View */}
                          <button
                            type="button"
                            onClick={() => handleOpenDetails(listing)}
                            title="View Full Details"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#28513D] hover:bg-[#F5F1E8] transition-colors cursor-pointer"
                          >
                            <Eye size={14} />
                          </button>

                          {/* Edit */}
                          <button
                            type="button"
                            onClick={() => {
                              setModalListing(listing);
                              setIsEditOpen(true);
                            }}
                            title="Edit Listing Details"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                          >
                            <Edit size={14} />
                          </button>

                          {/* Quick Approve (If Pending) */}
                          {isPending && (
                            <button
                              type="button"
                              onClick={(e) => handleQuickApprove(e, listing)}
                              disabled={isApproving}
                              title="Approve Listing"
                              className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                            >
                              <CheckCircle2 size={15} />
                            </button>
                          )}

                          {/* Quick Reject (If Pending or not rejected) */}
                          {!isRejected && (
                            <button
                              type="button"
                              onClick={() => {
                                setModalListing(listing);
                                setIsRejectOpen(true);
                              }}
                              title="Reject Listing"
                              className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 transition-colors cursor-pointer"
                            >
                              <XCircle size={15} />
                            </button>
                          )}

                          {/* Notify Owner on WhatsApp (If status === APPROVED) */}
                          {listing.status === "APPROVED" && (
                            <button
                              type="button"
                              onClick={() => notifyOwnerOnWhatsApp(id)}
                              disabled={notifyingListingId === id}
                              title="Notify Owner on WhatsApp"
                              aria-label="Notify Owner on WhatsApp"
                              className="p-1.5 rounded-lg text-[#1FB858] hover:bg-emerald-50 transition-colors cursor-pointer disabled:opacity-50"
                            >
                              {notifyingListingId === id ? (
                                <RefreshCw size={14} className="animate-spin" />
                              ) : (
                                <WhatsAppIcon size={15} />
                              )}
                            </button>
                          )}

                          {/* Quick Claim (If Approved) */}
                          {isApproved && !listing.claimedTenant && (
                            <button
                              type="button"
                              onClick={() => {
                                setModalListing(listing);
                                setIsClaimOpen(true);
                              }}
                              title="Link to Tenant Organization (Claim)"
                              className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                            >
                              <Link2 size={15} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* 4. PAGINATION FOOTER */}
        {!isLoading && !error && filteredListings.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 border-t border-[#D9DED7] bg-[#F5F1E8]/40 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <span>Rows per page:</span>
              <select
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
                className="px-2 py-1 rounded-lg border border-[#D9DED7] bg-white font-medium text-xs cursor-pointer focus:outline-none"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
              <span className="text-slate-400 ml-2">
                Showing {Math.min((page - 1) * limit + 1, totalItems)} to{" "}
                {Math.min(page * limit, totalItems)} of {totalItems} listings
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="p-1.5 rounded-lg border border-[#D9DED7] bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft size={15} />
              </button>

              <span className="px-2 font-semibold text-slate-700">
                Page {page} of {Math.max(1, totalPages)}
              </span>

              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="p-1.5 rounded-lg border border-[#D9DED7] bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 5. MODALS INTEGRATION */}
      {/* Details Modal */}
      <ListingDetailsModal
        isOpen={isDetailsOpen}
        onClose={() => {
          setIsDetailsOpen(false);
          setSelectedListingId(null);
        }}
        listingId={selectedListingId}
        onEdit={(l) => {
          setModalListing(l);
          setIsEditOpen(true);
        }}
        onReject={(l) => {
          setModalListing(l);
          setIsRejectOpen(true);
        }}
        onClaim={(l) => {
          setModalListing(l);
          setIsClaimOpen(true);
        }}
        onCompare={(l) => {
          setModalListing(l);
          setIsCompareOpen(true);
        }}
        onStatusUpdated={handleRefresh}
      />

      {/* Reject Modal */}
      <ListingRejectModal
        isOpen={isRejectOpen}
        onClose={() => {
          setIsRejectOpen(false);
          setModalListing(null);
        }}
        listing={modalListing}
        onSuccess={handleRefresh}
      />

      {/* Edit Modal */}
      <ListingEditModal
        isOpen={isEditOpen}
        onClose={() => {
          setIsEditOpen(false);
          setModalListing(null);
        }}
        listing={modalListing}
        onSuccess={handleRefresh}
      />

      {/* Claim Modal */}
      <ListingClaimModal
        isOpen={isClaimOpen}
        onClose={() => {
          setIsClaimOpen(false);
          setModalListing(null);
        }}
        listing={modalListing}
        onSuccess={handleRefresh}
      />

      {/* Duplicate Detection Compare Modal */}
      <ListingDuplicateCompareModal
        isOpen={isCompareOpen}
        onClose={() => {
          setIsCompareOpen(false);
          setModalListing(null);
        }}
        listing={modalListing}
        onClaim={() => {
          setIsClaimOpen(true);
        }}
        onReject={() => {
          setIsRejectOpen(true);
        }}
        onApprove={() => {
          if (modalListing) {
            handleQuickApprove({} as any, modalListing);
          }
        }}
      />

      {/* Post-Approval WhatsApp Share Prompt */}
      <ListingWhatsAppModal
        isOpen={whatsAppPromptState.isOpen}
        onClose={closeWhatsAppPrompt}
        listingTitle={whatsAppPromptState.listingTitle}
        whatsAppShareLink={whatsAppPromptState.whatsAppShareLink}
      />
    </div>
  );
};
