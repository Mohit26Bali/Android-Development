// Search, sort and the one-line summary for the Discover list. Plain functions, so they can be tested.
import { Donation } from "../models/donation";
import { CATEGORY_LABELS } from "./categories";
import { minutesLeft, timeLeft } from "./format";

export type SortMode = "SOONEST" | "NEWEST";

export const SORT_OPTIONS: { value: SortMode; label: string }[] = [
  { value: "SOONEST", label: "Soonest" },
  { value: "NEWEST", label: "Newest" },
];

// "Café" and "cafe" should match, and so should "BREAD" and "bread".
const normalize = (text: string): string => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const haystack = (d: Donation): string =>
  normalize([d.title, d.donorName, d.pickupLocation, d.description ?? "", d.allergenNote ?? "", d.unit, CATEGORY_LABELS[d.category]].join(" "));

/** Every word typed must appear somewhere in the donation: "bread golden" finds Golden Crust's bread. */
export function filterDonations(list: Donation[], query: string): Donation[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return list;
  return list.filter((d) => {
    const text = haystack(d);
    return words.every((word) => text.includes(word));
  });
}

export function sortDonations(list: Donation[], mode: SortMode): Donation[] {
  const copy = [...list];
  if (mode === "NEWEST") return copy.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id);
  return copy.sort((a, b) => a.availableUntil.localeCompare(b.availableUntil) || a.id - b.id);
}

export interface DiscoverSummary {
  count: number;
  nextEndsIn: string | null; // "2h 10m": how long until the soonest pickup closes
}

export function discoverSummary(list: Donation[], now: number = Date.now()): DiscoverSummary {
  const open = list.filter((d) => minutesLeft(d.availableUntil, now) > 0);
  if (open.length === 0) return { count: 0, nextEndsIn: null };
  const soonest = open.reduce((a, b) => (a.availableUntil <= b.availableUntil ? a : b));
  return { count: open.length, nextEndsIn: timeLeft(soonest.availableUntil, now).replace(/ left$/, "") };
}

/** "8 donations", "2 donations in Bakery", "1 donation matching “bread”" */
export function describeResults(count: number, categoryLabel: string | null, query: string): string {
  const base = `${count} ${count === 1 ? "donation" : "donations"}`;
  const inCategory = categoryLabel ? ` in ${categoryLabel}` : "";
  const typed = query.trim();
  return `${base}${inCategory}${typed ? ` matching “${typed}”` : ""}`;
}

export function heroLine(summary: DiscoverSummary): string {
  if (summary.count === 0) return "Nothing waiting right now. Check back soon.";
  const noun = summary.count === 1 ? "donation" : "donations";
  return `${summary.count} ${noun} waiting. The next pickup closes in ${summary.nextEndsIn}.`;
}
