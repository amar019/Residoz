import React, { useEffect, useState, useMemo } from "react";
import {
  Plus,
  RefreshCw,
  Loader2,
  CheckCircle2,
  PowerOff,
  Layers,
  Building2,
  BedDouble,
  Search,
  Check,
  Sparkles,
  Edit,
  Power,
  Copy,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../../Redux/store";
import {
  fetchAdminSubscriptionPlansThunk,
  createSubscriptionPlanThunk,
  updateSubscriptionPlanThunk,
} from "../superAdminSubscriptionSlice";
import { PlanFormModal } from "../components/PlanFormModal";
import type {
  SubscriptionPlan,
  CreatePlanDTO,
} from "../../../types/subscription.types";
import { showToastSuccess, showToastError } from "../../../lib/sweetalert";

export const SuperAdminPlansPage: React.FC = () => {
  const dispatch = useAppDispatch();

  // Modals state
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);
  const [isPlanFormModalOpen, setIsPlanFormModalOpen] = useState(false);
  const [togglingPlanId, setTogglingPlanId] = useState<string | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [cycleFilter, setCycleFilter] = useState<"ALL" | "MONTHLY" | "ANNUAL" | "QUARTERLY">("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");

  // Redux Subscription State
  const { plans, plansLastFetchedAt, isLoadingPlans, isProcessing } = useAppSelector(
    (state) => state.superAdminSubscription,
  );

  const loadData = () => {
    dispatch(fetchAdminSubscriptionPlansThunk());
  };

  useEffect(() => {
    const now = Date.now();
    const CACHE_TTL_MS = 60_000;
    if (plans.length === 0 || !plansLastFetchedAt || now - plansLastFetchedAt > CACHE_TTL_MS) {
      loadData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  const handleCopySlug = (slug: string) => {
    navigator.clipboard.writeText(slug);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(null), 2000);
    showToastSuccess("Plan slug copied to clipboard!");
  };

  const handlePlanSubmit = async (planData: CreatePlanDTO) => {
    try {
      if (editingPlan) {
        await dispatch(
          updateSubscriptionPlanThunk({ planId: editingPlan._id, planData }),
        ).unwrap();
        showToastSuccess(`Plan "${planData.name}" updated successfully!`);
      } else {
        await dispatch(createSubscriptionPlanThunk(planData)).unwrap();
        showToastSuccess(`Plan "${planData.name}" created successfully!`);
      }
      dispatch(fetchAdminSubscriptionPlansThunk());
    } catch (err: any) {
      showToastError("Failed to save plan tier", err);
      throw err;
    }
  };

  const handleTogglePlanStatus = async (plan: SubscriptionPlan) => {
    try {
      setTogglingPlanId(plan._id);
      const nextActiveState = plan.isActive === false ? true : false;
      await dispatch(
        updateSubscriptionPlanThunk({
          planId: plan._id,
          planData: { isActive: nextActiveState },
        }),
      ).unwrap();
      showToastSuccess(
        `Plan "${plan.name}" marked as ${nextActiveState ? "ACTIVE" : "INACTIVE"}.`,
      );
      dispatch(fetchAdminSubscriptionPlansThunk());
    } catch (err: any) {
      showToastError("Failed to update plan status", err);
    } finally {
      setTogglingPlanId(null);
    }
  };

  // Filtered & Searched plans
  const filteredPlans = useMemo(() => {
    return plans.filter((plan) => {
      // Cycle Filter
      if (cycleFilter !== "ALL" && plan.billingCycle !== cycleFilter) {
        return false;
      }

      // Status Filter
      if (statusFilter === "ACTIVE" && plan.isActive === false) {
        return false;
      }
      if (statusFilter === "INACTIVE" && plan.isActive !== false) {
        return false;
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = plan.name?.toLowerCase().includes(q);
        const matchesSlug = plan.slug?.toLowerCase().includes(q);
        const matchesDesc = plan.description?.toLowerCase().includes(q);
        const matchesFeatures = plan.features?.some((f) => f.toLowerCase().includes(q));
        if (!matchesName && !matchesSlug && !matchesDesc && !matchesFeatures) {
          return false;
        }
      }

      return true;
    });
  }, [plans, cycleFilter, statusFilter, searchQuery]);

  // Computed summary metrics
  const activeCount = plans.filter((p) => p.isActive !== false).length;
  const inactiveCount = plans.filter((p) => p.isActive === false).length;
  const maxBedCapacity = plans.length > 0 ? Math.max(...plans.map((p) => p.maxBeds || 0)) : 0;
  const annualCount = plans.filter((p) => p.billingCycle === "ANNUAL").length;

  return (
    <div className="w-full space-y-4 animate-in fade-in duration-150">
      {/* 1. Executive Command Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[#D9DED7]">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
            <span>Platform Governance</span>
            <span className="text-slate-300">/</span>
            <span className="text-[#28513D]">Subscription Architecture</span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-black text-[#17251D] tracking-tight">
              Subscription Plan Tiers
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7]">
              {plans.length} Configured Tiers
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              {activeCount} Live
            </span>
            {inactiveCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">
                {inactiveCount} Inactive
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5 max-w-3xl">
            Configure platform pricing structures, bed capacity ceilings, multi-property allowances, and feature entitlements for PG operators.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
          <button
            onClick={loadData}
            disabled={isLoadingPlans}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white border border-[#D9DED7] hover:bg-[#F5F1E8] hover:text-[#17251D] transition shadow-2xs cursor-pointer disabled:opacity-60"
            title="Sync latest plans from server"
          >
            <RefreshCw
              size={13}
              className={isLoadingPlans ? "animate-spin text-[#28513D]" : ""}
            />
            <span>Sync Catalog</span>
          </button>

          <button
            onClick={() => {
              setEditingPlan(null);
              setIsPlanFormModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold transition shadow-md shadow-[#28513D]/20 cursor-pointer"
          >
            <Plus size={15} />
            <span>Add Subscription Tier</span>
          </button>
        </div>
      </div>

      {/* 2. Executive KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Active Tiers */}
        <div className="bg-white p-4 rounded-2xl border border-[#D9DED7] shadow-2xs flex flex-col justify-between relative overflow-hidden group hover:border-[#28513D]/40 transition">
          <div className="flex items-center justify-between mb-2">
            <span className="p-2 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-700">
              <CheckCircle2 size={16} />
            </span>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
              Live
            </span>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">
              {activeCount}
            </div>
            <div className="text-xs font-semibold text-slate-500 mt-0.5">
              Active Plan Tiers
            </div>
          </div>
        </div>

        {/* Inactive / Hidden Tiers */}
        <div className="bg-white p-4 rounded-2xl border border-[#D9DED7] shadow-2xs flex flex-col justify-between relative overflow-hidden group hover:border-slate-300 transition">
          <div className="flex items-center justify-between mb-2">
            <span className="p-2 rounded-xl bg-slate-100 border border-slate-200 text-slate-600">
              <PowerOff size={16} />
            </span>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
              Hidden
            </span>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">
              {inactiveCount}
            </div>
            <div className="text-xs font-semibold text-slate-500 mt-0.5">
              Inactive / Draft Tiers
            </div>
          </div>
        </div>

        {/* Max Capacity Ceiling */}
        <div className="bg-white p-4 rounded-2xl border border-[#D9DED7] shadow-2xs flex flex-col justify-between relative overflow-hidden group hover:border-[#28513D]/40 transition">
          <div className="flex items-center justify-between mb-2">
            <span className="p-2 rounded-xl bg-indigo-50 border border-indigo-200/80 text-indigo-700">
              <BedDouble size={16} />
            </span>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200">
              Ceiling
            </span>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">
              {maxBedCapacity.toLocaleString()}
            </div>
            <div className="text-xs font-semibold text-slate-500 mt-0.5">
              Max Rentable Beds Limit
            </div>
          </div>
        </div>

        {/* Annual Plan Commitment */}
        <div className="bg-white p-4 rounded-2xl border border-[#D9DED7] shadow-2xs flex flex-col justify-between relative overflow-hidden group hover:border-[#28513D]/40 transition">
          <div className="flex items-center justify-between mb-2">
            <span className="p-2 rounded-xl bg-[#F5F1E8] border border-[#D9DED7] text-[#28513D]">
              <Sparkles size={16} />
            </span>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#28513D] bg-[#F5F1E8] px-2 py-0.5 rounded-full border border-[#D9DED7]">
              Annual Plans
            </span>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">
              {annualCount}
            </div>
            <div className="text-xs font-semibold text-slate-500 mt-0.5">
              Yearly Discounted Tiers
            </div>
          </div>
        </div>
      </div>

      {/* 3. Control Center Toolbar (Search & Filter Pills) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-3 sm:p-3.5 rounded-2xl border border-[#D9DED7] shadow-2xs">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search size={15} className="absolute left-3.5 top-3.5 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by plan name, slug, features..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-[#D9DED7] bg-[#F5F1E8]/40 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#28513D]/20 focus:border-[#28513D] focus:bg-white transition"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Billing Cycle Filter */}
          <div className="inline-flex p-1 rounded-xl bg-[#F5F1E8] border border-[#D9DED7]">
            {(["ALL", "MONTHLY", "ANNUAL"] as const).map((cycle) => (
              <button
                key={cycle}
                onClick={() => setCycleFilter(cycle)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  cycleFilter === cycle
                    ? "bg-white text-[#28513D] shadow-2xs"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                {cycle === "ALL" ? "All Cycles" : cycle.charAt(0) + cycle.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          {/* Status Filter */}
          <div className="inline-flex p-1 rounded-xl bg-[#F5F1E8] border border-[#D9DED7]">
            {(["ALL", "ACTIVE", "INACTIVE"] as const).map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  statusFilter === status
                    ? "bg-white text-[#28513D] shadow-2xs"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                {status === "ALL" ? "All Status" : status === "ACTIVE" ? "Active" : "Inactive"}
              </button>
            ))}
          </div>

          <span className="text-xs font-bold text-slate-500 ml-2">
            Showing {filteredPlans.length} of {plans.length} tiers
          </span>
        </div>
      </div>

      {/* 4. Plan Cards Grid Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 animate-in fade-in duration-200">
        {filteredPlans.map((plan) => {
          const isLive = plan.isActive !== false;
          return (
            <div
              key={plan._id}
              className={`bg-white rounded-3xl border transition-all duration-200 flex flex-col justify-between overflow-hidden shadow-xs hover:shadow-md ${
                isLive
                  ? "border-[#D9DED7] hover:border-[#28513D]/40"
                  : "border-slate-200 bg-slate-50/50 opacity-80"
              }`}
            >
              {/* Card Body */}
              <div className="p-6 space-y-4">
                {/* Status & Billing Cycle Pills */}
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                      isLive
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-slate-100 text-slate-600 border border-slate-200"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isLive ? "bg-emerald-500" : "bg-slate-400"
                      }`}
                    />
                    <span>{isLive ? "Active Tier" : "Inactive / Hidden"}</span>
                  </span>

                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#F5F1E8] text-[#28513D] border border-[#D9DED7]">
                    {plan.billingCycle}
                  </span>
                </div>

                {/* Plan Title & Slug */}
                <div>
                  <h3 className="text-xl font-black text-slate-900 tracking-tight">
                    {plan.name}
                  </h3>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="font-mono text-xs text-slate-400 bg-slate-50 px-2 py-0.5 rounded-lg border border-slate-200/60">
                      {plan.slug}
                    </span>
                    <button
                      onClick={() => handleCopySlug(plan.slug)}
                      className="text-slate-400 hover:text-slate-700 p-1 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                      title="Copy slug identifier"
                    >
                      {copiedSlug === plan.slug ? (
                        <Check size={12} className="text-emerald-600" />
                      ) : (
                        <Copy size={12} />
                      )}
                    </button>
                  </div>
                  {plan.description && (
                    <p className="text-xs text-slate-500 mt-2 line-clamp-2 leading-relaxed">
                      {plan.description}
                    </p>
                  )}
                </div>

                {/* Pricing Block */}
                <div className="pt-3 border-t border-slate-100">
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-black text-[#28513D]">
                      ₹{plan.price.toLocaleString("en-IN")}
                    </span>
                    <span className="text-xs font-bold text-slate-400">
                      /{plan.billingCycle?.toLowerCase()}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">
                    Valid for {plan.durationDays} days duration
                  </span>
                </div>

                {/* Quota Limits (Beds & Properties) */}
                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  <div className="p-3 rounded-2xl bg-[#F5F1E8]/60 border border-[#D9DED7] flex items-center gap-2.5 min-w-0">
                    <div className="p-2 rounded-xl bg-white border border-[#D9DED7] text-[#28513D] shrink-0">
                      <BedDouble size={16} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-black text-slate-900 leading-none truncate">
                        {plan.maxBeds}
                      </div>
                      <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-1 truncate">
                        Max Beds
                      </div>
                    </div>
                  </div>

                  <div className="p-3 rounded-2xl bg-[#F5F1E8]/60 border border-[#D9DED7] flex items-center gap-2.5 min-w-0">
                    <div className="p-2 rounded-xl bg-white border border-[#D9DED7] text-[#28513D] shrink-0">
                      <Building2 size={16} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-black text-slate-900 leading-none truncate">
                        {plan.maxProperties}
                      </div>
                      <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-1 truncate">
                        {plan.maxProperties === 1 ? "Property" : "Properties"}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Entitlements Checklist */}
                <div className="space-y-2 pt-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                    Features Included
                  </span>
                  <div className="space-y-1.5">
                    {plan.features?.slice(0, 4).map((f, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-2 text-xs text-slate-600"
                      >
                        <Check
                          size={13}
                          className="text-[#28513D] shrink-0 mt-0.5"
                        />
                        <span className="line-clamp-1 leading-tight">{f}</span>
                      </div>
                    ))}
                    {(plan.features?.length || 0) > 4 && (
                      <span className="text-[11px] font-bold text-[#28513D] block pt-1">
                        +{(plan.features?.length || 0) - 4} additional entitlements
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="p-4 bg-[#F5F1E8]/60 border-t border-[#D9DED7] flex items-center justify-between gap-2.5">
                {/* Activate / Deactivate Toggle */}
                <button
                  onClick={() => handleTogglePlanStatus(plan)}
                  disabled={togglingPlanId === plan._id || isProcessing}
                  className={`flex-1 py-2 px-3 rounded-xl border text-xs font-bold transition cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-50 ${
                    isLive
                      ? "border-rose-200 text-rose-700 hover:bg-rose-50"
                      : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                  }`}
                  title={
                    isLive
                      ? "Hide plan from PG admin checkout"
                      : "Make plan live in PG admin checkout"
                  }
                >
                  {togglingPlanId === plan._id ? (
                    <>
                      <Loader2 size={12} className="animate-spin" />
                      <span>Updating...</span>
                    </>
                  ) : isLive ? (
                    <>
                      <Power size={12} />
                      <span>Deactivate</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={12} />
                      <span>Activate</span>
                    </>
                  )}
                </button>

                {/* Edit Tier */}
                <button
                  onClick={() => {
                    setEditingPlan(plan);
                    setIsPlanFormModalOpen(true);
                  }}
                  disabled={isProcessing && editingPlan?._id === plan._id}
                  className="flex-1 py-2 px-3 rounded-xl bg-white border border-[#D9DED7] text-slate-800 hover:bg-slate-50 font-bold text-xs transition cursor-pointer inline-flex items-center justify-center gap-1.5 shadow-2xs disabled:opacity-60"
                >
                  {isProcessing && editingPlan?._id === plan._id ? (
                    <>
                      <Loader2 size={13} className="animate-spin text-[#28513D]" />
                      <span>Updating...</span>
                    </>
                  ) : (
                    <>
                      <Edit size={12} />
                      <span>Edit Tier</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Empty State */}
      {filteredPlans.length === 0 && (
        <div className="bg-white rounded-3xl border border-[#D9DED7] p-12 text-center shadow-xs">
          <div className="max-w-sm mx-auto space-y-3">
            <div className="p-3.5 bg-[#F5F1E8] border border-[#D9DED7] rounded-2xl w-fit mx-auto text-[#28513D]">
              <Layers size={28} />
            </div>
            <h4 className="text-base font-black text-slate-900">
              No Subscription Plans Found
            </h4>
            <p className="text-xs text-slate-500">
              No plans match your current search query or active filter settings.
            </p>
            <button
              onClick={() => {
                setSearchQuery("");
                setCycleFilter("ALL");
                setStatusFilter("ALL");
              }}
              className="mt-2 px-4 py-2 rounded-xl bg-[#28513D] text-white text-xs font-bold hover:bg-[#19382A] transition cursor-pointer shadow-xs"
            >
              Reset Filters
            </button>
          </div>
        </div>
      )}

      {/* 5. Plan Form Modal (POST /plans & PATCH /plans/:planId) */}
      <PlanFormModal
        plan={editingPlan}
        isOpen={isPlanFormModalOpen}
        onClose={() => {
          setIsPlanFormModalOpen(false);
          setEditingPlan(null);
        }}
        onSubmit={handlePlanSubmit}
        isProcessing={isProcessing}
      />
    </div>
  );
};

export default SuperAdminPlansPage;
