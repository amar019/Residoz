import React, { useState } from "react";
import {
  Calendar,
  Building2,
  User,
  ShieldCheck,
  AlertTriangle,
  Loader2,
  FileCheck2,
} from "lucide-react";
import type { Property } from "../../../types/property.types";
import type { PgResidentUser } from "../../../types/management.types";
import type { GenerateRentBillsDTO } from "../../../types/rent.types";
import { generateRentBillsAPI } from "../rentsAPI";
import { extractApiErrorMessage } from "../../../utils/apiErrorHandler";
import { showSuccessAlert, showErrorAlert, showToastSuccess } from "../../../lib/sweetalert";
import { Modal } from "../../../components/common/Modal";
import { formatPhoneDisplay } from "../../../utils/phoneUtils";

interface GenerateBillsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  properties: Property[];
  residents: PgResidentUser[];
  defaultMonthPeriod?: string;
}

export const GenerateBillsModal: React.FC<GenerateBillsModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  properties,
  residents,
  defaultMonthPeriod,
}) => {
  // Current month default in "YYYY-MM"
  const getCurrentMonthPeriod = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    return `${year}-${month}`;
  };

  const [monthPeriod, setMonthPeriod] = useState<string>(
    defaultMonthPeriod || getCurrentMonthPeriod()
  );
  const [scope, setScope] = useState<"ALL" | "PROPERTY" | "RESIDENT">("ALL");
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>("");
  const [selectedUserId, setSelectedUserId] = useState<string>("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!monthPeriod || !/^\d{4}-\d{2}$/.test(monthPeriod)) {
      setErrorMessage("Please enter a valid month period format (YYYY-MM), e.g. 2026-10.");
      return;
    }

    if (scope === "PROPERTY" && !selectedPropertyId) {
      setErrorMessage("Please select a property to generate bills for.");
      return;
    }

    if (scope === "RESIDENT" && !selectedUserId) {
      setErrorMessage("Please select a resident user.");
      return;
    }

    const payload: GenerateRentBillsDTO = {
      monthPeriod,
      propertyId: scope === "PROPERTY" ? selectedPropertyId : undefined,
      userId: scope === "RESIDENT" ? selectedUserId : undefined,
    };

    setIsSubmitting(true);
    try {
      const res = await generateRentBillsAPI(payload);
      if (res.success) {
        const genCount = res.data?.generatedCount ?? res.data?.bills?.length ?? 0;
        const skipCount = res.data?.skippedCount ?? 0;

        showToastSuccess("Rent Bills Processed", `Period ${monthPeriod}`);
        showSuccessAlert(
          "Bills Generation Complete",
          `<div class="text-left space-y-2 mt-2">
            <p class="text-slate-700"><strong>Period:</strong> ${monthPeriod}</p>
            <p class="text-emerald-700 font-semibold">✓ Newly Generated Bills: ${genCount}</p>
            ${
              skipCount > 0
                ? `<p class="text-amber-700 font-medium">ℹ Skipped Duplicates (Already Billed): ${skipCount}</p>`
                : ""
            }
            <p class="text-xs text-slate-500 mt-2">Financial settings were loaded directly from occupied beds with duplicate protection applied.</p>
          </div>`
        );
        onSuccess();
        onClose();
      } else {
        setErrorMessage(res.message || "Failed to generate rent bills.");
      }
    } catch (err: unknown) {
      const msg = extractApiErrorMessage(err, "Failed to generate monthly rent bills");
      setErrorMessage(msg);
      showErrorAlert("Generation Failed", msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Generate Monthly Rent Bills"
      subtitle="Auto-calculate dues and issue invoices for active residents"
      icon={FileCheck2}
      maxWidth="max-w-lg"
      preventClose={isSubmitting}
    >
      <form onSubmit={handleSubmit} className="p-6 space-y-5">
        {/* Workflow Callout */}
        <div className="p-3.5 bg-[#F5F1E8] border border-[#D9DED7] rounded-2xl flex items-start gap-3">
          <ShieldCheck className="text-[#28513D] shrink-0 mt-0.5" size={18} />
          <div className="text-xs text-slate-800 space-y-1">
            <p className="font-bold text-[#17251D]">Automated Bed Financials & Duplicate Protection</p>
            <p className="text-slate-600 leading-relaxed">
              Rent, maintenance, and due dates are automatically drawn from occupied bed agreement terms. Residents who already have an invoice for this period are safely protected against duplicate billing.
            </p>
          </div>
        </div>

        {errorMessage && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs flex items-center gap-2">
            <AlertTriangle size={16} className="text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Month Period Field */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
            Billing Period (YYYY-MM) <span className="text-rose-500">*</span>
          </label>
          <div className="relative">
            <input
              type="month"
              value={monthPeriod}
              onChange={(e) => setMonthPeriod(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] text-sm font-semibold text-slate-800 bg-white"
            />
            <Calendar className="absolute right-3.5 top-3 text-slate-400 pointer-events-none" size={16} />
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Example: 2026-10 for October 2026
          </p>
        </div>

        {/* Generation Scope */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
            Billing Scope
          </label>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setScope("ALL")}
              className={`py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer text-center ${
                scope === "ALL"
                  ? "bg-[#28513D] text-white border-[#28513D] shadow-sm shadow-[#28513D]/20"
                  : "bg-white text-slate-700 border-[#D9DED7] hover:bg-[#F5F1E8]"
              }`}
            >
              All Properties
            </button>
            <button
              type="button"
              onClick={() => setScope("PROPERTY")}
              className={`py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer text-center ${
                scope === "PROPERTY"
                  ? "bg-[#28513D] text-white border-[#28513D] shadow-sm shadow-[#28513D]/20"
                  : "bg-white text-slate-700 border-[#D9DED7] hover:bg-[#F5F1E8]"
              }`}
            >
              Single Property
            </button>
            <button
              type="button"
              onClick={() => setScope("RESIDENT")}
              className={`py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer text-center ${
                scope === "RESIDENT"
                  ? "bg-[#28513D] text-white border-[#28513D] shadow-sm shadow-[#28513D]/20"
                  : "bg-white text-slate-700 border-[#D9DED7] hover:bg-[#F5F1E8]"
              }`}
            >
              Single Resident
            </button>
          </div>
        </div>

        {/* Conditional Property Selector */}
        {scope === "PROPERTY" && (
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Select Property <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <select
                value={selectedPropertyId}
                onChange={(e) => setSelectedPropertyId(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] text-sm font-medium text-slate-800 bg-white"
              >
                <option value="">-- Choose PG Property --</option>
                {properties.map((prop) => (
                  <option key={prop._id} value={prop._id}>
                    {prop.name} ({prop.pgType})
                  </option>
                ))}
              </select>
              <Building2 className="absolute right-3.5 top-3 text-slate-400 pointer-events-none" size={16} />
            </div>
          </div>
        )}

        {/* Conditional Resident Selector */}
        {scope === "RESIDENT" && (
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Select Resident <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D9DED7] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 focus:border-[#28513D] text-sm font-medium text-slate-800 bg-white"
              >
                <option value="">-- Choose Resident User --</option>
                {residents.map((u) => {
                  const fullName = u.profile
                    ? `${u.profile.firstName} ${u.profile.lastName}`.trim()
                    : "Resident";
                  return (
                    <option key={u._id} value={u._id}>
                      {fullName} ({formatPhoneDisplay(u.mobile)})
                    </option>
                  );
                })}
              </select>
              <User className="absolute right-3.5 top-3 text-slate-400 pointer-events-none" size={16} />
            </div>
          </div>
        )}

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#D9DED7]">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2.5 rounded-xl border border-[#D9DED7] text-slate-700 hover:bg-[#F5F1E8] text-xs font-semibold transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2.5 rounded-xl bg-[#28513D] hover:bg-[#19382A] text-white text-xs font-bold shadow-md shadow-[#28513D]/20 flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                Generating Bills...
              </>
            ) : (
              <>
                <FileCheck2 size={15} />
                Run Generation
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};
