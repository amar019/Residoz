import React, { useMemo } from "react";
import { motion } from "framer-motion";
import { CreditCard, ArrowUpRight, AlertTriangle, CheckCircle2 } from "lucide-react";

interface RentRealizationChartProps {
  expectedRent: number;
  collectedRent: number;
  pendingRent: number;
  collectionRate?: number;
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
  labelColor: string;
}

const formatINR = (val?: number | null): string => {
  const num = typeof val === "number" && !isNaN(val) ? val : 0;
  return `₹${num.toLocaleString("en-IN")}`;
};

const getNiceAxisScale = (maxCount: number): { yMax: number; ticks: number[] } => {
  if (maxCount <= 0) {
    return { yMax: 4, ticks: [4, 3, 2, 1, 0] };
  }

  if (maxCount <= 3) {
    const yMax = 4;
    return { yMax, ticks: [4, 3, 2, 1, 0] };
  }

  const targetMax = Math.ceil(maxCount * 1.15);
  const roughStep = targetMax / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const residual = roughStep / magnitude;

  let niceStep = magnitude;
  if (residual > 5) niceStep = 10 * magnitude;
  else if (residual > 2) niceStep = 5 * magnitude;
  else if (residual > 1) niceStep = 2 * magnitude;

  niceStep = Math.max(1, Math.round(niceStep));
  let yMax = Math.ceil(targetMax / niceStep) * niceStep;
  if (yMax <= maxCount || maxCount / yMax > 0.85) {
    yMax += niceStep;
  }

  const ticks: number[] = [];
  for (let v = yMax; v >= 0; v -= niceStep) {
    ticks.push(v);
  }
  if (ticks[ticks.length - 1] !== 0) {
    ticks.push(0);
  }

  return { yMax, ticks };
};

