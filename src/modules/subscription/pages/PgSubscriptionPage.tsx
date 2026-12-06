import React, { useEffect, useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import {
  CreditCard,
  Sparkles,
  BedDouble,
  Building2,
  Clock,
  History,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
  FileText,
  ShieldCheck,
  AlertCircle,
  ChevronRight,
  Copy,
  Check,
  CheckCircle,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../../Redux/store";
import {
  fetchSubscriptionStatusThunk,
  fetchSubscriptionPlansThunk,
  fetchPaymentHistoryThunk,
} from "../subscriptionSlice";
import { SubscriptionStatusBadge } from "../components/SubscriptionStatusBadge";
import { UpiPaymentIntentModal } from "../components/UpiPaymentIntentModal";
import type { SubscriptionPlan, BillingCycle } from "../../../types/subscription.types";
import { showToastSuccess } from "../../../lib/sweetalert";
import { formatDueDate } from "../../../utils/dateUtils";

interface PgSubscriptionPageProps {
  defaultTab?: "plans" | "history";
}

export const PgSubscriptionPage: React.FC<PgSubscriptionPageProps> = ({
  defaultTab = "plans",
}) => {
  const dispatch = useAppDispatch();
  const [searchParams, setSearchParams] = useSearchParams();

  // Tab State: 'plans' | 'history'
  const urlTab = searchParams.get("tab");
  const initialTab = urlTab || defaultTab;
  const [activeTab, setActiveTab] = useState<"plans" | "history">(
    initialTab === "history" ? "history" : "plans",
  );

  useEffect(() => {
    const resolved = urlTab || defaultTab;
    setActiveTab(resolved === "history" ? "history" : "plans");
  }, [urlTab, defaultTab]);

  // Billing Cycle Filter for plans - defaults cleanly to MONTHLY so user is not confused by mixed cards
  const [selectedCycle, setSelectedCycle] = useState<BillingCycle | "ALL">("MONTHLY");

  // Status Filter for history
  const [historyStatusFilter, setHistoryStatusFilter] = useState<string>("ALL");

  // Modal State
  const [selectedPlanForPayment, setSelectedPlanForPayment] = useState<SubscriptionPlan | null>(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);

  // Copied indicator for history UTRs
  const [copiedUtr, setCopiedUtr] = useState<string | null>(null);

  // Redux Subscription State
  const {
    statusData,
    plans,
    history,
    statusLastFetchedAt,
    plansLastFetchedAt,
    historyLastFetchedAt,
    isLoading,
  } = useAppSelector((state) => state.subscription);

  const loadData = () => {
    dispatch(fetchSubscriptionStatusThunk());
    dispatch(fetchSubscriptionPlansThunk());
    dispatch(fetchPaymentHistoryThunk());
  };

  useEffect(() => {
    const now = Date.now();
    const CACHE_TTL_MS = 60_000;
    if (!statusData || !statusLastFetchedAt || now - statusLastFetchedAt > CACHE_TTL_MS) {
      dispatch(fetchSubscriptionStatusThunk());
    }
    if (plans.length === 0 || !plansLastFetchedAt || now - plansLastFetchedAt > CACHE_TTL_MS) {
      dispatch(fetchSubscriptionPlansThunk());
    }
    if (!historyLastFetchedAt || now - historyLastFetchedAt > CACHE_TTL_MS) {
      dispatch(fetchPaymentHistoryThunk());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  const handleTabChange = (tab: "plans" | "history") => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const handleOpenPayment = (plan: SubscriptionPlan) => {
    setSelectedPlanForPayment(plan);
    setIsPaymentModalOpen(true);
  };

  const handleCopyUtr = (utr: string) => {
    navigator.clipboard.writeText(utr);
    setCopiedUtr(utr);
    setTimeout(() => setCopiedUtr(null), 2000);
    showToastSuccess("UTR copied to clipboard!");
  };

  const usage = statusData?.usage || { configuredBeds: 0, activeProperties: 0 };
  const currentPlan = statusData?.currentPlan;
  const recommendedPlan = statusData?.recommendedPlan;
  const maxAllowedBeds = currentPlan?.maxBeds;
  const maxAllowedProperties = currentPlan?.maxProperties;
  const bedPercentage = maxAllowedBeds
    ? Math.min(100, Math.round((usage.configuredBeds / maxAllowedBeds) * 100))
    : null;
  const availableBeds = maxAllowedBeds
    ? Math.max(0, maxAllowedBeds - usage.configuredBeds)
    : null;

  // Real recommended plan: either directly from API or dynamically matched from live plans catalog
  const dynamicRecommended = useMemo(() => {
    if (recommendedPlan) return recommendedPlan;
    if (!plans || plans.length === 0) return null;
    return (
      plans.find(
        (p) =>
          p.maxBeds >= usage.configuredBeds &&
          p.maxProperties >= usage.activeProperties,
      ) || plans[0]
    );
  }, [recommendedPlan, plans, usage]);

  // Filtered plans
  const filteredPlans = useMemo(() => {
    let list = [...plans];
    if (selectedCycle !== "ALL") {
      list = list.filter((p) => p.billingCycle === selectedCycle);
    }
    return list.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0) || a.price - b.price);
  }, [plans, selectedCycle]);

  // Filtered history
  const filteredHistory = useMemo(() => {
    if (historyStatusFilter === "ALL") return history;
    return history.filter((h) => h.status === historyStatusFilter);
  }, [history, historyStatusFilter]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* 1. Page Header & Live Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#D9DED7]">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
            <span>Finance & Billing</span>
            <span>/</span>
            <span className="text-[#28513D]">Plan Management</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#17251D] tracking-tight">
              Subscription & Billing
            </h1>
            {statusData && <SubscriptionStatusBadge status={statusData.status} size="lg" />}
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
            Monitor real-time bed capacity limits, renew platform access via one-tap UPI, and inspect verification records.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadData}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white border border-[#D9DED7] hover:bg-[#F5F1E8] hover:text-[#17251D] transition shadow-2xs cursor-pointer disabled:opacity-60"
          >
            <RefreshCw size={14} className={isLoading ? "animate-spin text-[#28513D]" : ""} />
            <span>Sync Status</span>
          </button>
        </div>
      </div>

      {/* 2. Review In-Progress Notification (Rule 5 Protected) */}
      {statusData?.pendingPayment && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#FFF7E8] border border-[#F1D9AC] shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4 animate-in fade-in">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#B7791F]/15 border border-[#F1D9AC] text-[#B7791F] flex items-center justify-center shrink-0 shadow-2xs">
              <Clock size={22} className="animate-spin text-[#B7791F]" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#76521F] uppercase tracking-wide">
                  Payment Verification In Progress
                </span>
              </div>
              <p className="text-xs text-[#76521F]/90 leading-relaxed">
                Your payment of <strong className="text-[#76521F]">₹{statusData.pendingPayment.amount}</strong> (UTR:{" "}
                <span className="font-mono font-bold bg-white px-2 py-0.5 rounded-md border border-[#F1D9AC] text-[#76521F]">
                  {statusData.pendingPayment.utrNumber}
                </span>
                ) has been submitted successfully and is now awaiting verification by our Super Admin team.{" "}
                <span className="text-[#24543D] font-medium">
                  Your current tier <strong>{currentPlan?.name || "Active Plan"}</strong> ({usage.configuredBeds} beds) and all management operations remain <strong>100% active</strong>.
                </span>
              </p>
            </div>
          </div>
          <button
            onClick={() => handleTabChange("history")}
            className="px-4 py-2 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold transition shadow-xs shrink-0 cursor-pointer"
          >
            View Verification Status
          </button>
        </div>
      )}

      {/* 3. Executive Status Overview Bar (3 Balanced Cards) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* Card 1: Current Plan & Expiry Countdown */}
        <div className="bg-white rounded-3xl p-6 border border-[#D9DED7] shadow-xs flex flex-col justify-between relative overflow-hidden">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Active Organization Plan
              </span>
              <span className="text-xs font-bold text-[#28513D] bg-[#F5F1E8] px-2.5 py-1 rounded-full border border-[#D9DED7]">
                {statusData?.status === "TRIAL" ? "Free Access" : "Paid Tier"}
              </span>
            </div>

            <div>
              <h3 className="text-xl font-black text-[#17251D]">
                {currentPlan?.name || (statusData?.status === "TRIAL" ? "Platform Trial Access" : "No Active Plan")}
              </h3>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                {currentPlan?.description || (statusData?.status === "TRIAL"
                  ? "Active trial access. Explore available subscription tiers below to configure limits."
                  : "No active plan tier is currently assigned to this organization.")}
              </p>
            </div>

            {/* Countdown Badge */}
            <div className="p-3.5 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] flex items-center justify-between">
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Validity Remaining</span>
                <span className="text-lg font-black text-[#28513D]">
                  {statusData?.daysRemaining ?? 0} Days Left
                </span>
              </div>
              <div className="text-right text-[11px] text-slate-500">
                <span>Renews/Expires on</span>
                <div className="font-semibold text-slate-800">
                  {statusData?.status === "TRIAL"
                    ? formatDueDate(statusData?.trialEndDate)
                    : formatDueDate(statusData?.currentPeriodEnd)}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-[11px] text-slate-500 flex items-center gap-1">
              <ShieldCheck size={14} className="text-[#28513D]" />
              <span>Rule 4 Early Stacking</span>
            </span>
            <button
              onClick={() => handleTabChange("plans")}
              className="text-xs font-bold text-[#28513D] hover:text-[#19382A] flex items-center gap-1 group cursor-pointer"
            >
              <span>Renew / Upgrade</span>
              <ChevronRight size={14} className="transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </div>

        {/* Card 2: Capacity Health & Bed Quotas (Rule 1 & Rule 2) */}
        <div className="bg-white rounded-3xl p-6 border border-[#D9DED7] shadow-xs flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Capacity & Resource Health
              </span>
              <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full border border-emerald-200">
                Zero Data Loss
              </span>
            </div>

            {/* Rentable Beds Meter */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-800 flex items-center gap-1.5">
                  <BedDouble size={16} className="text-[#28513D]" />
                  <span>Configured Beds (Rule 1)</span>
                </span>
                <span className="font-extrabold text-slate-900">
                  {usage.configuredBeds} {maxAllowedBeds ? `/ ${maxAllowedBeds} Beds` : "Beds Configured"}
                </span>
              </div>
              <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${(bedPercentage ?? 0) >= 90
                    ? "bg-rose-500"
                    : (bedPercentage ?? 0) >= 75
                      ? "bg-amber-500"
                      : "bg-[#28513D]"
                    }`}
                  style={{ width: `${bedPercentage ?? (usage.configuredBeds > 0 ? 100 : 0)}%` }}
                />
              </div>
              <div className="flex justify-between items-center text-[11px] text-slate-400">
                <span>
                  {availableBeds !== null
                    ? `${availableBeds} beds remaining to add`
                    : `${usage.configuredBeds} beds actively configured`}
                </span>
                <span className="font-bold text-slate-600">
                  {bedPercentage !== null ? `${bedPercentage}% capacity` : "Trial Allocation"}
                </span>
              </div>
            </div>

            {/* Properties Meter */}
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                <Building2 size={16} className="text-[#28513D]" />
                <span>Active Properties (Rule 3)</span>
              </span>
              <span className="text-xs font-bold text-slate-900 bg-[#F5F1E8] px-2.5 py-1 rounded-xl border border-[#D9DED7]">
                {usage.activeProperties} {maxAllowedProperties ? `of ${maxAllowedProperties} allowed` : "properties active"}
              </span>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 text-[11px] text-slate-500 flex items-center gap-1.5">
            <CheckCircle size={14} className="text-[#28513D] shrink-0" />
            <span>All rentable beds count (Available, Occupied, Reserved, Maintenance)</span>
          </div>
        </div>

        {/* Card 3: Intelligent Plan Matcher Recommendation */}
        <div className="bg-gradient-to-br from-[#F5F1E8] via-[#FAF2EB] to-white rounded-3xl p-6 border border-[#D9DED7] shadow-xs flex flex-col justify-between relative overflow-hidden">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold bg-[#28513D] text-white shadow-xs uppercase tracking-wider">
                <Sparkles size={12} />
                <span>Smart Recommendation</span>
              </span>
              <span className="text-xs font-extrabold text-[#28513D]">
                Save More
              </span>
            </div>

            <div>
              <h4 className="text-lg font-black text-[#17251D]">
                {dynamicRecommended ? dynamicRecommended.name : "Custom Capacity Match"}
              </h4>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                {dynamicRecommended ? (
                  <>
                    Matched dynamically for your <strong>{usage.configuredBeds} configured beds</strong> and{" "}
                    <strong>{usage.activeProperties} active {usage.activeProperties === 1 ? "property" : "properties"}</strong>.
                  </>
                ) : (
                  "Browse available subscription tiers below to pick the perfect plan for your property portfolio."
                )}
              </p>
            </div>

            {dynamicRecommended ? (
              <div className="p-3 bg-white/90 backdrop-blur-xs rounded-2xl border border-[#D9DED7] space-y-1 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Tier Pricing:</span>
                  <strong className="text-base font-extrabold text-[#28513D]">
                    {dynamicRecommended.price}
                    <span className="text-xs font-normal text-slate-500"> / {dynamicRecommended.durationDays} Days</span>
                  </strong>
                </div>
                <div className="flex justify-between items-center text-[11px] text-slate-600">
                  <span>Bed Allowance:</span>
                  <span className="font-bold text-slate-900">Up to {dynamicRecommended.maxBeds} Beds</span>
                </div>
              </div>
            ) : (
              <div className="p-3 bg-white/90 rounded-2xl border border-[#D9DED7] text-xs text-slate-600">
                Explore our catalog of active subscription plans below.
              </div>
            )}
          </div>

          <div className="mt-5">
            {dynamicRecommended ? (
              <button
                onClick={() => handleOpenPayment(dynamicRecommended)}
                className="w-full py-2.5 px-4 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold shadow-md shadow-[#28513D]/20 flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <span>Select & Pay via UPI</span>
                <ArrowRight size={14} />
              </button>
            ) : (
              <button
                onClick={() => handleTabChange("plans")}
                className="w-full py-2.5 px-4 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold shadow-md shadow-[#28513D]/20 flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <span>Browse All Plans</span>
                <ArrowRight size={14} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 4. Tab Navigation (Plans Catalog vs Payment History) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
        <div className="inline-flex p-1.5 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] gap-1 shadow-2xs">
          <button
            onClick={() => handleTabChange("plans")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${activeTab === "plans"
              ? "bg-[#28513D] text-white shadow-xs shadow-[#28513D]/20"
              : "text-slate-600 hover:text-[#17251D] hover:bg-white/60"
              }`}
          >
            <CreditCard size={15} />
            <span>Available Subscription Tiers</span>
          </button>

          <button
            onClick={() => handleTabChange("history")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${activeTab === "history"
              ? "bg-[#28513D] text-white shadow-xs shadow-[#28513D]/20"
              : "text-slate-600 hover:text-[#17251D] hover:bg-white/60"
              }`}
          >
            <History size={15} />
            <span>Payment & Verification History</span>
            {history.length > 0 && (
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${activeTab === "history" ? "bg-white/20 text-white" : "bg-[#D9DED7] text-slate-700"
                  }`}
              >
                {history.length}
              </span>
            )}
          </button>
        </div>

        {/* Quick Status Filter for History Tab */}
        {activeTab === "history" && (
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <span className="text-slate-500 text-xs font-medium">Filter by:</span>
            <select
              value={historyStatusFilter}
              onChange={(e) => setHistoryStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-[#D9DED7] bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#28513D]"
            >
              <option value="ALL">All Statuses</option>
              <option value="APPROVED">Approved Only</option>
              <option value="PENDING_VERIFICATION">Under Review</option>
              <option value="REJECTED">Rejected Only</option>
            </select>
          </div>
        )}
      </div>

      {/* 5. TAB 1: Available Plans Grid */}
      {activeTab === "plans" && (
        <div className="space-y-6 animate-in fade-in">
          {/* Centered Modern SaaS Billing Cycle Switch */}
          <div className="flex flex-col items-center justify-center pt-1 pb-3 space-y-2.5">
            <div className="inline-flex items-center p-1.5 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] shadow-2xs">
              <button
                type="button"
                onClick={() => setSelectedCycle("MONTHLY")}
                className={`px-6 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${selectedCycle === "MONTHLY"
                  ? "bg-[#28513D] text-white shadow-xs shadow-[#28513D]/25"
                  : "text-slate-600 hover:text-[#17251D] hover:bg-white/60"
                  }`}
              >
                Monthly Plans
              </button>

              {plans.some((p) => p.billingCycle === "QUARTERLY") && (
                <button
                  type="button"
                  onClick={() => setSelectedCycle("QUARTERLY")}
                  className={`px-5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${selectedCycle === "QUARTERLY"
                    ? "bg-[#28513D] text-white shadow-xs shadow-[#28513D]/25"
                    : "text-slate-600 hover:text-[#17251D] hover:bg-white/60"
                    }`}
                >
                  Quarterly
                </button>
              )}

              <button
                type="button"
                onClick={() => setSelectedCycle("ANNUAL")}
                className={`flex items-center gap-2 px-6 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${selectedCycle === "ANNUAL"
                  ? "bg-[#28513D] text-white shadow-xs shadow-[#28513D]/25"
                  : "text-slate-600 hover:text-[#17251D] hover:bg-white/60"
                  }`}
              >
                <span>Annual Plans</span>
                <span
                  className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full transition ${selectedCycle === "ANNUAL"
                    ? "bg-white text-[#28513D]"
                    : "bg-[#28513D]/10 text-[#28513D]"
                    }`}
                >
                  Save ~17% (2 Mo Free)
                </span>
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>
                {selectedCycle === "MONTHLY"
                  ? "Standard month-to-month billing. Upgrade, downgrade, or change anytime."
                  : selectedCycle === "ANNUAL"
                    ? "Commit annually for maximum cost efficiency with 2 months free."
                    : "Displaying all available billing tiers."}
              </span>
              {selectedCycle !== "ALL" ? (
                <>
                  <span className="text-slate-300">•</span>
                  <button
                    type="button"
                    onClick={() => setSelectedCycle("ALL")}
                    className="text-[11px] font-semibold text-slate-400 hover:text-[#28513D] underline cursor-pointer"
                  >
                    View all tiers
                  </button>
                </>
              ) : (
                <>
                  <span className="text-slate-300">•</span>
                  <button
                    type="button"
                    onClick={() => setSelectedCycle("MONTHLY")}
                    className="text-[11px] font-semibold text-[#28513D] hover:underline cursor-pointer"
                  >
                    Back to Monthly
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPlans.map((plan) => {
              const isRecommended =
                recommendedPlan?._id === plan._id || recommendedPlan?.slug === plan.slug;
              const isCurrent = currentPlan?._id === plan._id || currentPlan?.slug === plan.slug;
              const isTrial = statusData?.status === "TRIAL";
              const isDowngradeBlocked =
                Boolean(usage) &&
                (usage.configuredBeds > plan.maxBeds || usage.activeProperties > plan.maxProperties);
              const isUpgrade =
                !isCurrent &&
                !isTrial &&
                !isDowngradeBlocked &&
                ((plan.price > (currentPlan?.price || 0)) || (plan.maxBeds > (currentPlan?.maxBeds || 0)));
              const isAnnual = plan.billingCycle === "ANNUAL";
              const monthlyEquivalent = isAnnual ? Math.round(plan.price / 12) : null;

              return (
                <div
                  key={plan._id}
                  className={`bg-white rounded-3xl p-6 sm:p-7 border flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 hover:shadow-xl relative overflow-hidden ${isDowngradeBlocked
                    ? "border-amber-200 bg-slate-50/50 opacity-90"
                    : isRecommended
                      ? "border-[#28513D] ring-2 ring-[#28513D]/15 shadow-md"
                      : isCurrent
                        ? "border-[#D9DED7] bg-[#FBF6F0]/40"
                        : "border-[#D9DED7] shadow-xs"
                    }`}
                >
                  {/* Floating Badges */}
                  <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      {plan.billingCycle}
                    </span>

                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      {isRecommended && (
                        <span className="inline-flex items-center gap-1 bg-[#28513D] text-white text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider shadow-xs">
                          <Sparkles size={11} /> Recommended
                        </span>
                      )}

                      {isCurrent && (
                        <span className="bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7] text-[10px] font-bold px-3 py-1 rounded-full uppercase">
                          Current Plan
                        </span>
                      )}

                      {isDowngradeBlocked && (
                        <span className="bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase flex items-center gap-1">
                          <AlertCircle size={11} /> Downgrade Blocked
                        </span>
                      )}

                      {isUpgrade && !isRecommended && (
                        <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase flex items-center gap-1">
                          <Sparkles size={11} /> Prorated Upgrade
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xl font-black text-[#17251D]">{plan.name}</h3>
                    <p className="text-xs text-slate-500 mt-1 min-h-[32px] line-clamp-2">
                      {plan.description || "Complete enterprise PG operation, invoicing, and management suite."}
                    </p>

                    {/* Price Header */}
                    <div className="my-5 pb-5 border-b border-slate-100">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-4xl font-black text-[#17251D] tracking-tight">
                          {plan.price}
                        </span>
                        <span className="text-xs text-slate-500 font-medium">
                          / {plan.billingCycle.toLowerCase()} ({plan.durationDays} Days)
                        </span>
                      </div>
                      {monthlyEquivalent && (
                        <div className="text-[11px] font-bold text-emerald-700 mt-1">
                          Equivalent to ₹{monthlyEquivalent}/month • Billed annually
                        </div>
                      )}
                    </div>

                    {/* Capacity Highlights */}
                    <div className="space-y-3 mb-6">
                      <div className="p-3 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700 flex items-center gap-2">
                          <BedDouble size={16} className="text-[#28513D]" />
                          Rentable Beds
                        </span>
                        <strong className="text-slate-900 font-bold">Up to {plan.maxBeds} Beds</strong>
                      </div>

                      <div className="p-3 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7] flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700 flex items-center gap-2">
                          <Building2 size={16} className="text-[#28513D]" />
                          Allowed Properties
                        </span>
                        <strong className="text-slate-900 font-bold">
                          {plan.maxProperties} {plan.maxProperties === 1 ? "Property" : "Properties"}
                        </strong>
                      </div>
                    </div>

                    {/* Edge Case 4 Downgrade Alert inside Card */}
                    {isDowngradeBlocked && (
                      <div className="mb-6 p-3 rounded-2xl bg-rose-50/90 border border-rose-200 text-rose-800 text-[11px] space-y-1">
                        <div className="font-bold flex items-center gap-1.5 text-rose-900">
                          <AlertCircle size={14} className="shrink-0 text-rose-600" />
                          <span>Exceeds Current Allocation</span>
                        </div>
                        <p className="leading-snug">
                          You are currently using <strong>{usage.configuredBeds} beds</strong> & <strong>{usage.activeProperties} properties</strong> (tier maximum: {plan.maxBeds} beds / {plan.maxProperties} props). Deallocate beds first to downgrade.
                        </p>
                      </div>
                    )}

                    {/* Features List */}
                    <div className="space-y-2.5 text-xs text-slate-600 mb-8">
                      {plan.features?.map((feature, idx) => (
                        <div key={idx} className="flex items-start gap-2.5">
                          <CheckCircle2 size={15} className="text-[#28513D] shrink-0 mt-0.5" />
                          <span className="leading-snug">{feature}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Primary Action Button */}
                  <button
                    onClick={() => !isDowngradeBlocked && handleOpenPayment(plan)}
                    disabled={isDowngradeBlocked}
                    className={`w-full py-3 px-4 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 transition shadow-sm ${isDowngradeBlocked
                      ? "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
                      : isRecommended
                        ? "bg-[#28513D] hover:bg-[#19382A] text-white shadow-md shadow-[#28513D]/20 cursor-pointer"
                        : "bg-[#17251D] hover:bg-black text-white cursor-pointer"
                      }`}
                  >
                    {isDowngradeBlocked ? (
                      <>
                        <AlertCircle size={14} />
                        <span>Cannot Downgrade (Over Quota)</span>
                      </>
                    ) : isCurrent ? (
                      <>
                        <span>Renew Plan (Stack Validity)</span>
                        <ArrowRight size={14} />
                      </>
                    ) : isTrial ? (
                      <>
                        <span>Upgrade from Free Trial</span>
                        <ArrowRight size={14} />
                      </>
                    ) : isUpgrade ? (
                      <>
                        <span>Upgrade Tier (Instant Access)</span>
                        <ArrowRight size={14} />
                      </>
                    ) : (
                      <>
                        <span>Choose Plan & Pay via UPI</span>
                        <ArrowRight size={14} />
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          {filteredPlans.length === 0 && !isLoading && (
            <div className="p-12 text-center bg-white rounded-3xl border border-[#D9DED7] text-slate-500 text-xs">
              No active subscription plans matching the selected filter.
            </div>
          )}
        </div>
      )}

      {/* 6. TAB 2: Payment & Verification History */}
      {activeTab === "history" && (
        <div className="bg-white rounded-3xl border border-[#D9DED7] shadow-xs overflow-hidden animate-in fade-in">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[#17251D]">
                Offline UPI Payment Submissions & Invoices
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Every transaction reference is verified against bank statement records.
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-500">
              {filteredHistory.length} records found
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5F1E8] text-slate-600 uppercase font-bold text-[11px] border-b border-[#D9DED7]">
                <tr>
                  <th className="py-4 px-6">Date & Time</th>
                  <th className="py-4 px-6">Plan Tier</th>
                  <th className="py-4 px-6">Amount</th>
                  <th className="py-4 px-6">12-Digit Bank UTR</th>
                  <th className="py-4 px-6">Lifecycle Status</th>
                  <th className="py-4 px-6">Super Admin Review</th>
                  <th className="py-4 px-6 text-right">Proof Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredHistory.map((item) => (
                  <tr key={item._id} className="hover:bg-[#F5F1E8]/60 transition-colors">
                    <td className="py-4 px-6 font-medium text-slate-900 whitespace-nowrap">
                      {new Date(item.createdAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>

                    <td className="py-4 px-6">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <strong className="text-slate-900">{item.planId?.name || "Subscription Plan"}</strong>
                        {item.isUpgrade && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            Upgrade
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400 font-medium block">
                        {item.planId?.durationDays} Days Duration
                      </span>
                    </td>

                    <td className="py-4 px-6 whitespace-nowrap">
                      <div className="font-extrabold text-[#28513D] text-sm">
                        ₹{item.amount}.00
                      </div>
                      {item.unusedCredit && item.unusedCredit > 0 ? (
                        <span className="text-[10px] text-emerald-700 block font-semibold">
                          (₹{item.unusedCredit.toFixed(2)} credit applied)
                        </span>
                      ) : null}
                    </td>

                    <td className="py-4 px-6">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-slate-900 bg-[#F5F1E8] px-2.5 py-1 rounded-xl border border-[#D9DED7] tracking-wider">
                          {item.utrNumber}
                        </span>
                        <button
                          onClick={() => handleCopyUtr(item.utrNumber)}
                          className="p-1 hover:bg-slate-200 rounded-lg text-slate-500 transition cursor-pointer"
                          title="Copy UTR Number"
                        >
                          {copiedUtr === item.utrNumber ? (
                            <Check size={14} className="text-emerald-600" />
                          ) : (
                            <Copy size={14} />
                          )}
                        </button>
                      </div>
                    </td>

                    <td className="py-4 px-6 whitespace-nowrap">
                      <SubscriptionStatusBadge status={item.status} size="sm" />
                    </td>

                    <td className="py-4 px-6">
                      {item.status === "APPROVED" ? (
                        <div className="space-y-0.5">
                          <span className="text-emerald-700 font-bold flex items-center gap-1">
                            <CheckCircle2 size={13} />
                            Verified & Extended
                          </span>
                          {item.adminNotes && (
                            <span className="text-[11px] text-slate-500 italic block">
                              "{item.adminNotes}"
                            </span>
                          )}
                        </div>
                      ) : item.status === "REJECTED" ? (
                        <div className="space-y-0.5 text-rose-600">
                          <span className="font-bold flex items-center gap-1">
                            <AlertCircle size={13} />
                            Payment Rejected
                          </span>
                          <span className="text-[11px] block">{item.rejectionReason}</span>
                        </div>
                      ) : (
                        <span className="text-blue-600 font-semibold flex items-center gap-1.5 animate-pulse">
                          <Clock size={13} />
                          Awaiting Bank Check
                        </span>
                      )}
                    </td>

                    <td className="py-4 px-6 text-right whitespace-nowrap">
                      {item.paymentScreenshotUrl ? (
                        <a
                          href={item.paymentScreenshotUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#28513D] hover:text-[#19382A] hover:underline cursor-pointer"
                        >
                          <FileText size={14} />
                          <span>View Proof</span>
                        </a>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}

                {filteredHistory.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-16 text-center text-slate-400 text-xs">
                      No payment history records found matching the filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 7. Dynamic Payment Intent & Verification Modal */}
      <UpiPaymentIntentModal
        plan={selectedPlanForPayment}
        isOpen={isPaymentModalOpen}
        onClose={() => {
          setIsPaymentModalOpen(false);
          setSelectedPlanForPayment(null);
        }}
        usage={usage}
      />
    </div>
  );
};

export default PgSubscriptionPage;
