/**
 * calendar.ts: the month grid of a calendar, as plain data.
 *
 * Layer:   util (pure functions: no React, no network, so each one is easy to test)
 * Uses:    utils/time (addDays and the venue's date keys)
 * Used by: CalendarGrid, DateField
 * Why:     a calendar is "which day falls under which weekday". Doing that sum here, away from the screen, keeps it testable
 *          (leap years, months that start on a Sunday, month ends). Dates are the same "2026-12-27" keys used everywhere
 *          else, in the venue's calendar, and a month is "2026-12". Weeks start on Monday, as the weekly booking limit does.
 */
import { addDays } from "./time";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const pad = (n: number) => String(n).padStart(2, "0");

/** "2026-12" for the month of a date key. */
export const monthKeyOf = (dateKey: string): string => dateKey.slice(0, 7);

/** "December 2026". */
export function monthTitle(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  return `${MONTHS[month - 1]} ${year}`;
}

/** The month `n` months after (or before, if negative) the given month: ("2026-12", 1) is "2027-01". */
export function addMonths(monthKey: string, n: number): string {
  const [year, month] = monthKey.split("-").map(Number);
  const index = year * 12 + (month - 1) + n;
  return `${Math.floor(index / 12)}-${pad((index % 12) + 1)}`;
}

/** The first and last day of a month, as date keys. */
export function monthBounds(monthKey: string): { first: string; last: string } {
  const [year, month] = monthKey.split("-").map(Number);
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate(); // day 0 of next month = last day of this one
  return { first: `${monthKey}-01`, last: `${monthKey}-${pad(days)}` };
}

/**
 * The month as rows of 7 cells, Monday first. A cell is the day's date key, or null for the blank cells before the 1st and
 * after the last day, so every row has exactly 7.
 */
export function monthWeeks(monthKey: string): (string | null)[][] {
  const { first, last } = monthBounds(monthKey);
  const [year, month] = monthKey.split("-").map(Number);
  const lead = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7; // 0 when the 1st is a Monday
  const cells: (string | null)[] = Array(lead).fill(null);
  for (let day = first; day <= last; day = addDays(day, 1)) cells.push(day);
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}
