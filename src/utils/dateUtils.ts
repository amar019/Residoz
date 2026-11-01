/**
 * Date utility helpers to format calendar dates and due dates consistently
 * without local timezone shifts (e.g. UTC 23:59:59.999Z rolling over into next day in IST UTC+5:30).
 */

export interface DateFormatOptions {
  dayFormat?: "numeric" | "2-digit";
  monthFormat?: "short" | "long" | "numeric";
  includeYear?: boolean;
}

/**
 * Formats a calendar date or due date (e.g. "2026-11-01T23:59:59.999Z", "2026-11-01")
 * strictly preserving the calendar date (Nov 1, 2026) regardless of the user's local timezone.
 */
export const formatDueDate = (
  dateStr?: string | null,
  options: DateFormatOptions = {}
): string => {
  if (!dateStr) return "—";
  try {
    if (typeof dateStr === "string" && /^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
      const [yearStr, monthStr, dayStr] = dateStr.slice(0, 10).split("-");
      const year = parseInt(yearStr, 10);
      const monthIndex = parseInt(monthStr, 10) - 1;
      const day = parseInt(dayStr, 10);

      const utcDate = new Date(Date.UTC(year, monthIndex, day));
      return utcDate.toLocaleDateString("en-IN", {
        timeZone: "UTC",
        day: options.dayFormat || "numeric",
        month: options.monthFormat || "short",
        year: options.includeYear !== false ? "numeric" : undefined,
      });
    }

    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-IN", {
      timeZone: "UTC",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "—";
  }
};

/**
 * Parse the calendar year, month (0-indexed), and date (1-31) from any date string
 * without timezone drift.
 */
export const parseCalendarDate = (
  dateStr?: string | null
): { year: number; month: number; date: number } | null => {
  if (!dateStr) return null;
  try {
    if (typeof dateStr === "string" && /^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
      const [yearStr, monthStr, dayStr] = dateStr.slice(0, 10).split("-");
      return {
        year: parseInt(yearStr, 10),
        month: parseInt(monthStr, 10) - 1,
        date: parseInt(dayStr, 10),
      };
    }
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return null;
    return {
      year: d.getUTCFullYear(),
      month: d.getUTCMonth(),
      date: d.getUTCDate(),
    };
  } catch {
    return null;
  }
};
