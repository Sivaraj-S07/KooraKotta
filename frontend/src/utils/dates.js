// Local-timezone-safe date helpers. We deliberately avoid `toISOString()`
// for calendar-day comparisons because it converts to UTC first, which can
// silently shift the date by one day depending on the user's timezone.

/** Returns a new Date truncated to midnight, local time. */
export function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Formats a Date as YYYY-MM-DD using local time components (no UTC shift). */
export function toLocalISODate(date) {
  if (!date) return "";
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Parses a YYYY-MM-DD string (or Date/ISO datetime) into a local midnight Date. */
export function parseLocalDate(value) {
  if (!value) return null;
  if (value instanceof Date) return startOfDay(value);
  const str = String(value);
  const dateOnlyMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (dateOnlyMatch) {
    const [, y, m, d] = dateOnlyMatch;
    return new Date(Number(y), Number(m) - 1, Number(d));
  }
  const parsed = new Date(str);
  return isNaN(parsed) ? null : startOfDay(parsed);
}

export function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function addMonths(date, months) {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}

export function isSameDay(a, b) {
  return (
    a &&
    b &&
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isBefore(a, b) {
  return startOfDay(a).getTime() < startOfDay(b).getTime();
}

export function isWithinRange(date, start, end) {
  // [start, end) — the check-out day itself is NOT blocked, since a new
  // guest can check in the same day an existing guest checks out.
  const t = startOfDay(date).getTime();
  return t >= startOfDay(start).getTime() && t < startOfDay(end).getTime();
}

export const MONTH_LABEL_FORMAT = { month: "long", year: "numeric" };
export const WEEKDAY_LABELS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
