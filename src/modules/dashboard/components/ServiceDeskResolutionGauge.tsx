import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  ArrowUpRight,
  AlertTriangle,
  CheckCircle2,
  Clock,
  CircleDot,
  Calendar,
  ChevronDown,
  Sparkles,
  MessageSquare,
} from "lucide-react";
import { getEnquiries } from "../../enquiries/enquiriesAPI";
import type { Enquiry } from "../../../types/enquiry.types";

type TimeframeOption = "WEEKLY" | "MONTHLY" | "YEARLY";

interface ServiceDeskResolutionGaugeProps {
  totalComplaints: number;
  openComplaints: number;
  inProgressComplaints: number;
  resolvedComplaints: number;
  urgentComplaints: number;
  selectedPropertyId?: string;
  selectedMonth?: string;
  isLoading?: boolean;
  onNavigateEnquiries?: (status?: string) => void;
}

const TIMEFRAME_LABELS: Record<TimeframeOption, string> = {
  WEEKLY: "Weekly",
  MONTHLY: "Monthly",
  YEARLY: "Yearly",
};

export const ServiceDeskResolutionGauge: React.FC<ServiceDeskResolutionGaugeProps> = ({
  totalComplaints,
  openComplaints,
  inProgressComplaints,
  resolvedComplaints,
  urgentComplaints,
  selectedPropertyId = "ALL",
  selectedMonth,
  isLoading = false,
  onNavigateEnquiries,
}) => {
  const [timeframe, setTimeframe] = useState<TimeframeOption>("MONTHLY");
  const [isFetchingTimeframe, setIsFetchingTimeframe] = useState(false);
  const [cachedEnquiries, setCachedEnquiries] = useState<Record<string, Enquiry[]>>({});
  const inFlightKeyRef = useRef<string | null>(null);

  const cacheKey = selectedPropertyId || "ALL";

  // Fetch actual enquiry records when Weekly or Yearly timeframe is selected
  useEffect(() => {
    if (timeframe === "MONTHLY") return;
    if (cachedEnquiries[cacheKey]) return;
    if (inFlightKeyRef.current === cacheKey) return;

    let isMounted = true;
    inFlightKeyRef.current = cacheKey;
    setIsFetchingTimeframe(true);

    const fetchAllEnquiries = async () => {
      try {
        const propertyParam = cacheKey !== "ALL" ? cacheKey : undefined;
        const firstRes = await getEnquiries({
          propertyId: propertyParam,
          page: 1,
          limit: 100,
        });

        const uniqueMap = new Map<string, Enquiry>();
        if (firstRes.success && firstRes.data) {
          for (const item of firstRes.data.enquiries) {
            if (item?._id) uniqueMap.set(item._id, item);
          }

          const totalPages = Math.min(5, firstRes.data.pagination?.totalPages || 1);
          if (totalPages > 1) {
            const pageRequests = [];
            for (let p = 2; p <= totalPages; p += 1) {
              pageRequests.push(
                getEnquiries({
                  propertyId: propertyParam,
                  page: p,
                  limit: 100,
                }),
              );
            }
            const rest = await Promise.allSettled(pageRequests);
            for (const result of rest) {
              if (result.status === "fulfilled" && result.value.success && result.value.data) {
                for (const item of result.value.data.enquiries) {
                  if (item?._id) uniqueMap.set(item._id, item);
                }
              }
            }
          }
        }

        if (isMounted) {
          setCachedEnquiries((prev) => ({
            ...prev,
            [cacheKey]: Array.from(uniqueMap.values()),
          }));
        }
      } catch {
        // Fallback silently to empty/existing metrics on network failure
      } finally {
        if (inFlightKeyRef.current === cacheKey) {
          inFlightKeyRef.current = null;
        }
        if (isMounted) {
          setIsFetchingTimeframe(false);
        }
      }
    };

    fetchAllEnquiries();

    return () => {
      isMounted = false;
    };
  }, [timeframe, cacheKey, cachedEnquiries]);

  // Compute active ticket counts for selected timeframe
  const activeStats = useMemo(() => {
    if (timeframe === "MONTHLY") {
      const total = Math.max(0, totalComplaints);
      const open = Math.max(0, openComplaints);
      const inProgress = Math.max(0, inProgressComplaints);
      const resolved = Math.max(0, resolvedComplaints);
      const urgent = Math.max(0, urgentComplaints);
      return { total, open, inProgress, resolved, urgent };
    }

    const list = cachedEnquiries[cacheKey] || [];
    const now = Date.now();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const targetYear =
      selectedMonth && /^\d{4}/.test(selectedMonth)
        ? Number(selectedMonth.slice(0, 4))
        : new Date().getFullYear();

    // Deduplicate tickets by _id before aggregating
    const deduped = new Map<string, Enquiry>();
    for (const ticket of list) {
      if (!ticket?._id || deduped.has(ticket._id)) continue;
      const createdTs = ticket.createdAt ? new Date(ticket.createdAt).getTime() : NaN;
      if (isNaN(createdTs)) continue;

      if (timeframe === "WEEKLY") {
        if (createdTs >= now - sevenDaysMs && createdTs <= now) {
          deduped.set(ticket._id, ticket);
        }
      } else if (timeframe === "YEARLY") {
        if (new Date(createdTs).getFullYear() === targetYear) {
          deduped.set(ticket._id, ticket);
        }
      }
    }

    let open = 0;
    let inProgress = 0;
    let resolved = 0;
    let urgent = 0;

    deduped.forEach((ticket) => {
      if (ticket.status === "OPEN") open += 1;
      else if (ticket.status === "IN_PROGRESS") inProgress += 1;
      else if (ticket.status === "RESOLVED" || ticket.status === "CLOSED") resolved += 1;

      if (
        ticket.priority === "URGENT" &&
        ticket.status !== "RESOLVED" &&
        ticket.status !== "CLOSED"
      ) {
        urgent += 1;
      }
    });

    return {
      total: deduped.size,
      open,
      inProgress,
      resolved,
      urgent,
    };
  }, [
    timeframe,
    totalComplaints,
    openComplaints,
    inProgressComplaints,
    resolvedComplaints,
    urgentComplaints,
    cachedEnquiries,
    cacheKey,
    selectedMonth,
  ]);

  // Dynamic resolution rate calculation
  const targetRate = useMemo(() => {
    if (activeStats.total <= 0) return 0;
    return Math.min(100, Math.max(0, (activeStats.resolved / activeStats.total) * 100));
  }, [activeStats.total, activeStats.resolved]);

  // Smooth synchronized animation for both arc and endpoint indicator
  const [animatedRate, setAnimatedRate] = useState<number>(targetRate);
  const animatedRateRef = useRef<number>(targetRate);

  useEffect(() => {
    const startVal = animatedRateRef.current;
    const endVal = targetRate;
    if (Math.abs(endVal - startVal) < 0.05) {
      animatedRateRef.current = endVal;
      setAnimatedRate(endVal);
      return;
    }

    let rafId = 0;
    const duration = 650;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - t, 3);
      const current = startVal + (endVal - startVal) * eased;
      animatedRateRef.current = current;
      setAnimatedRate(current);
      if (t < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [targetRate]);

  // Semicircular SVG Gauge Geometry (inspired by reference Occupancy Rate card)
  const width = 280;
  const height = 152;
  const centerX = width / 2; // 140
  const centerY = 128;
  const radius = 94;
  const strokeWidth = 9;
  const arcLength = Math.PI * radius;

  const arcPath = `M ${centerX - radius} ${centerY} A ${radius} ${radius} 0 0 1 ${centerX + radius} ${centerY}`;
  const strokeOffset = arcLength - (animatedRate / 100) * arcLength;

  // Endpoint dot coordinates along the semicircle (180° at 0% -> 0° at 100%)
  const angleRad = Math.PI * (1 - animatedRate / 100);
  const dotX = centerX + radius * Math.cos(angleRad);
  const dotY = centerY - radius * Math.sin(angleRad);

  // Subtle radial tick marks around the outside of the semicircle
  const ticks = useMemo(() => {
    const totalTicks = 16; // 0%, 6.25%, ..., 100%
    const items = [];
    for (let i = 0; i <= totalTicks; i += 1) {
      const pct = (i / totalTicks) * 100;
      const isMajor = i % 4 === 0; // 0%, 25%, 50%, 75%, 100%
      const rad = Math.PI * (1 - pct / 100);
      const innerR = radius + (isMajor ? 12 : 14);
      const outerR = radius + (isMajor ? 19 : 17);
      items.push({
        i,
        isMajor,
        x1: centerX + innerR * Math.cos(rad),
        y1: centerY - innerR * Math.sin(rad),
        x2: centerX + outerR * Math.cos(rad),
        y2: centerY - outerR * Math.sin(rad),
      });
    }
    return items;
  }, [centerX, centerY, radius]);

  const showLoadingSkeleton = isLoading || (timeframe !== "MONTHLY" && isFetchingTimeframe && !cachedEnquiries[cacheKey]);

  const bottomStats = [
    {
      id: "OPEN",
      label: "Open",
      count: activeStats.open,
      icon: CircleDot,
      iconBoxClass: "bg-rose-50/80 text-rose-600 border-rose-200/70",
    },
    {
      id: "IN_PROGRESS",
      label: "In Progress",
      count: activeStats.inProgress,
      icon: Clock,
      iconBoxClass: "bg-blue-50/80 text-blue-600 border-blue-200/70",
    },
    {
      id: "RESOLVED",
      label: "Resolved",
      count: activeStats.resolved,
      icon: CheckCircle2,
      iconBoxClass: "bg-emerald-50/80 text-[#28513D] border-emerald-200/70",
    },
    {
      id: "URGENT",
      label: "Urgent",
      count: activeStats.urgent,
      icon: AlertTriangle,
      iconBoxClass: "bg-amber-50/80 text-amber-600 border-amber-200/70",
    },
  ];

  return (
    <div className="bg-white rounded-2xl border border-[#DCE5DF] p-4 sm:p-5 shadow-[0_1px_2px_rgba(23,37,29,0.03)] flex flex-col justify-between">
      {/* Top Header & Timeframe Dropdown */}
      <div>
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#EDF1EE]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#EEF5F0] text-[#164E35] border border-[#D8E7DD] flex items-center justify-center shrink-0">
              <MessageSquare size={16} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#17251D] leading-tight truncate">
                Service Desk Health
              </h3>
              <p className="text-[11px] text-[#5C6B62] mt-0.5 truncate">
                Ticket resolution progress &amp; active triage
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Compact Time Filter Dropdown (Weekly / Monthly / Yearly) */}
            <div className="relative">
              <Calendar
                size={13}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#164E35] pointer-events-none"
              />
              <select
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value as TimeframeOption)}
                aria-label="Filter Service Desk Health by timeframe"
                className="appearance-none h-8 pl-8 pr-7 rounded-full bg-[#F8FAF8] hover:bg-[#EEF5F0] border border-[#DCE5DF] text-xs font-semibold text-[#17251D] focus:outline-none focus:ring-2 focus:ring-[#28513D]/15 cursor-pointer transition"
              >
                {(["WEEKLY", "MONTHLY", "YEARLY"] as TimeframeOption[]).map((opt) => (
                  <option key={opt} value={opt}>
                    {TIMEFRAME_LABELS[opt]}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={13}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7A71] pointer-events-none"
              />
            </div>

            {onNavigateEnquiries && (
              <button
                type="button"
                onClick={() => onNavigateEnquiries()}
                className="text-xs font-bold text-[#164E35] hover:underline inline-flex items-center gap-1 cursor-pointer select-none shrink-0"
                title="Open Service Desk"
              >
                <span>View</span>
                <ArrowUpRight size={13} />
              </button>
            )}
          </div>
        </div>

        {/* Main Gauge & Bottom Statistics */}
        {showLoadingSkeleton ? (
          <div className="py-8 flex flex-col items-center justify-center space-y-5">
            <div className="w-48 h-24 border-t-[9px] border-l-[9px] border-r-[9px] border-slate-100 rounded-t-full animate-pulse" />
            <div className="grid grid-cols-4 gap-2.5 w-full pt-2">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="h-20 bg-slate-100/80 rounded-xl animate-pulse" />
              ))}
            </div>
          </div>
        ) : (
          <div className="pt-4 flex flex-col items-center">
            {/* Large Semicircular Radial Gauge */}
            <div className="relative w-full max-w-[295px] flex items-center justify-center">
              <svg
                viewBox={`0 0 ${width} ${height}`}
                className="w-full h-auto overflow-visible"
                aria-label="Service desk resolution radial gauge"
              >
                {/* Outer Subtle Radial Ticks */}
                <g aria-hidden="true">
                  {ticks.map((t) => (
                    <line
                      key={t.i}
                      x1={t.x1}
                      y1={t.y1}
                      x2={t.x2}
                      y2={t.y2}
                      stroke={t.isMajor ? "#94A3B8" : "#CBD5E1"}
                      strokeWidth={t.isMajor ? 1.5 : 1}
                      strokeLinecap="round"
                      opacity={t.isMajor ? 0.75 : 0.45}
                    />
                  ))}
                </g>

                {/* Subtle 0% and 100% Endpoint Labels */}
                <text
                  x={centerX - radius - 22}
                  y={centerY + 4}
                  textAnchor="end"
                  className="fill-slate-400 text-[10.5px] font-medium select-none"
                >
                  0%
                </text>
                <text
                  x={centerX + radius + 22}
                  y={centerY + 4}
                  textAnchor="start"
                  className="fill-slate-400 text-[10.5px] font-medium select-none"
                >
                  100%
                </text>

                {/* Subtle Light Grey / Mint Background Track */}
                <path
                  d={arcPath}
                  fill="none"
                  stroke="#E8EEEA"
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                />

                {/* Dark Residoz Green Progress Arc */}
                {activeStats.total > 0 && animatedRate > 0 && (
                  <path
                    d={arcPath}
                    fill="none"
                    stroke="#28513D"
                    strokeWidth={strokeWidth}
                    strokeLinecap="round"
                    strokeDasharray={arcLength}
                    strokeDashoffset={strokeOffset}
                  />
                )}

                {/* Progress Endpoint Indicator */}
                {activeStats.total > 0 && (
                  <g>
                    <circle
                      cx={dotX}
                      cy={dotY}
                      r={8}
                      fill="#28513D"
                      fillOpacity={0.14}
                    />
                    <circle
                      cx={dotX}
                      cy={dotY}
                      r={5}
                      fill="#FFFFFF"
                      stroke="#28513D"
                      strokeWidth={2}
                    />
                    <circle cx={dotX} cy={dotY} r={2.2} fill="#28513D" />
                  </g>
                )}
              </svg>

              {/* Center Metric Readout */}
              <div className="absolute inset-x-0 bottom-3 flex flex-col items-center justify-center text-center select-none pointer-events-none px-8">
                {activeStats.total > 0 ? (
                  <>
                    <span className="text-[11px] font-medium text-slate-500 tracking-wide">
                      Resolved Tickets
                    </span>
                    <span className="text-3xl sm:text-[40px] font-black text-[#17251D] tracking-tight leading-none mt-1 tabular-nums">
                      {Math.round(targetRate)}%
                    </span>
                    <span className="text-[11px] font-semibold text-[#28513D] mt-1.5">
                      {activeStats.resolved} of {activeStats.total} tickets
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-[11px] font-medium text-slate-400 tracking-wide">
                      Resolved Tickets
                    </span>
                    <span className="text-lg sm:text-xl font-bold text-slate-600 leading-tight mt-1.5">
                      No tickets yet
                    </span>
                    <span className="text-[10.5px] text-slate-400 mt-1">
                      0 tickets in {TIMEFRAME_LABELS[timeframe].toLowerCase()} view
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Bottom 4 Compact Status Statistics */}
            <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-4">
              {bottomStats.map((stat) => {
                const Icon = stat.icon;
                return (
                  <button
                    type="button"
                    key={stat.id}
                    onClick={() => onNavigateEnquiries && onNavigateEnquiries(stat.id)}
                    className="p-2.5 rounded-xl bg-[#FBF9F3] hover:bg-[#F5F1E8] border border-[#EDE8DA] flex flex-col items-center text-center transition cursor-pointer select-none"
                  >
                    <div
                      className={`w-7 h-7 rounded-lg border flex items-center justify-center ${stat.iconBoxClass}`}
                    >
                      <Icon size={14} />
                    </div>
                    <span className="text-[11px] font-medium text-slate-500 mt-1.5">
                      {stat.label}
                    </span>
                    <span className="text-base sm:text-lg font-black text-[#17251D] tabular-nums leading-tight mt-0.5">
                      {stat.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Footer Notice (Preserved Service Desk Triage Status) */}
      <div className="pt-3 border-t border-[#EDE8DA] mt-3.5">
        {activeStats.urgent > 0 ? (
          <div className="flex items-center justify-between text-[11px] text-amber-900 bg-amber-50/75 border border-amber-200/80 px-2.5 py-1.5 rounded-lg">
            <span className="flex items-center gap-1.5 truncate">
              <AlertTriangle size={13} className="text-amber-600 shrink-0" />
              <span className="truncate">
                <b>
                  {activeStats.urgent} urgent attention item{activeStats.urgent > 1 ? "s" : ""}
                </b>{" "}
                requires action
              </span>
            </span>
            {onNavigateEnquiries && (
              <button
                type="button"
                onClick={() => onNavigateEnquiries("URGENT")}
                className="font-bold underline text-amber-800 hover:text-amber-950 cursor-pointer ml-2 shrink-0"
              >
                Resolve
              </button>
            )}
          </div>
        ) : activeStats.total > 0 ? (
          <div className="flex items-center justify-between text-[11px] text-emerald-800 bg-emerald-50/60 border border-emerald-200/60 px-2.5 py-1.5 rounded-lg">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 size={13} className="text-[#28513D] shrink-0" />
              <span>All tickets on schedule &amp; tracked</span>
            </span>
            <span className="font-bold text-[#28513D]">Healthy</span>
          </div>
        ) : (
          <div className="flex items-center justify-between text-[11px] text-slate-600 bg-[#F5F1E8]/70 border border-[#EDE8DA] px-2.5 py-1.5 rounded-lg">
            <span className="flex items-center gap-1.5">
              <Sparkles size={13} className="text-[#28513D] shrink-0" />
              <span>No service tickets reported</span>
            </span>
            <span className="font-semibold text-slate-500">All Clear</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default ServiceDeskResolutionGauge;
