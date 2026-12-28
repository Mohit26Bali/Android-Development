/**
 * time.ts: turns the backend's UTC times into the words people read, in the venue's own time.
 *
 * Layer:   util (pure functions: no React, no network)
 * Used by: useAvailability, utils/bookings, utils/calendar (addDays), SlotChip, BookingSheet, ReservationCard, useBlockForm
 * Why:     the backend sends exact moments in UTC ("2026-12-27T04:30:00Z"), and opening hours are in the venue's
 *          timezone (Asia/Kolkata, UTC+5:30, no daylight saving). So times are shown in THAT zone, whatever zone
 *          the phone is set to: a 10:00 slot must read 10:00 on every device. A fixed offset is used on purpose, so
 *          this works without any date library and every phone gives the same answer. It must match the backend's
 *          app.timezone; if the venue ever moved to a zone with daylight saving, this file is the one to change.
 */

const OFFSET_MINUTES = 330; // Asia/Kolkata = UTC+5:30
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const pad = (n: number) => String(n).padStart(2, "0");

/** The moment in milliseconds. Extra fractional digits ("...:01.123456Z") are trimmed, because not every phone reads them. */
export function parseInstant(iso: string): number {
  return Date.parse(iso.replace(/(\.\d{3})\d+/, "$1"));
}

// A Date whose UTC fields read as the venue's wall clock. Always read it with the getUTC... methods.
const wallClock = (ms: number) => new Date(ms + OFFSET_MINUTES * 60_000);

/** The venue's date for a moment, as "2026-12-27". */
export function dateKeyOf(ms: number): string {
  const d = wallClock(ms);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

// "2026-12-27" -> a Date at midnight UTC of that calendar day (used only to count days and find the weekday).
function keyToDate(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function addDays(key: string, days: number): string {
  const d = keyToDate(key);
  d.setUTCDate(d.getUTCDate() + days);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** "10:00" (24-hour, chosen once for the whole app, as the design system says). */
export function formatTime(iso: string): string {
  const d = wallClock(parseInstant(iso));
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

/** "Tue 29 Dec" for a date key. */
export function formatDay(key: string): string {
  const d = keyToDate(key);
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

/** "Tue 29 Dec, 10:00" for a moment. */
export function formatDateTime(iso: string): string {
  return `${formatDay(dateKeyOf(parseInstant(iso)))}, ${formatTime(iso)}`;
}

/** "10:00 to 11:00". */
export function formatRange(startIso: string, endIso: string): string {
  return `${formatTime(startIso)} to ${formatTime(endIso)}`;
}

/** "10:00" for an hour of the day (0 to 24; 24 reads "24:00", the end of the day). */
export function formatHour(hour: number): string {
  return `${pad(hour)}:00`;
}

/** The exact moment (UTC text) when the venue's clock reads `hour`:00 on a date key. Used to send a block's times. */
export function toInstant(dateKey: string, hour: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, hour, 0, 0) - OFFSET_MINUTES * 60_000).toISOString();
}
