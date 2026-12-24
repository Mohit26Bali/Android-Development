// Small helpers that turn backend dates into text for the screens.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// The backend sends local time without a zone, e.g. "2026-12-25T18:30:00".
// We build the Date from its parts so the phone treats it as local time.
// (new Date("2026-12-25T18:30:00") would also work, but parts are the safest on every device.)
function parseLocal(iso: string): Date {
  const [datePart, timePart = "00:00:00"] = iso.split("T");
  const [y, m, d] = datePart.split("-").map(Number);
  const [hh, mm] = timePart.split(":").map(Number);
  return new Date(y, m - 1, d, hh, mm); // months start at 0 in JavaScript
}

/** "2026-12-25T18:30:00" -> "25 Dec, 6:30 PM" */
export function formatDateTime(iso: string): string {
  const date = parseLocal(iso);
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const suffix = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 === 0 ? 12 : hours % 12; // 0 and 12 both show as 12
  return `${date.getDate()} ${MONTHS[date.getMonth()]}, ${hour12}:${minutes} ${suffix}`;
}

/** Whole minutes until the deadline (zero or negative once it has passed). */
export function minutesLeft(iso: string, now: number = Date.now()): number {
  return Math.floor((parseLocal(iso).getTime() - now) / 60000);
}

/** Time remaining until the deadline: "3h 20m left", "45m left", "2d 4h left" or "Ended". */
export function timeLeft(iso: string, now: number = Date.now()): string {
  const minutes = minutesLeft(iso, now);
  if (minutes <= 0) return "Ended";
  if (minutes < 60) return `${minutes}m left`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ${minutes % 60}m left`;
  return `${Math.floor(hours / 24)}d ${hours % 24}h left`;
}

/** Date -> the format the backend expects: local time, no zone, e.g. "2026-12-25T18:30:00". */
export function toLocalIso(date: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}T${p(date.getHours())}:${p(date.getMinutes())}:00`;
}

/** The given time cut back to the start of its minute (used so the screens re-draw once a minute, not every second). */
export const startOfMinute = (ms: number): number => Math.floor(ms / 60000) * 60000;
