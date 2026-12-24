const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const two = (n: number) => String(n).padStart(2, "0");

const isoOf = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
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
export const daysAgo = (iso: string) => Math.round((dateOf(today()).getTime() - dateOf(iso).getTime()) / 86_400_000);

export const weekday = (iso: string) => DAYS[dateOf(iso).getDay()]!;
export const dayNumber = (iso: string) => dateOf(iso).getDate();
export const monthShort = (iso: string) => MONTHS[dateOf(iso).getMonth()]!;

/** "today", "yesterday" or "Sat 26 Dec" */
export function dateInText(iso: string) {
  const ago = daysAgo(iso);
  return ago === 0 ? "today" : ago === 1 ? "yesterday" : `${weekday(iso)} ${dayNumber(iso)} ${monthShort(iso)}`;
}

/** "24 Dec, 18:05" from a moment in time */
export function dateAndTime(moment: string) {
  const d = new Date(moment);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}, ${two(d.getHours())}:${two(d.getMinutes())}`;
}
