// Choices for "Available until" on the create form.
// Four buttons ("2 hours", "4 hours"...) are quicker on a phone than a date picker
// and need no extra package.
import { formatDateTime, toLocalIso } from "./format";

export interface PickupOption {
  label: string; // text on the button
  hours: number; // how far from now the donation stays available
}

// Only when editing: 0 means "keep the time the donation already has".
export const KEEP_HOURS = 0;

export const PICKUP_OPTIONS: PickupOption[] = [
  { label: "2 hours", hours: 2 },
  { label: "4 hours", hours: 4 },
  { label: "8 hours", hours: 8 },
  { label: "24 hours", hours: 24 },
];

// "Now + N hours" in the backend's date format. Call it when the form is submitted,
// so the time counts from the moment the donor taps "Create", not from when they picked a button.
export const availableUntilFrom = (hours: number, nowMs: number = Date.now()) =>
  toLocalIso(new Date(nowMs + hours * 60 * 60 * 1000));

/** "4 hours · until 24 Dec, 7:10 PM": what the donor is really choosing. */
export function describePickupDeadline(hours: number, nowMs: number = Date.now(), keepUntil?: string): string {
  if (hours === KEEP_HOURS && keepUntil) return `Keep current time · until ${formatDateTime(keepUntil)}`;
  const label = PICKUP_OPTIONS.find((o) => o.hours === hours)?.label ?? `${hours} hours`;
  return `${label} · until ${formatDateTime(availableUntilFrom(hours, nowMs))}`;
}
