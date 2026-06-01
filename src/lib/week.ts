import {
  startOfISOWeek,
  endOfISOWeek,
  format,
  getISOWeek,
  getISOWeekYear,
  addWeeks,
  isSameDay,
  parseISO,
} from "date-fns";

/**
 * Training weeks are keyed by the Monday (ISO week start) date. This keeps the
 * "one hour of training per week, any day they choose" rule unambiguous and
 * matches the DB column `training_week` (a date set to the Monday of the week).
 */

/** Monday of the ISO week containing `date` (default: now), as a Date at local midnight. */
export function trainingWeekStart(date: Date = new Date()): Date {
  return startOfISOWeek(date);
}

/** The Monday date formatted as `YYYY-MM-DD` for storage / equality. */
export function trainingWeekKey(date: Date = new Date()): string {
  return format(trainingWeekStart(date), "yyyy-MM-dd");
}

/** Parse a `YYYY-MM-DD` training-week key back into a Date (Monday). */
export function parseWeekKey(key: string): Date {
  return startOfISOWeek(parseISO(key));
}

/** Human label, e.g. "Week 23 · Jun 2–8, 2026". */
export function weekLabel(date: Date = new Date()): string {
  const start = startOfISOWeek(date);
  const end = endOfISOWeek(date);
  const wk = getISOWeek(start);
  const year = getISOWeekYear(start);
  const sameMonth = format(start, "MMM") === format(end, "MMM");
  const range = sameMonth
    ? `${format(start, "MMM d")}–${format(end, "d")}`
    : `${format(start, "MMM d")} – ${format(end, "MMM d")}`;
  return `Week ${wk} · ${range}, ${year}`;
}

/** Short range label, e.g. "Jun 2–8". */
export function weekRangeShort(date: Date = new Date()): string {
  const start = startOfISOWeek(date);
  const end = endOfISOWeek(date);
  const sameMonth = format(start, "MMM") === format(end, "MMM");
  return sameMonth
    ? `${format(start, "MMM d")}–${format(end, "d")}`
    : `${format(start, "MMM d")} – ${format(end, "MMM d")}`;
}

export function isCurrentWeek(weekKey: string): boolean {
  return isSameDay(parseWeekKey(weekKey), trainingWeekStart());
}

/** Generate the last `count` training-week keys, most recent first. */
export function recentWeekKeys(count: number, from: Date = new Date()): string[] {
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    out.push(trainingWeekKey(addWeeks(from, -i)));
  }
  return out;
}
