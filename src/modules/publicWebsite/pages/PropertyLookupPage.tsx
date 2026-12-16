import React, { useState, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  ShieldCheck,
  Search,
  CheckCircle2,
  AlertTriangle,
  Building,
  MapPin,
  ArrowRight,
  RotateCcw,
  Sparkles,
  Info,
} from "lucide-react";
import { useLazyLookupPropertyByCodeQuery } from "../api/publicPgApi";
import { SeoHead } from "../../../components/common/SeoHead";

export const PropertyLookupPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCode = searchParams.get("code") || "";

  const [code, setCode] = useState(initialCode);
  const [triggerLookup, { data, isLoading, isError, error, isSuccess }] =
    useLazyLookupPropertyByCodeQuery();

  const handleLookup = (codeToSearch: string) => {
    const trimmed = codeToSearch.trim().toUpperCase();
    if (!trimmed) return;
    setSearchParams({ code: trimmed });
    triggerLookup(trimmed);
  };

  useEffect(() => {
    if (initialCode) {
      triggerLookup(initialCode.trim().toUpperCase());
    }
  }, [initialCode, triggerLookup]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleLookup(code);
  };

  const property = data?.data;

  // Analyze backend error status & code
  const errData = (error as any)?.data;
  const status = (error as any)?.status;
  const isNotFound =
    status === 404 ||
    errData?.error?.code === "PROPERTY_CODE_NOT_FOUND" ||
    errData?.message?.toLowerCase().includes("not found");
  const isInactive =
    status === 403 ||
    errData?.error?.code === "TENANT_INACTIVE" ||
    errData?.message?.toLowerCase().includes("inactive");

  return (
    <div className="min-h-screen bg-[#FDFCF8] py-8 sm:py-12">
      <SeoHead
        title="Verify PG Property Code | Residoz"
        description="Verify a registered PG property on Residoz using its unique property code before booking or onboarding."
        canonicalPath="/lookup"
      />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#28513D]/10 text-[#28513D] border border-[#28513D]/20">
            <ShieldCheck className="w-4 h-4" />
            <span>Public Verification Service</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-gray-900 tracking-tight font-display">
            Verify PG Property Code
          </h1>
          <p className="text-sm text-gray-600 max-w-xl mx-auto leading-relaxed">
            Joining a new paying guest accommodation? Confirm you have the official, active property details from the registered PG organization before registering.
          </p>
        </div>

        {/* Input Card */}
        <div className="bg-white rounded-3xl p-5 sm:p-8 border border-[#D9DED7] shadow-md space-y-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-700 block">
              Enter Property Code
            </label>
            <div className="flex flex-col sm:flex-row items-stretch gap-2.5">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="e.g. GREE7F2"
                  maxLength={16}
                  className="w-full px-4 py-3.5 rounded-2xl bg-gray-50 border border-[#D9DED7] text-base font-black tracking-widest text-gray-900 placeholder:font-normal placeholder:tracking-normal placeholder-gray-400 focus:bg-white focus:border-[#28513D] focus:outline-hidden transition-all uppercase"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading || !code.trim()}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-[#28513D] hover:bg-[#19382A] disabled:opacity-50 text-white text-sm font-bold shadow-xs hover:shadow transition-all active:scale-95"
              >
                <Search className="w-4 h-4" />
                <span>{isLoading ? "Verifying..." : "Verify Code"}</span>
              </button>
            </div>
          </form>

          <div className="flex items-center gap-2 text-xs text-gray-500 pt-2">
            <Info className="w-4 h-4 text-gray-400 shrink-0" />
            <span>Codes are case-insensitive and generated directly by registered PG hosts.</span>
          </div>
        </div>

        {/* Results Area */}
        {isLoading && (
          <div className="bg-white rounded-3xl p-8 border border-[#D9DED7] text-center animate-pulse space-y-3">
            <div className="w-12 h-12 bg-gray-200 rounded-full mx-auto" />
            <div className="h-5 bg-gray-200 rounded-md w-48 mx-auto" />
            <div className="h-4 bg-gray-200 rounded-md w-64 mx-auto" />
          </div>
        )}

        {/* Success Result */}
        {isSuccess && property && !isLoading && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-emerald-500 shadow-xl space-y-6 animate-page-enter">
            {/* Status chip */}
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Active & Verified Property</span>
              </div>
              <span className="font-mono text-xs font-bold px-3 py-1 bg-gray-100 rounded-lg text-gray-800 border">
                Code: {property.code}
              </span>
            </div>

            {/* Property summary */}
            <div className="space-y-2">
              <h2 className="text-2xl font-black text-gray-900 tracking-tight font-display">
                {property.name}
              </h2>
              <div className="flex items-center gap-3 text-xs text-gray-600 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full font-bold bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7]">
                  {property.pgType === "BOYS"
                    ? "Boys PG"
                    : property.pgType === "GIRLS"
                    ? "Girls PG"
                    : "Co-Living"}
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#28513D]" />
                  {property.address?.city}, {property.address?.state}
                </span>
              </div>
            </div>

            {/* Tenant Org Box */}
            <div className="p-4 rounded-2xl bg-[#FDFCF8] border border-[#D9DED7] space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                Operating Organization
              </span>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Building className="w-5 h-5 text-[#28513D] shrink-0" />
                  <span className="text-sm font-bold text-gray-900 truncate">
                    {property.tenant?.name || "Verified Organization"}
                  </span>
                </div>
                <span className="text-xs font-mono text-gray-500 shrink-0">
                  Org Code: {property.tenant?.code}
                </span>
              </div>
            </div>

            {/* Action buttons */}
            <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
              <Link
                to={`/pg/${property.propertyId}`}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold transition-all shadow-xs"
              >
                <span>View Full Listing & Vacancies</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <button
                type="button"
                onClick={() => {
                  setCode("");
                  setSearchParams({});
                }}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-2xl bg-white border border-[#D9DED7] hover:bg-gray-50 text-xs font-semibold text-gray-700 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Verify Another Code</span>
              </button>
            </div>
          </div>
        )}

        {/* Error State: 404 Not Found */}
        {isError && isNotFound && !isLoading && (
          <div className="bg-red-50 border border-red-200 rounded-3xl p-6 sm:p-8 space-y-4 animate-page-enter">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-base font-bold text-red-900">
                  Property Code Not Found
                </h3>
                <p className="text-xs text-red-700 leading-relaxed">
                  We could not find an active PG accommodation matching code{" "}
                  <span className="font-mono font-bold text-red-950">"{code}"</span>. Please confirm the code with your PG owner or warden and verify the spelling.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Error State: 403 Tenant Inactive */}
        {isError && isInactive && !isLoading && (
          <div className="bg-amber-50 border border-amber-200 rounded-3xl p-6 sm:p-8 space-y-4 animate-page-enter">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-base font-bold text-amber-900">
                  PG Organization Inactive
                </h3>
                <p className="text-xs text-amber-700 leading-relaxed">
                  The PG organization linked to property code{" "}
                  <span className="font-mono font-bold text-amber-950">"{code}"</span> is currently paused or inactive. Please contact the PG management directly.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Default Informational Banner when no search active */}
        {!isSuccess && !isError && !isLoading && (
          <div className="bg-white rounded-3xl p-6 border border-[#D9DED7] space-y-3">
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#28513D]" />
              <span>How does Property Verification work?</span>
            </h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              Every PG property registered on Residoz is assigned a unique alphanumeric code. When residents receive an invitation or rent receipt with this code, this public tool confirms the official property name, address, and registered operating tenant.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default PropertyLookupPage;
