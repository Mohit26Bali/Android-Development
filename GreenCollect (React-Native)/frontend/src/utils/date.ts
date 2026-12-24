const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LONG_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const two = (n: number) => String(n).padStart(2, "0");

export const isoOf = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
/** Local midnight. new Date("2026-12-26") would be midnight in London. */
const dateOf = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y!, m! - 1, d!);
};

export const today = () => isoOf(new Date());
export function addDays(iso: string, days: number) {
  const d = dateOf(iso);
  d.setDate(d.getDate() + days);
  return isoOf(d);
}

export const weekday = (iso: string) => DAYS[dateOf(iso).getDay()]!;
export const dayNumber = (iso: string) => dateOf(iso).getDate();
export const monthShort = (iso: string) => MONTHS[dateOf(iso).getMonth()]!;

/** "Sat 26 Dec" */
export const shortDate = (iso: string) => `${weekday(iso)} ${dayNumber(iso)} ${monthShort(iso)}`;
/** "Today", "Tomorrow" or "Sat 26 Dec" */
export const friendlyDate = (iso: string) => (iso === today() ? "Today" : iso === addDays(today(), 1) ? "Tomorrow" : shortDate(iso));
/** The same inside a sentence: "today", "tomorrow" or "Sat 26 Dec" */
export const dateInText = (iso: string) => friendlyDate(iso).replace(/^To/, "to");

/** "24 Dec, 18:05" from a moment in time */
export function dateAndTime(moment: string) {
  const d = new Date(moment);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}, ${two(d.getHours())}:${two(d.getMinutes())}`;
}

export const thisMonth = () => today().slice(0, 7);
export function addMonths(month: string, n: number) {
  const [y, m] = month.split("-").map(Number);
  return isoOf(new Date(y!, m! - 1 + n, 1)).slice(0, 7);
}
export const monthName = (month: string) => `${LONG_MONTHS[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}`;
export const monthLetters = (month: string) => MONTHS[Number(month.slice(5)) - 1]!;
