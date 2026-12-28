/**
 * bookings.ts: plain functions for sorting and describing reservations.
 *
 * Layer:   util (pure functions)
 * Uses:    models/booking, utils/time
 * Used by: useMyReservations (grouping), ReservationCard (the status word and whether Cancel is offered), UsageCard (usageWords),
 *          BookingSection (bookableHours), useBookingForm (allowedHours), the reservation cards (hoursWord)
 * Why:     "upcoming" or "earlier", "Confirmed", "Cancelled" or "Past", and "can this still be cancelled" are rules,
 *          so they live here where they can be tested. The backend has the last word on cancelling (it checks the
 *          cutoff again); this only decides what to offer.
 */
import { Reservation, Slot } from "../models/booking";
import { parseInstant } from "./time";

export type DisplayStatus = "Confirmed" | "Awaiting payment" | "Expired" | "Cancelled" | "Past";

/**
 * The word shown on the badge. A confirmed booking whose time has gone is "Past". An unpaid booking is "Awaiting payment"
 * until its hold runs out; the server releases it a moment later, but the app already calls it "Expired".
 */
export function displayStatus(reservation: Reservation, nowMs: number): DisplayStatus {
  if (reservation.status === "CANCELLED") return "Cancelled";
  if (reservation.status === "EXPIRED") return "Expired";
  if (reservation.status === "PENDING_PAYMENT") {
    return reservation.payBy !== null && parseInstant(reservation.payBy) <= nowMs ? "Expired" : "Awaiting payment";
  }
  return parseInstant(reservation.endAt) <= nowMs ? "Past" : "Confirmed";
}

/** Whole seconds left to pay, or null when the booking is not waiting for payment. Never below 0. */
export function secondsToPay(reservation: Reservation, nowMs: number): number | null {
  if (reservation.status !== "PENDING_PAYMENT" || reservation.payBy === null) return null;
  return Math.max(0, Math.floor((parseInstant(reservation.payBy) - nowMs) / 1000));
}

/** "09:41" for 581 seconds. */
export function countdownText(seconds: number): string {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

/** True while a confirmed booking can still be cancelled (before its cutoff). */
export function canCancel(reservation: Reservation, nowMs: number): boolean {
  return reservation.status === "CONFIRMED" && reservation.cancelBy !== null && nowMs < parseInstant(reservation.cancelBy);
}

/**
 * How many hours in a row can be booked starting at slots[index]. The slots must touch (each starts exactly when the
 * one before it ends), so a taken or closed hour in between stops the run. Never more than the facility's longest
 * booking. The backend checks again; this only decides what to offer.
 */
export function bookableHours(slots: Slot[], index: number, maxHours: number): number {
  if (index < 0 || index >= slots.length) return 1;
  let hours = 1;
  while (hours < maxHours && index + hours < slots.length && slots[index + hours].startAt === slots[index + hours - 1].endAt) hours++;
  return hours;
}

/**
 * The allowance row's title. The server's label reads well inside a sentence ("You have reached the limit of 8 bookings for the
 * year 2026"), but as a title it looked broken ("the year 2026"), so here it becomes "Year 2026", "Week of 28 Dec", "December 2026".
 */
export function usageTitle(period: "WEEK" | "MONTH" | "YEAR", label: string): string {
  if (period === "YEAR") return label.replace(/^the year /, "Year ");
  if (period === "WEEK") return label.replace(/^the week of /, "Week of ");
  return label;
}

/** The most hours that can be chosen: what fits from the start slot, cut shorter by the chosen purpose (if any). */
export function allowedHours(bookable: number, purposeMax: number | null): number {
  return purposeMax === null ? bookable : Math.max(1, Math.min(bookable, purposeMax));
}

/** "1 hour", "2 hours". */
export function hoursWord(hours: number): string {
  return hours === 1 ? "1 hour" : `${hours} hours`;
}

/** "3 of 8 used" and what is left, as words (the bar next to it is never the only signal). */
export function usageWords(used: number, limit: number): { text: string; full: boolean } {
  const left = Math.max(limit - used, 0);
  return { text: `${used} of ${limit} used`, full: left === 0 };
}

/** Upcoming (confirmed or awaiting payment, not over), soonest first. Earlier (past, cancelled or expired), most recent first. */
export function groupReservations(reservations: Reservation[], nowMs: number): { upcoming: Reservation[]; earlier: Reservation[] } {
  const start = (r: Reservation) => parseInstant(r.startAt);
  const isUpcoming = (r: Reservation) => ["Confirmed", "Awaiting payment"].includes(displayStatus(r, nowMs));
  const upcoming = reservations.filter(isUpcoming).sort((a, b) => start(a) - start(b));
  const earlier = reservations.filter((r) => !isUpcoming(r)).sort((a, b) => start(b) - start(a));
  return { upcoming, earlier };
}
