import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  addDays,
  addMonths,
  isSameDay,
  isWithinRange,
  parseLocalDate,
  startOfDay,
  toLocalISODate,
  WEEKDAY_LABELS,
} from "../utils/dates";

/**
 * DateRangePicker
 * ----------------
 * A self-contained check-in/check-out calendar that:
 *  - Renders every day of the visible month as a clickable grid cell.
 *  - Greys out and disables (no click handler at all) any date that is in
 *    the past OR falls inside an already-booked/unavailable range — visibly,
 *    BEFORE the guest can select it, never as an after-the-fact error.
 *  - Re-renders instantly whenever `unavailableRanges` changes, so it stays
 *    dynamically in sync with new bookings (the parent page refetches the
 *    calendar on a live socket event and passes the fresh ranges down).
 *
 * Props:
 *  - checkIn / checkOut: "YYYY-MM-DD" strings or "" (controlled)
 *  - onChange(checkInStr, checkOutStr): called on every selection change
 *  - unavailableRanges: [{ checkIn, checkOut }] — checkOut day itself is
 *    treated as free (same-day turnover is allowed)
 *  - minDate: earliest selectable date (defaults to today)
 */
export default function DateRangePicker({
  checkIn,
  checkOut,
  onChange,
  unavailableRanges = [],
  minDate,
}) {
  const today = useMemo(() => startOfDay(minDate || new Date()), [minDate]);
  const selectedCheckIn = useMemo(() => parseLocalDate(checkIn), [checkIn]);
  const selectedCheckOut = useMemo(() => parseLocalDate(checkOut), [checkOut]);

  const [viewMonth, setViewMonth] = useState(() => {
    const base = selectedCheckIn || today;
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const [hoverDate, setHoverDate] = useState(null);

  const parsedRanges = useMemo(
    () =>
      unavailableRanges
        .filter((r) => r.checkIn && r.checkOut)
        .map((r) => ({ start: parseLocalDate(r.checkIn), end: parseLocalDate(r.checkOut) })),
    [unavailableRanges]
  );

  const isBlocked = (date) => parsedRanges.some((r) => isWithinRange(date, r.start, r.end));

  // Would selecting `date` as the check-out create a range that passes
  // through a blocked day? If so, the range itself is invalid even though
  // the end date alone might be free.
  const rangeContainsBlockedDay = (start, end) => {
    let cursor = new Date(start);
    while (cursor < end) {
      if (isBlocked(cursor)) return true;
      cursor = addDays(cursor, 1);
    }
    return false;
  };

  const isPast = (date) => startOfDay(date).getTime() < today.getTime();
  const isDisabled = (date) => isPast(date) || isBlocked(date);

  function handleDayClick(date) {
    if (isDisabled(date)) return; // belt-and-suspenders: disabled cells have no handler anyway

    const noSelectionYet = !selectedCheckIn || (selectedCheckIn && selectedCheckOut);
    if (noSelectionYet) {
      onChange(toLocalISODate(date), "");
      return;
    }

    // We have a check-in but no check-out yet.
    if (date.getTime() <= selectedCheckIn.getTime()) {
      // Clicking on/before the current check-in restarts the selection.
      onChange(toLocalISODate(date), "");
      return;
    }

    if (rangeContainsBlockedDay(selectedCheckIn, date)) {
      // Can't select a check-out that would span a booked date — restart
      // the selection using the newly clicked date as the check-in instead
      // of silently failing.
      onChange(toLocalISODate(date), "");
      return;
    }

    onChange(toLocalISODate(selectedCheckIn), toLocalISODate(date));
  }

  const previewEnd = selectedCheckIn && !selectedCheckOut && hoverDate ? hoverDate : null;

  function cellState(date) {
    const isSelectedStart = selectedCheckIn && isSameDay(date, selectedCheckIn);
    const isSelectedEnd = selectedCheckOut && isSameDay(date, selectedCheckOut);
    let inRange = false;
    if (selectedCheckIn && selectedCheckOut) {
      inRange = date > selectedCheckIn && date < selectedCheckOut;
    } else if (selectedCheckIn && previewEnd && previewEnd > selectedCheckIn) {
      inRange = date > selectedCheckIn && date < previewEnd;
    }
    return { isSelectedStart, isSelectedEnd, inRange };
  }

  const monthLabel = viewMonth.toLocaleDateString(undefined, { month: "long", year: "numeric" });

  const weeks = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const startOffset = firstOfMonth.getDay(); // 0 = Sunday
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
    while (cells.length % 7 !== 0) cells.push(null);

    const rows = [];
    for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
    return rows;
  }, [viewMonth]);

  const canGoBack = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1) > new Date(today.getFullYear(), today.getMonth(), 1);

  const statusText = !selectedCheckIn
    ? "Select your check-in date"
    : !selectedCheckOut
    ? "Now select your check-out date"
    : null;

  return (
    <div className="date-range-picker">
      <div className="drp-header">
        <button
          type="button"
          className="drp-nav-btn"
          aria-label="Previous month"
          onClick={() => canGoBack && setViewMonth((m) => addMonths(m, -1))}
          disabled={!canGoBack}
        >
          <ChevronLeft size={18} />
        </button>
        <span className="drp-month-label">{monthLabel}</span>
        <button
          type="button"
          className="drp-nav-btn"
          aria-label="Next month"
          onClick={() => setViewMonth((m) => addMonths(m, 1))}
        >
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="drp-weekdays">
        {WEEKDAY_LABELS.map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>

      <div className="drp-grid" onMouseLeave={() => setHoverDate(null)}>
        {weeks.map((week, wi) => (
          <div className="drp-row" key={wi}>
            {week.map((date, di) => {
              if (!date) return <span className="drp-cell drp-cell-empty" key={di} />;
              const past = isPast(date);
              const booked = !past && isBlocked(date);
              const disabled = past || booked;
              const { isSelectedStart, isSelectedEnd, inRange } = cellState(date);
              const classes = [
                "drp-cell",
                disabled ? "is-disabled" : "is-selectable",
                past ? "is-past" : "",
                booked ? "is-booked" : "",
                isSelectedStart || isSelectedEnd ? "is-selected" : "",
                inRange ? "is-in-range" : "",
              ]
                .filter(Boolean)
                .join(" ");

              return disabled ? (
                <span
                  key={di}
                  className={classes}
                  aria-disabled="true"
                  title={booked ? "Already booked" : "Past date"}
                >
                  {date.getDate()}
                </span>
              ) : (
                <button
                  key={di}
                  type="button"
                  className={classes}
                  onClick={() => handleDayClick(date)}
                  onMouseEnter={() => setHoverDate(date)}
                >
                  {date.getDate()}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className="drp-footer">
        <div className="drp-legend">
          <span className="drp-legend-item"><i className="drp-dot drp-dot-available" />Available</span>
          <span className="drp-legend-item"><i className="drp-dot drp-dot-unavailable" />Booked</span>
          <span className="drp-legend-item"><i className="drp-dot drp-dot-selected" />Selected</span>
        </div>
        {statusText && <span className="drp-status">{statusText}</span>}
      </div>
    </div>
  );
}
