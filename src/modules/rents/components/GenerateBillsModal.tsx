import React, { useState } from "react";
import {
  X,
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-lg w-full overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-orange-600 to-amber-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center text-white">
              <FileCheck2 size={22} />
            </div>
            <div>
              <h2 className="text-base font-bold">Generate Monthly Rent Bills</h2>
              <p className="text-xs text-orange-100">
                Auto-calculate dues and issue invoices for active residents
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1.5 rounded-xl hover:bg-white/20 text-white/90 hover:text-white transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Workflow Callout */}
          <div className="p-3.5 bg-orange-50 border border-orange-200/80 rounded-2xl flex items-start gap-3">
            <ShieldCheck className="text-orange-600 shrink-0 mt-0.5" size={18} />
            <div className="text-xs text-orange-900 space-y-1">
              <p className="font-semibold">Automated Bed Financials & Duplicate Protection</p>
              <p className="text-orange-800 leading-relaxed">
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
              Billing Period (YYYY-MM) *
            </label>
            <div className="relative">
              <input
                type="month"
                value={monthPeriod}
                onChange={(e) => setMonthPeriod(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-sm font-semibold text-slate-800 bg-slate-50/50"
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
                    ? "bg-orange-500 text-white border-orange-500 shadow-sm shadow-orange-500/20"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                All Properties
              </button>
              <button
                type="button"
                onClick={() => setScope("PROPERTY")}
                className={`py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer text-center ${
                  scope === "PROPERTY"
                    ? "bg-orange-500 text-white border-orange-500 shadow-sm shadow-orange-500/20"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                Single Property
              </button>
              <button
                type="button"
                onClick={() => setScope("RESIDENT")}
                className={`py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer text-center ${
                  scope === "RESIDENT"
                    ? "bg-orange-500 text-white border-orange-500 shadow-sm shadow-orange-500/20"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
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
                Select Property *
              </label>
              <div className="relative">
                <select
                  value={selectedPropertyId}
                  onChange={(e) => setSelectedPropertyId(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-sm font-medium text-slate-800 bg-white"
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
                Select Resident *
              </label>
              <div className="relative">
                <select
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-sm font-medium text-slate-800 bg-white"
                >
                  <option value="">-- Choose Resident User --</option>
                  {residents.map((u) => {
                    const fullName = u.profile
                      ? `${u.profile.firstName} ${u.profile.lastName}`.trim()
                      : "Resident";
                    return (
                      <option key={u._id} value={u._id}>
                        {fullName} ({u.mobile})
                      </option>
                    );
                  })}
                </select>
                <User className="absolute right-3.5 top-3 text-slate-400 pointer-events-none" size={16} />
              </div>
            </div>
          )}

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-md shadow-orange-600/20 flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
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
      </div>
    </div>
  );
};