export const RentRealizationChart: React.FC<RentRealizationChartProps> = ({
  expectedRent,
  collectedRent,
  pendingRent,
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
  // Invoice status bars
  const invoiceSegments: InvoiceSegment[] = useMemo(() => {
    if (totalInvoices <= 0) return [];

    const raw = [
      {
        id: "paid" as const,
        statusParam: "PAID",
        label: "Paid",
        count: Math.max(0, paidInvoices),
        color: "#16A879",
        labelColor: "#118A62",
      },
      {
        id: "partial" as const,
        statusParam: "PARTIAL",
        label: "Partial",
        count: Math.max(0, partiallyPaidInvoices),
        color: "#3B82F6",
        labelColor: "#2563EB",
      },
      {
        id: "pending" as const,
        statusParam: "PENDING",
        label: "Pending",
        count: Math.max(0, pendingInvoices),
        color: "#F59E0B",
        labelColor: "#D97706",
      },
      {
        id: "overdue" as const,
        statusParam: "OVERDUE",
        label: "Overdue",
        count: Math.max(0, overdueInvoices),
        color: "#E11D48",
        labelColor: "#BE123C",
      },
    ];

    return raw.map((item) => ({
      ...item,
      percentage: totalInvoices > 0 ? (item.count / totalInvoices) * 100 : 0,
    }));
  }, [totalInvoices, paidInvoices, partiallyPaidInvoices, pendingInvoices, overdueInvoices]);

  const { yMax, ticks } = useMemo(() => {
    const maxCount = invoiceSegments.reduce((max, s) => Math.max(max, s.count), 0);
    return getNiceAxisScale(maxCount);
  }, [invoiceSegments]);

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
            <div className="h-36 bg-slate-100 rounded-xl animate-pulse" />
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

            {/* Vertical Bar Chart: Invoice Status Distribution */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold uppercase tracking-wider text-slate-500">
                  Invoice Status Distribution ({totalInvoices} Invoices)
                </span>
              </div>

              {totalInvoices > 0 ? (
                <div className="p-3 sm:p-3.5 rounded-xl bg-[#FBF9F3]/90 border border-[#EDE8DA]">
                  <div className="flex items-stretch gap-2 sm:gap-3">
                    {/* Y-Axis Ticks */}
                    <div className="flex flex-col justify-between h-[142px] sm:h-[152px] pr-1 text-right select-none shrink-0 min-w-[20px]">
                      {ticks.map((tick) => (
                        <span
                          key={tick}
                          className="text-[10px] leading-none font-semibold text-slate-400 tabular-nums"
                        >
                          {tick}
                        </span>
                      ))}
                    </div>

                    {/* Plot Grid + Vertical Bars */}
                    <div className="flex-1 min-w-0">
                      <div className="relative h-[142px] sm:h-[152px]">
                        {/* Subtle Horizontal Grid Lines */}
                        <div
                          className="absolute inset-0 flex flex-col justify-between pointer-events-none"
                          aria-hidden="true"
                        >
                          {ticks.map((tick, idx) => (
                            <div
                              key={tick}
                              className={
                                idx === ticks.length - 1
                                  ? "w-full border-b border-[#D5CFC0]"
                                  : "w-full border-b border-dashed border-[#E6E0D2]"
                              }
                            />
                          ))}
                        </div>

                        {/* 4 Status Bar Columns */}
                        <div className="relative z-10 grid grid-cols-4 gap-2 sm:gap-4 h-full px-1 sm:px-3">
                          {invoiceSegments.map((seg, index) => {
                            const heightPercent =
                              seg.count > 0 ? Math.max(4, (seg.count / yMax) * 100) : 0;

                            return (
                              <button
                                type="button"
                                key={seg.id}
                                onClick={() =>
                                  onNavigateInvoices && onNavigateInvoices(seg.statusParam)
                                }
                                className="relative h-full flex flex-col justify-end items-center cursor-pointer focus:outline-none select-none"
                                aria-label={`${seg.label}: ${seg.count} invoices (${seg.percentage.toFixed(1)}%)`}
                              >
                                {/* Value Label Above Bar (aligned directly to bar top) */}
                                <motion.span
                                  initial={{ bottom: "0%", opacity: 0 }}
                                  animate={{ bottom: `${heightPercent}%`, opacity: 1 }}
                                  transition={{
                                    duration: 0.55,
                                    delay: index * 0.06,
                                    ease: [0.22, 1, 0.36, 1],
                                  }}
                                  className="absolute left-1/2 -translate-x-1/2 z-10 pb-1 text-[11px] font-extrabold tabular-nums"
                                  style={{
                                    color: seg.count > 0 ? seg.labelColor : "#94A3B8",
                                  }}
                                >
                                  {seg.count}
                                </motion.span>

                                {/* Upward Animated Bar (pixel-aligned to Y-axis grid lines) */}
                                {seg.count > 0 ? (
                                  <motion.div
                                    initial={{ height: "0%", opacity: 0.45 }}
                                    animate={{ height: `${heightPercent}%`, opacity: 1 }}
                                    transition={{
                                      duration: 0.55,
                                      delay: index * 0.06,
                                      ease: [0.22, 1, 0.36, 1],
                                    }}
                                    className="absolute bottom-0 left-1/2 -translate-x-1/2 z-10 w-8 sm:w-11 max-w-[82%] rounded-t-md border border-b-0 shadow-2xs"
                                    style={{
                                      background: `linear-gradient(180deg, ${seg.color}D9 0%, ${seg.color}A6 100%)`,
                                      borderColor: `${seg.color}E6`,
                                    }}
                                  />
                                ) : (
                                  /* Graceful Zero-Value Baseline Indicator */
                                  <div
                                    className="absolute bottom-0 left-1/2 -translate-x-1/2 z-10 w-8 sm:w-11 max-w-[82%] h-[3px] rounded-t-sm"
                                    style={{
                                      backgroundColor: "#E2E8F0",
                                    }}
                                  />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* X-Axis Labels */}
                      <div className="grid grid-cols-4 gap-2 sm:gap-4 px-1 sm:px-3 pt-2">
                        {invoiceSegments.map((seg) => (
                          <button
                            type="button"
                            key={seg.id}
                            onClick={() =>
                              onNavigateInvoices && onNavigateInvoices(seg.statusParam)
                            }
                            className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer select-none truncate"
                          >
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: seg.color }}
                            />
                            <span className="truncate">{seg.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-2.5 rounded-lg bg-[#F5F1E8] text-[11px] text-slate-500 text-center">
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
