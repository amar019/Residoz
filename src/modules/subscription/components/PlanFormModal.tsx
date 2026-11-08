import React, { useState, useEffect } from "react";
import { CreditCard, AlertCircle, Loader2 } from "lucide-react";
import type { SubscriptionPlan, CreatePlanDTO, BillingCycle } from "../../../types/subscription.types";
import { Modal } from "../../../components/common/Modal";

interface PlanFormModalProps {
  plan: SubscriptionPlan | null;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreatePlanDTO) => Promise<void>;
  isProcessing: boolean;
}

export const PlanFormModal: React.FC<PlanFormModalProps> = ({
  plan,
  isOpen,
  onClose,
  onSubmit,
  isProcessing,
}) => {
  const [slug, setSlug] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [maxBeds, setMaxBeds] = useState<number>(25);
  const [maxProperties, setMaxProperties] = useState<number>(1);
  const [price, setPrice] = useState<number>(499);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("MONTHLY");
  const [durationDays, setDurationDays] = useState<number>(30);
  const [featuresText, setFeaturesText] = useState("");
  const [displayOrder, setDisplayOrder] = useState<number>(1);
  const [isActive, setIsActive] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (plan) {
      setSlug(plan.slug);
      setName(plan.name);
      setDescription(plan.description || "");
      setMaxBeds(plan.maxBeds);
      setMaxProperties(plan.maxProperties);
      setPrice(plan.price);
      setBillingCycle(plan.billingCycle);
      setDurationDays(plan.durationDays);
      setFeaturesText(plan.features?.join("\n") || "");
      setDisplayOrder(plan.displayOrder || 1);
      setIsActive(plan.isActive !== false);
    } else {
      setSlug("");
      setName("");
      setDescription("");
      setMaxBeds(25);
      setMaxProperties(1);
      setPrice(499);
      setBillingCycle("MONTHLY");
      setDurationDays(30);
      setFeaturesText("Up to 25 rentable beds\n1 Property management\nAutomated rent invoicing");
      setDisplayOrder(1);
      setIsActive(true);
    }
    setError(null);
  }, [plan, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanSlug = slug.trim().toLowerCase().replace(/\s+/g, "-");
    const cleanName = name.trim();
    if (!cleanSlug || !cleanName) {
      setError("Plan slug and name are required.");
      return;
    }

    const features = featuresText
      .split("\n")
      .map((f) => f.trim())
      .filter(Boolean);

    try {
      await onSubmit({
        slug: cleanSlug,
        name: cleanName,
        description: description.trim(),
        maxBeds: Number(maxBeds),
        maxProperties: Number(maxProperties),
        price: Number(price),
        billingCycle,
        durationDays: Number(durationDays),
        features,
        displayOrder: Number(displayOrder),
        isActive,
      });
      onClose();
    } catch (err: any) {
      setError(err?.message || "Failed to save plan tier.");
    }
  };

  const modalFooter = (
    <div className="flex items-center justify-end gap-3 w-full">
      <button
        type="button"
        onClick={onClose}
        disabled={isProcessing}
        className="px-4 py-2.5 rounded-xl border border-[#D9DED7] text-slate-700 text-xs font-semibold hover:bg-[#F5F1E8] transition cursor-pointer"
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={handleSubmit}
        disabled={isProcessing}
        className="px-5 py-2.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold shadow-md shadow-[#28513D]/20 flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
      >
        {isProcessing ? (
          <>
            <Loader2 size={14} className="animate-spin" />
            <span>Saving Tier...</span>
          </>
        ) : (
          <span>{plan ? "Update Tier" : "Create Tier"}</span>
        )}
      </button>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={plan ? "Edit Subscription Plan Tier" : "Create New Subscription Plan Tier"}
      subtitle="Configure pricing, bed limits, property quotas, and features"
      icon={CreditCard}
      maxWidth="max-w-2xl"
      preventClose={isProcessing}
      footer={modalFooter}
    >
      <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle size={15} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Plan Slug (Unique Identifier) <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. starter-monthly"
              value={slug}
              disabled={!!plan}
              onChange={(e) => setSlug(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] font-mono text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] bg-white disabled:bg-slate-50 transition shadow-2xs"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Display Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Starter Monthly"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] bg-white transition shadow-2xs"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">
            Description
          </label>
          <input
            type="text"
            placeholder="e.g. Perfect for single small PG properties up to 25 beds"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] bg-white transition shadow-2xs"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">Price (₹) *</label>
            <input
              type="number"
              min={0}
              required
              value={price}
              onChange={(e) => setPrice(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-[#D9DED7] text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] bg-white transition shadow-2xs"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">Max Beds *</label>
            <input
              type="number"
              min={1}
              required
              value={maxBeds}
              onChange={(e) => setMaxBeds(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-[#D9DED7] text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] bg-white transition shadow-2xs"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">Max Props *</label>
            <input
              type="number"
              min={1}
              required
              value={maxProperties}
              onChange={(e) => setMaxProperties(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-[#D9DED7] text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] bg-white transition shadow-2xs"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">Duration (Days) *</label>
            <input
              type="number"
              min={1}
              required
              value={durationDays}
              onChange={(e) => setDurationDays(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-[#D9DED7] text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] bg-white transition shadow-2xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Billing Cycle
            </label>
            <select
              value={billingCycle}
              onChange={(e) => setBillingCycle(e.target.value as BillingCycle)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] bg-white transition shadow-2xs cursor-pointer"
            >
              <option value="MONTHLY">MONTHLY</option>
              <option value="QUARTERLY">QUARTERLY</option>
              <option value="ANNUAL">ANNUAL</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Display Order
            </label>
            <input
              type="number"
              min={0}
              value={displayOrder}
              onChange={(e) => setDisplayOrder(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] bg-white transition shadow-2xs"
            />
          </div>
        </div>

        {/* Active / Inactive Status Toggle */}
        <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#F5F1E8] border border-[#D9DED7]">
          <div>
            <span className="text-xs font-bold text-slate-800 block">Plan Tier Status</span>
            <span className="text-[11px] text-slate-500">
              {isActive
                ? "Active — visible and available for PG admins to select"
                : "Inactive — hidden from PG admin subscription checkout"}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsActive(!isActive)}
            aria-label="Toggle plan active status"
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
              isActive ? "bg-[#28513D]" : "bg-slate-300"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                isActive ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">
            Features (One per line)
          </label>
          <textarea
            rows={4}
            value={featuresText}
            onChange={(e) => setFeaturesText(e.target.value)}
            placeholder="Up to 25 rentable beds&#10;1 Property management&#10;Automated rent invoicing"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] bg-white transition shadow-2xs"
          />
        </div>
      </form>
    </Modal>
  );
};
