import React, { useMemo } from "react";
import { MessageSquare, ArrowUpRight, AlertTriangle, CheckCircle2, Sparkles } from "lucide-react";

interface ServiceDeskResolutionGaugeProps {
  totalComplaints: number;
  openComplaints: number;
  inProgressComplaints: number;
  resolvedComplaints: number;
  urgentComplaints: number;
  isLoading?: boolean;
  onNavigateEnquiries?: (status?: string) => void;
}

export const ServiceDeskResolutionGauge: React.FC<ServiceDeskResolutionGaugeProps> = ({
  totalComplaints,
  openComplaints,
  inProgressComplaints,
  resolvedComplaints,
  urgentComplaints,
  isLoading = false,
  onNavigateEnquiries,
}) => {
  // SVG Gauge Geometry constants
  // Half circle arc from 180° to 0°
  const width = 180;
  const height = 105;
  const strokeWidth = 16;
  const radius = 68;
  const centerX = width / 2; // 90
  const centerY = 88;
  // Circumference of half circle = PI * radius
  const arcLength = Math.PI * radius; // ~213.63

  // Resolution Rate calculation
  const { resolutionRate, strokeOffset, arcColor } = useMemo(() => {
    if (totalComplaints <= 0) {
      return {
        resolutionRate: 0,
        strokeOffset: arcLength,
        arcColor: "#CBD5E1",
      };
    }

    const rate = Math.min(100, Math.max(0, (resolvedComplaints / totalComplaints) * 100));
    // Stroke offset for partial arc: arcLength - (rate / 100) * arcLength
    const offset = arcLength - (rate / 100) * arcLength;

    let color = "#10B981"; // Emerald
    if (urgentComplaints > 0) {
      color = "#E11D48"; // Rose if urgent items pending
    } else if (rate >= 75) {
      color = "#28513D"; // Residoz Green
    } else if (rate >= 40) {
      color = "#F59E0B"; // Amber
    } else {
      color = "#EF4444"; // Red
    }

    return {
      resolutionRate: rate,
      strokeOffset: offset,
      arcColor: color,
    };
  }, [totalComplaints, resolvedComplaints, urgentComplaints, arcLength]);

  // Path data for a half-circle arc: from (centerX - radius, centerY) to (centerX + radius, centerY)
  const arcPath = `M ${centerX - radius} ${centerY} A ${radius} ${radius} 0 0 1 ${centerX + radius} ${centerY}`;

  return (
    <div className="bg-white rounded-xl sm:rounded-2xl border border-[#EDE8DA] p-4 sm:p-5 shadow-[0_1px_3px_rgba(0,0,0,0.02)] flex flex-col justify-between transition-shadow">
      {/* Header */}
      <div>
        <div className="flex items-center justify-between pb-3 border-b border-[#EDE8DA]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 border border-blue-200/60 flex items-center justify-center font-bold text-xs shrink-0">
              <MessageSquare size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#17251D] leading-tight">Service Desk Health</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">Ticket resolution progress & active triage</p>
            </div>
          </div>
          {onNavigateEnquiries && (
            <button
              type="button"
              onClick={() => onNavigateEnquiries()}
              className="text-xs font-bold text-[#28513D] hover:underline flex items-center gap-1 cursor-pointer select-none"
            >
              <span>Service Desk</span>
              <ArrowUpRight size={13} />
            </button>
          )}
        </div>

        {/* Content Area */}
        {isLoading ? (
          <div className="py-8 flex flex-col items-center justify-center space-y-3">
            <div className="w-32 h-16 border-t-8 border-slate-100 rounded-t-full animate-pulse" />
            <div className="h-4 w-28 bg-slate-100 rounded animate-pulse" />
          </div>
        ) : (
          <div className="pt-2 flex flex-col items-center justify-center">
            {/* Speedometer Gauge Arc */}
            <div className="relative flex items-center justify-center">
              <svg
                width={width}
                height={height}
                viewBox={`0 0 ${width} ${height}`}
                className="overflow-visible"
                aria-label="Service desk resolution progress gauge"
              >
                {/* Background Track Arc */}
                <path
                  d={arcPath}
                  fill="none"
                  stroke="#F1EFEA"
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                />

                {/* Foreground Active Arc (only if totalComplaints > 0) */}
                {totalComplaints > 0 && (
                  <path
                    d={arcPath}
                    fill="none"
                    stroke={arcColor}
                    strokeWidth={strokeWidth}
                    strokeLinecap="round"
                    strokeDasharray={arcLength}
                    strokeDashoffset={strokeOffset}
                    className="transition-all duration-700 ease-out"
                  />
                )}
              </svg>

              {/* Center Metrics Readout */}
              <div className="absolute inset-x-0 bottom-1 flex flex-col items-center justify-center text-center select-none pointer-events-none">
                {totalComplaints > 0 ? (
                  <>
                    <span className="text-2xl sm:text-3xl font-black text-[#17251D] leading-none">
                      {Math.round(resolutionRate)}%
                    </span>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mt-1">
                      Resolved
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400">
                      {resolvedComplaints} of {totalComplaints} tickets
                    </span>
                  </>
                ) : (
                  // Requirement: If total is zero, display an appropriate empty state instead of 100% resolved
                  <div className="space-y-0.5">
                    <span className="text-xl sm:text-2xl font-black text-slate-400 leading-none">
                      0
                    </span>
                    <p className="text-[10.5px] font-bold text-slate-600 block">
                      No Tickets Logged
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Zero complaints for this cycle
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Status Breakdown Grid (4 Pills) */}
            <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 text-center">
              {/* Open */}
              <div
                onClick={() => onNavigateEnquiries && onNavigateEnquiries("OPEN")}
                className="p-2 rounded-xl bg-[#F5F1E8] border border-[#EDE8DA] hover:bg-slate-100 transition cursor-pointer select-none"
              >
                <span className="text-[10px] font-bold uppercase text-slate-500 block">Open</span>
                <span className="text-base font-black text-slate-800 mt-0.5 block">{openComplaints}</span>
              </div>

              {/* In Progress */}
              <div
                onClick={() => onNavigateEnquiries && onNavigateEnquiries("IN_PROGRESS")}
                className="p-2 rounded-xl bg-blue-50/70 border border-blue-200/60 hover:bg-blue-100/70 transition cursor-pointer select-none"
              >
                <span className="text-[10px] font-bold uppercase text-blue-700 block">In Progress</span>
                <span className="text-base font-black text-blue-800 mt-0.5 block">{inProgressComplaints}</span>
              </div>

              {/* Resolved */}
              <div
                onClick={() => onNavigateEnquiries && onNavigateEnquiries("RESOLVED")}
                className="p-2 rounded-xl bg-emerald-50/70 border border-emerald-200/60 hover:bg-emerald-100/70 transition cursor-pointer select-none"
              >
                <span className="text-[10px] font-bold uppercase text-emerald-700 block">Resolved</span>
                <span className="text-base font-black text-emerald-800 mt-0.5 block">{resolvedComplaints}</span>
              </div>

              {/* Urgent */}
              <div
                onClick={() => onNavigateEnquiries && onNavigateEnquiries("URGENT")}
                className={`p-2 rounded-xl border transition cursor-pointer select-none ${
                  urgentComplaints > 0
                    ? "bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100"
                    : "bg-[#F5F1E8] border-[#EDE8DA] text-slate-500 hover:bg-slate-100"
                }`}
              >
                <span className={`text-[10px] font-bold uppercase block ${urgentComplaints > 0 ? "text-rose-700" : "text-slate-500"}`}>
                  Urgent
                </span>
                <span className={`text-base font-black mt-0.5 block ${urgentComplaints > 0 ? "text-rose-700" : "text-slate-800"}`}>
                  {urgentComplaints}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Banner */}
      <div className="pt-3 border-t border-[#EDE8DA] mt-3">
        {urgentComplaints > 0 ? (
          <div className="flex items-center justify-between text-[11px] text-rose-800 bg-rose-50/80 border border-rose-200 px-2.5 py-1.5 rounded-lg">
            <span className="flex items-center gap-1.5 truncate">
              <AlertTriangle size={13} className="text-rose-600 shrink-0" />
              <span className="truncate">
                <b>{urgentComplaints} urgent attention item{urgentComplaints > 1 ? "s" : ""}</b> requires action
              </span>
            </span>
            {onNavigateEnquiries && (
              <button
                type="button"
                onClick={() => onNavigateEnquiries("URGENT")}
                className="font-bold underline text-rose-700 hover:text-rose-900 cursor-pointer ml-2 shrink-0"
              >
                Resolve
              </button>
            )}
          </div>
        ) : totalComplaints > 0 ? (
          <div className="flex items-center justify-between text-[11px] text-emerald-800 bg-emerald-50/60 border border-emerald-200/60 px-2.5 py-1.5 rounded-lg">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 size={13} className="text-emerald-600 shrink-0" />
              <span>All tickets on schedule & tracked</span>
            </span>
            <span className="font-bold text-emerald-700">Healthy</span>
          </div>
        ) : (
          <div className="flex items-center justify-between text-[11px] text-slate-600 bg-[#F5F1E8]/70 border border-[#EDE8DA] px-2.5 py-1.5 rounded-lg">
            <span className="flex items-center gap-1.5">
              <Sparkles size={13} className="text-[#28513D] shrink-0" />
              <span>No service tickets reported this cycle</span>
            </span>
            <span className="font-semibold text-slate-500">All Clear</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default ServiceDeskResolutionGauge;

