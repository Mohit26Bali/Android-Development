const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const two = (n: number) => String(n).padStart(2, "0");
export const HOUR_MS = 3_600_000;

/** "2026-12-26", the day a moment falls on here. */
export const dayOf = (moment: string | Date) => {
  const d = new Date(moment);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
};
const midnight = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y!, m! - 1, d!); // new Date("2026-12-26") would be midnight in London
};
export const today = () => dayOf(new Date());
export function addDays(day: string, days: number) {
  const d = midnight(day);
  d.setDate(d.getDate() + days);
  return dayOf(d);
}

export const weekday = (day: string) => DAYS[midnight(day).getDay()]!;
export const dayNumber = (day: string) => midnight(day).getDate();
export const monthShort = (day: string) => MONTHS[midnight(day).getMonth()]!;

/** "today", "tomorrow" or "Sat 26 Dec" */
export const dayInText = (day: string) => (day === today() ? "today" : day === addDays(today(), 1) ? "tomorrow" : `${weekday(day)} ${dayNumber(day)} ${monthShort(day)}`);

export const timeOf = (moment: string) => {
  const d = new Date(moment);
  return `${two(d.getHours())}:${two(d.getMinutes())}`;
};

/** "18:30 to 20:30", or with the day if it ends on another one */
export const hours = (start: string, end: string) => `${timeOf(start)} to ${dayOf(start) === dayOf(end) ? "" : `${dayInText(dayOf(end))}, `}${timeOf(end)}`;
/** "Tomorrow, 18:30 to 20:30" */
export const when = (e: { startTime: string; endTime: string }) => {
  const day = dayInText(dayOf(e.startTime));
  return `${day[0]!.toUpperCase()}${day.slice(1)}, ${hours(e.startTime, e.endTime)}`;
};

/** "0930" and "9.30" are times too. Null if it is none. */
export function readTime(text: string): string | null {
  const m = /^(\d{1,2})[:. ]?(\d{2})$/.exec(text.trim());
  return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? `${two(Number(m[1]))}:${m[2]}` : null;
}

export function momentOf(day: string, time: string): Date {
  const d = midnight(day);
  const [h, min] = time.split(":").map(Number);
  d.setHours(h!, min!);
  return d;
}
