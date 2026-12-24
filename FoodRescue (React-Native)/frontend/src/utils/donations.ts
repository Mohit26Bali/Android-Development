// Small helpers for showing donations.
import { Donation } from "../models/donation";
import { CATEGORY_LABELS } from "./categories";
import { formatDateTime, minutesLeft, timeLeft } from "./format";

/** "30 loaves", "15 trays" */
export const quantityLabel = (donation: Pick<Donation, "quantity" | "unit">): string =>
  `${donation.quantity} ${donation.unit}`;

// What a viewer should SEE as the status. The backend keeps an unreserved donation as AVAILABLE even after its
// pickup time has passed, so the app shows it as EXPIRED (nobody should travel for it).
export type DisplayStatus = Donation["status"] | "EXPIRED";

export function displayStatus(donation: Donation, now: number = Date.now()): DisplayStatus {
  if (donation.status === "AVAILABLE" && minutesLeft(donation.availableUntil, now) <= 0) return "EXPIRED";
  return donation.status;
}

/** The allergen line: a highlighted warning when the donor wrote one, otherwise an explicit "not stated" (never blank). */
export function allergenMessage(donation: Pick<Donation, "allergenNote">): { kind: "warning" | "info"; message: string } {
  return donation.allergenNote
    ? { kind: "warning", message: `Allergens: ${donation.allergenNote}` }
    : { kind: "info", message: "Allergens: not stated by the donor. Ask before you collect." };
}

/** True when the pickup time is close (under 3 hours) but not over: the card then highlights it. */
export function isUrgent(availableUntil: string, now: number = Date.now()): boolean {
  const minutes = minutesLeft(availableUntil, now);
  return minutes > 0 && minutes < 3 * 60;
}

export interface DetailRow {
  label: string;
  value: string;
}

/**
 * The lines shown under "About this donation" and "Pickup" on the details screen.
 * Empty optional parts (description) are left out, so there are never blank lines.
 */
export function buildAboutRows(donation: Donation): DetailRow[] {
  const rows: DetailRow[] = [
    { label: "Quantity", value: quantityLabel(donation) },
    { label: "Category", value: CATEGORY_LABELS[donation.category] },
  ];
  if (donation.description) rows.push({ label: "Description", value: donation.description });
  return rows;
}

export function buildPickupRows(donation: Donation, now: number = Date.now()): DetailRow[] {
  return [
    { label: "Pickup location", value: donation.pickupLocation },
    { label: "Available until", value: `${formatDateTime(donation.availableUntil)} (${timeLeft(donation.availableUntil, now)})` },
    { label: "Posted", value: formatDateTime(donation.createdAt) },
  ];
}

// Why this donation cannot be reserved right now, or null when it can.
// The backend enforces the same rules; this lets the screen explain instead of showing a button that will fail.
export function reserveBlockReason(donation: Donation, now: number = Date.now()): string | null {
  if (donation.status === "RESERVED") return "This donation has already been reserved by an organisation.";
  if (donation.status === "COMPLETED") return "This donation has already been collected.";
  if (donation.status === "WITHDRAWN") return "The donor has withdrawn this donation.";
  if (minutesLeft(donation.availableUntil, now) <= 0) return "The pickup time for this donation has ended.";
  return null;
}

/** "5 donations: 3 available, 1 reserved, 1 completed" (parts with zero are left out). An ended, unreserved donation counts as expired. */
export function summarizeStatuses(donations: Donation[], now: number = Date.now()): string {
  if (donations.length === 0) return "No donations yet";
  const count = (status: DisplayStatus) => donations.filter((d) => displayStatus(d, now) === status).length;
  const parts = ([["available", "AVAILABLE"], ["reserved", "RESERVED"], ["completed", "COMPLETED"], ["expired", "EXPIRED"], ["withdrawn", "WITHDRAWN"]] as const)
    .map(([word, status]) => ({ word, n: count(status) }))
    .filter((p) => p.n > 0)
    .map((p) => `${p.n} ${p.word}`);
  return `${donations.length} ${donations.length === 1 ? "donation" : "donations"}: ${parts.join(", ")}`;
}

/** The donor's own donation, and still AVAILABLE: the only time it can be edited or withdrawn (the backend checks again). */
export function canManage(donation: Donation, userId: number): boolean {
  return donation.donorId === userId && donation.status === "AVAILABLE";
}

export function isVeryUrgent(availableUntil: string, now: number = Date.now()): boolean {
  const minutes = minutesLeft(availableUntil, now);
  return minutes > 0 && minutes < 60;
}

export interface Fact {
  label: string;
  value: string;
  tone: "normal" | "urgent" | "muted";
}

/** The three "at a glance" tiles on the details screen: how much, how long, and until when. */
export function buildFacts(donation: Donation, now: number = Date.now()): Fact[] {
  const ended = minutesLeft(donation.availableUntil, now) <= 0;
  return [
    { label: "Quantity", value: quantityLabel(donation), tone: "normal" },
    {
      label: "Time left",
      value: ended ? "Ended" : timeLeft(donation.availableUntil, now).replace(/ left$/, ""),
      tone: ended ? "muted" : isUrgent(donation.availableUntil, now) ? "urgent" : "normal",
    },
    { label: "Collect by", value: formatDateTime(donation.availableUntil), tone: "normal" },
  ];
}

export type StatusFilter = "ALL" | "AVAILABLE" | "RESERVED" | "COMPLETED";

export const STATUS_FILTER_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "AVAILABLE", label: "Available" },
  { value: "RESERVED", label: "Reserved" },
  { value: "COMPLETED", label: "Completed" },
];

/** "Available" means really available: an unreserved donation past its time counts as expired, so it is only under All. */
export function filterByStatus(list: Donation[], filter: StatusFilter, now: number = Date.now()): Donation[] {
  if (filter === "ALL") return list;
  return list.filter((d) => displayStatus(d, now) === filter);
}

export function emptyFilterMessage(filter: StatusFilter): { title: string; message: string } {
  switch (filter) {
    case "AVAILABLE":
      return { title: "Nothing available", message: "Donations waiting for an organisation show up here." };
    case "RESERVED":
      return { title: "Nothing reserved", message: "When an organisation reserves one of your donations it appears here." };
    case "COMPLETED":
      return { title: "Nothing collected yet", message: "Donations that have been picked up appear here." };
    default:
      return { title: "No donations", message: "" };
  }
}
