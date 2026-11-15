import React, { useState, useMemo } from "react";
import { CreditCard, ArrowUpRight, AlertTriangle, CheckCircle2 } from "lucide-react";

interface RentRealizationChartProps {
  expectedRent: number;
  collectedRent: number;
  pendingRent: number;
  collectionRate: number;
  totalInvoices: number;
  paidInvoices: number;
  partiallyPaidInvoices: number;
  pendingInvoices: number;
  overdueInvoices: number;
  overdueAmount: number;
  monthLabel: string;
  isLoading?: boolean;
  onNavigateInvoices?: (status?: string) => void;
}

interface InvoiceSegment {
  id: "paid" | "partial" | "pending" | "overdue";
  statusParam?: string;
  label: string;
  count: number;
  percentage: number;
  color: string;
  hoverColor: string;
}

const formatINR = (val?: number | null): string => {
  const num = typeof val === "number" && !isNaN(val) ? val : 0;
  return `₹${num.toLocaleString("en-IN")}`;
};

export const RentRealizationChart: React.FC<RentRealizationChartProps> = ({
  expectedRent,
  collectedRent,
  pendingRent,
  collectionRate,
  totalInvoices,
  paidInvoices,
  partiallyPaidInvoices,
  pendingInvoices,
  overdueInvoices,
  overdueAmount,
  monthLabel,
  isLoading = false,
  onNavigateInvoices,
}) => {
  const [activeSegment, setActiveSegment] = useState<string | null>(null);

  const clampedRate = useMemo(() => {
    if (isNaN(collectionRate)) return 0;
    return Math.min(100, Math.max(0, collectionRate));
  }, [collectionRate]);

  // Invoice status slices
  const invoiceSegments: InvoiceSegment[] = useMemo(() => {
    if (totalInvoices <= 0) return [];

    const raw = [
      {
        id: "paid" as const,
        statusParam: "PAID",
        label: "Paid",
        count: Math.max(0, paidInvoices),
        color: "#10B981", // Emerald
        hoverColor: "#059669",
      },
      {
        id: "partial" as const,
        statusParam: "PARTIAL",
        label: "Partial",
        count: Math.max(0, partiallyPaidInvoices),
        color: "#3B82F6", // Blue
        hoverColor: "#2563EB",
      },
      {
        id: "pending" as const,
        statusParam: "PENDING",
        label: "Pending",
        count: Math.max(0, pendingInvoices),
        color: "#F59E0B", // Amber
        hoverColor: "#D97706",
      },
      {
        id: "overdue" as const,
        statusParam: "OVERDUE",
        label: "Overdue",
        count: Math.max(0, overdueInvoices),
        color: "#E11D48", // Rose
        hoverColor: "#BE123C",
      },
    ];

    return raw.map((item) => ({
      ...item,
      percentage: totalInvoices > 0 ? (item.count / totalInvoices) * 100 : 0,
    }));
  }, [totalInvoices, paidInvoices, partiallyPaidInvoices, pendingInvoices, overdueInvoices]);

  const activeInvoiceData = useMemo(() => {
    if (!activeSegment) return null;
    return invoiceSegments.find((s) => s.id === activeSegment) || null;
  }, [activeSegment, invoiceSegments]);

  return (
    <div className="bg-white rounded-xl sm:rounded-2xl border border-[#EDE8DA] p-4 sm:p-5 shadow-[0_1px_3px_rgba(0,0,0,0.02)] flex flex-col justify-between transition-shadow">
      {/* Header */}
      <div>
        <div className="flex items-center justify-between pb-3 border-b border-[#EDE8DA]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#EAF4EF] text-[#28513D] border border-[#C5DCCE] flex items-center justify-center font-bold text-xs shrink-0">
              <CreditCard size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#17251D] leading-tight">Rent Realization</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Cashflow realization for {monthLabel}
              </p>
            </div>
          </div>
          {onNavigateInvoices && (
            <button
              type="button"
              onClick={() => onNavigateInvoices()}
              className="text-xs font-bold text-[#28513D] hover:underline flex items-center gap-1 cursor-pointer select-none"
            >
              <span>Invoices</span>
              <ArrowUpRight size={13} />
            </button>
          )}
        </div>

        {/* Content Area */}
        {isLoading ? (
          <div className="py-8 space-y-4">
            <div className="grid grid-cols-3 gap-2.5">
              <div className="h-16 bg-slate-100 rounded-xl animate-pulse" />
              <div className="h-16 bg-slate-100 rounded-xl animate-pulse" />
              <div className="h-16 bg-slate-100 rounded-xl animate-pulse" />
            </div>
            <div className="h-4 bg-slate-100 rounded animate-pulse" />
            <div className="h-4 bg-slate-100 rounded animate-pulse" />
          </div>
        ) : (
          <div className="pt-3.5 space-y-3.5">
            {/* 3 Metric Summary Boxes */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-2.5">
              <div className="p-2.5 rounded-xl bg-[#F5F1E8] border border-[#EDE8DA]">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Expected
                </span>
                <span className="text-sm sm:text-base font-black text-slate-900 mt-0.5 block truncate">
                  {formatINR(expectedRent)}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
                <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">
                  Collected
                </span>
                <span className="text-sm sm:text-base font-black text-emerald-800 mt-0.5 block truncate">
                  {formatINR(collectedRent)}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80">
                <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">
                  Pending
                </span>
                <span className="text-sm sm:text-base font-black text-amber-900 mt-0.5 block truncate">
                  {formatINR(pendingRent)}
                </span>
              </div>
            </div>

            {/* Collection Realization Bar */}
            <div className="space-y-1.5 p-3 rounded-xl bg-[#F5F1E8]/70 border border-[#EDE8DA]">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-600">Realization Rate</span>
                <span className="text-[#28513D] font-black">
                  {clampedRate.toFixed(1)}% Realized
                </span>
              </div>
              <div className="h-2.5 w-full bg-slate-200 rounded-full overflow-hidden flex shadow-2xs">
                <div
                  style={{ width: `${clampedRate}%` }}
                  className="h-full bg-[#28513D] rounded-full transition-all duration-500 ease-out"
                  title={`Collected: ${formatINR(collectedRent)} (${clampedRate.toFixed(1)}%)`}
                />
              </div>
            </div>

            {/* Segmented Invoice Status Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold uppercase tracking-wider text-slate-500">
                  Invoice Status Distribution ({totalInvoices} Invoices)
                </span>
                {activeInvoiceData && (
                  <span
                    className="font-bold text-[10px] px-1.5 py-0.2 rounded transition"
                    style={{ color: activeInvoiceData.color }}
                  >
                    {activeInvoiceData.label}: {activeInvoiceData.count} (
                    {activeInvoiceData.percentage.toFixed(0)}%)
                  </span>
                )}
              </div>

              {totalInvoices > 0 ? (
                <>
                  {/* Segmented Progress Bar */}
                  <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden flex gap-0.5 p-0.5 border border-[#EDE8DA]">
                    {invoiceSegments.map((seg) => {
                      if (seg.count <= 0) return null;
                      const isHovered = activeSegment === seg.id;
                      return (
                        <div
                          key={seg.id}
                          onMouseEnter={() => setActiveSegment(seg.id)}
                          onMouseLeave={() => setActiveSegment(null)}
                          onClick={() => onNavigateInvoices && onNavigateInvoices(seg.statusParam)}
                          className={`h-full rounded-full transition-all duration-200 cursor-pointer ${
                            isHovered ? "brightness-110 scale-y-110" : ""
                          }`}
                          style={{
                            width: `${seg.percentage}%`,
                            backgroundColor: isHovered ? seg.hoverColor : seg.color,
                          }}
                          title={`${seg.label}: ${seg.count} invoices (${seg.percentage.toFixed(1)}%)`}
                        />
                      );
                    })}
                  </div>

                  {/* Interactive Legend Badges */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1 text-xs">
                    {invoiceSegments.map((seg) => (
                      <button
                        type="button"
                        key={seg.id}
                        onMouseEnter={() => setActiveSegment(seg.id)}
                        onMouseLeave={() => setActiveSegment(null)}
                        onClick={() => onNavigateInvoices && onNavigateInvoices(seg.statusParam)}
                        className={`p-1.5 rounded-lg border flex items-center justify-between text-[11px] transition cursor-pointer select-none ${
                          activeSegment === seg.id
                            ? "bg-[#F5F1E8] border-[#D9DED7] shadow-2xs"
                            : "bg-[#F5F1E8]/40 border-[#EDE8DA]/70 hover:bg-[#F5F1E8]"
                        }`}
                      >
                        <span className="flex items-center gap-1 font-semibold text-slate-700">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: seg.color }}
                          />
                          <span>{seg.label}</span>
                        </span>
                        <span className="font-bold text-[#17251D]">{seg.count}</span>
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <div className="p-2 rounded-lg bg-[#F5F1E8] text-[11px] text-slate-500 text-center">
                  No invoices generated for this billing month.
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Footer Notice */}
      <div className="pt-3 border-t border-[#EDE8DA] mt-2">
        {overdueAmount > 0 ? (
          <div className="flex items-center justify-between text-[11px] text-rose-800 bg-rose-50/70 border border-rose-200/80 px-2.5 py-1.5 rounded-lg">
            <span className="flex items-center gap-1.5 truncate">
              <AlertTriangle size={13} className="text-rose-600 shrink-0" />
              <span className="truncate">
                Overdue: <b>{formatINR(overdueAmount)}</b> ({overdueInvoices} account{overdueInvoices > 1 ? "s" : ""})
              </span>
            </span>
            {onNavigateInvoices && (
              <button
                type="button"
                onClick={() => onNavigateInvoices("OVERDUE")}
                className="font-bold underline text-rose-700 hover:text-rose-900 cursor-pointer ml-2 shrink-0"
              >
                Inspect
              </button>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-between text-[11px] text-emerald-800 bg-emerald-50/60 border border-emerald-200/60 px-2.5 py-1.5 rounded-lg">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 size={13} className="text-emerald-600 shrink-0" />
              <span>Zero overdue accounts for this cycle</span>
            </span>
            <span className="font-bold text-emerald-700">Healthy</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default RentRealizationChart;
