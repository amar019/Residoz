import React, { useState, useEffect, useMemo } from "react";
import {
  Building2,
  Search,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { Modal } from "../../../../components/common/Modal";
import type { Listing } from "../../../../types/listing.types";
import type { TenantDetails } from "../../../../types/management.types";
import { useClaimListingMutation } from "../../../../Redux/services/residozApi";
import { getTenantsAPI } from "../../superAdminAPI";
import { showToastSuccess, showToastError } from "../../../../lib/sweetalert";
import { extractApiErrorMessage } from "../../../../utils/apiErrorHandler";
import { getListingMobile } from "./listingUtils";
import { formatPhoneDisplay } from "../../../../utils/phoneUtils";

interface ListingClaimModalProps {
  isOpen: boolean;
  onClose: () => void;
  listing: Listing | null;
  onSuccess?: () => void;
}

export const ListingClaimModal: React.FC<ListingClaimModalProps> = ({
  isOpen,
  onClose,
  listing,
  onSuccess,
}) => {
  const [claimListing, { isLoading: isClaiming }] = useClaimListingMutation();
  const [tenants, setTenants] = useState<TenantDetails[]>([]);
  const [isLoadingTenants, setIsLoadingTenants] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTenantId, setSelectedTenantId] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Fetch tenants when modal opens
  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setSelectedTenantId("");
      setSearchQuery("");

      const loadTenants = async () => {
        setIsLoadingTenants(true);
        try {
          const res = await getTenantsAPI();
          if (res.success && Array.isArray(res.data)) {
            setTenants(res.data);
            // If the listing has a matchingAdmin with tenantId, preselect it!
            const suggestedTenantId =
              listing?.matchingAdmin?.tenantId ||
              listing?.matchingAdmin?.tenant?._id ||
              listing?.matchedAdmin?.tenantId ||
              listing?.matchedAdmin?.tenant?._id;
            if (suggestedTenantId) {
              setSelectedTenantId(suggestedTenantId);
            }
          }
        } catch (err: unknown) {
          setErrorMsg(extractApiErrorMessage(err, "Failed to load platform tenants"));
        } finally {
          setIsLoadingTenants(false);
        }
      };

      loadTenants();
    }
  }, [isOpen, listing]);

  const filteredTenants = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return tenants;
    return tenants.filter(
      (t) =>
        t.name?.toLowerCase().includes(q) ||
        t.code?.toLowerCase().includes(q) ||
        t.contactMobile?.toLowerCase().includes(q)
    );
  }, [tenants, searchQuery]);

  if (!listing) return null;

  const listingTitle = listing.pgName || listing.name || "Untitled PG";
  const listingId = listing._id || listing.id || "";
  const selectedTenant = tenants.find((t) => (t._id || (t as any).id) === selectedTenantId);

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTenantId) {
      setErrorMsg("Please select a target Tenant organization.");
      return;
    }

    setErrorMsg(null);

    try {
      const res = await claimListing({
        listingId,
        payload: { tenantId: selectedTenantId },
      }).unwrap();

      if (res.success || res) {
        showToastSuccess(
          "Listing Claimed",
          `"${listingTitle}" has been successfully linked to ${selectedTenant?.name || "the tenant"}.`
        );
        onSuccess?.();
        onClose();
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to claim listing");
      setErrorMsg(msg);
      showToastError("Claim Failed", msg);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="max-w-lg"
      title={
        <div className="flex items-center gap-2.5 text-[#17251D]">
          <div className="w-8 h-8 rounded-xl bg-[#28513D]/10 text-[#28513D] flex items-center justify-center border border-[#28513D]/20 shrink-0">
            <Building2 size={18} />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#17251D]">
              Link Listing to Tenant Organization
            </h3>
            <p className="text-xs text-slate-500 font-normal">
              Assign approved public submission to an onboarded PG Tenant
            </p>
          </div>
        </div>
      }
    >
      <form onSubmit={handleClaim} className="p-5 sm:p-6 space-y-4 font-sans text-xs">
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-2">
            <AlertCircle size={15} className="shrink-0 mt-0.5 text-rose-600" />
            <span className="text-xs leading-relaxed">{errorMsg}</span>
          </div>
        )}

        {/* Listing Header Preview */}
        <div className="p-3.5 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
              Public Listing
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#28513D]/10 text-[#28513D] border border-[#28513D]/20">
              Ready for Claim
            </span>
          </div>
          <div className="text-sm font-bold text-[#17251D]">{listingTitle}</div>
          <div className="text-xs text-slate-600 flex flex-wrap gap-x-3 gap-y-1">
            <span>Location: {listing.city || listing.address?.city || "—"}</span>
            <span>Owner: {listing.ownerName || listing.contact?.name || "—"}</span>
            <span>Mobile: {getListingMobile(listing) || "—"}</span>
          </div>
        </div>

        {/* Tenant Search */}
        <div className="space-y-1.5">
          <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wide">
            Select Registered Tenant Organization
          </label>
          <div className="relative">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by tenant name, code, or mobile..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] text-xs text-[#17251D] bg-white"
            />
          </div>
        </div>

        {/* Tenants List */}
        <div className="border border-[#D9DED7] rounded-2xl max-h-56 overflow-y-auto divide-y divide-slate-100 bg-white">
          {isLoadingTenants ? (
            <div className="p-6 text-center text-slate-500 flex flex-col items-center gap-2">
              <RefreshCw size={18} className="animate-spin text-[#28513D]" />
              <span>Loading tenant organizations...</span>
            </div>
          ) : filteredTenants.length === 0 ? (
            <div className="p-6 text-center text-slate-400">
              No tenant organizations match your search.
            </div>
          ) : (
            filteredTenants.map((tenant) => {
              const tid = tenant._id || (tenant as any).id;
              const isSelected = selectedTenantId === tid;

              return (
                <div
                  key={tid}
                  onClick={() => setSelectedTenantId(tid)}
                  className={`p-3 flex items-center justify-between cursor-pointer transition-all ${
                    isSelected
                      ? "bg-[#F5F1E8] border-l-4 border-l-[#28513D]"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-[#17251D]">
                        {tenant.name}
                      </span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7]">
                        {tenant.code}
                      </span>
                    </div>
                    {tenant.contactMobile && (
                      <div className="text-[11px] text-slate-500 flex items-center gap-1">
                        <Phone size={11} />
                        <span>{formatPhoneDisplay(tenant.contactMobile)}</span>
                      </div>
                    )}
                  </div>

                  <div className="shrink-0 pl-2">
                    <input
                      type="radio"
                      name="selectedTenant"
                      checked={isSelected}
                      onChange={() => setSelectedTenantId(tid)}
                      className="accent-[#28513D] w-4 h-4 cursor-pointer"
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Selected Tenant Confirmation Note */}
        {selectedTenant && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-start gap-2">
            <ShieldCheck size={16} className="shrink-0 mt-0.5 text-[#28513D]" />
            <div className="text-xs space-y-0.5">
              <div className="font-bold">
                Selected: {selectedTenant.name} ({selectedTenant.code})
              </div>
              <p className="text-[11px] text-emerald-700 leading-normal">
                This listing will be linked to this tenant organization. The tenant's PG Admins
                will be able to manage this property.
              </p>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            disabled={isClaiming}
            className="px-4 py-2 rounded-xl border border-[#D9DED7] text-slate-700 hover:bg-slate-50 font-bold text-xs transition-all disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isClaiming || !selectedTenantId}
            className="px-4.5 py-2 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-[#28513D]/20 transition-all disabled:opacity-50 cursor-pointer"
          >
            {isClaiming ? (
              <>
                <RefreshCw size={13} className="animate-spin" />
                <span>Claiming...</span>
              </>
            ) : (
              <>
                <CheckCircle2 size={14} />
                <span>Confirm & Claim Listing</span>
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};

