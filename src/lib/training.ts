import { trainingWeekKey, recentWeekKeys } from "@/lib/week";
import { addWeeks } from "date-fns";

/**
 * Current consecutive-week streak: count back from this week while each week
 * has at least one submitted log. The current week not yet being logged does
 * NOT break a streak that's otherwise intact through last week.
 */
export function computeStreak(loggedWeekKeys: Iterable<string>): number {
  const set = new Set(loggedWeekKeys);
  const thisWeek = trainingWeekKey();
  let streak = 0;
  let cursor = new Date();

  // If this week is logged, count it; otherwise start the count from last week.
  if (!set.has(thisWeek)) {
    cursor = addWeeks(cursor, -1);
  }

  while (set.has(trainingWeekKey(cursor))) {
    streak += 1;
    cursor = addWeeks(cursor, -1);
  }
  return streak;
}

/** Completion rate over the last `weeks` weeks (0–100, integer). */
export function completionRate(
  loggedWeekKeys: Iterable<string>,
  weeks = 8,
): number {
  const set = new Set(loggedWeekKeys);
  const recent = recentWeekKeys(weeks);
  const done = recent.filter((k) => set.has(k)).length;
  return Math.round((done / weeks) * 100);
}
