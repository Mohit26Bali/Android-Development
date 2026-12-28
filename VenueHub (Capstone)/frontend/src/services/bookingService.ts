/**
 * bookingService.ts: the availability and booking calls to the backend.
 *
 * Layer:   service
 * Uses:    api.ts, models/booking.ts
 * Used by: useAvailability (free slots), useBookingForm (book), useMyReservations (my bookings), useCancelReservation,
 *          useBookingUsage (the booking allowance), usePurposes (what a booking can be for), useReservation (one booking),
 *          useEditBooking (change details), useMoveBooking (move to another time)
 * Why:     it knows which endpoint does what and nothing else. The backend does all the real work: it rechecks the
 *          slot under a lock, so two people can never hold the same one. The app only asks and shows the answer; a
 *          lost race comes back as a 409 ApiError with a plain sentence ("That slot was just taken...").
 */
import { BookingInput, LimitUsage, Purpose, Reservation, ReservationUpdate, Slot } from "../models/booking";
import { request } from "./api";

/**
 * GET /facilities/{id}/availability?date=: only the slots a member can book that day (never who booked what).
 * `forReservationId` is the member's own booking they are choosing a new time for: its own hours are then offered as free too.
 */
export function getAvailability(facilityId: number, dateKey: string, forReservationId?: number): Promise<Slot[]> {
  const own = forReservationId === undefined ? "" : `&forReservation=${forReservationId}`;
  return request<Slot[]>("GET", `/facilities/${facilityId}/availability?date=${dateKey}${own}`);
}

/** GET /facilities/{id}/purposes: what a booking here can be for, each with the longest booking it allows here. */
export function getPurposes(facilityId: number): Promise<Purpose[]> {
  return request<Purpose[]>("GET", `/facilities/${facilityId}/purposes`);
}

/** POST /reservations. The member comes from the login token, so only the slot is sent. */
export function createReservation(input: BookingInput): Promise<Reservation> {
  const note = input.note.trim();
  return request<Reservation>("POST", "/reservations", {
    slotId: input.slotId,
    hours: input.hours,
    attendees: input.attendees,
    ...(input.purposeId !== null ? { purposeId: input.purposeId } : {}),
    ...(note ? { note } : {}),
  });
}

/** GET /reservations/me: this member's bookings only. */
export function listMyReservations(): Promise<Reservation[]> {
  return request<Reservation[]>("GET", "/reservations/me");
}

/** GET /reservations/usage: how much of the weekly, monthly and yearly allowance is used (only limits that are on). */
export function getUsage(): Promise<LimitUsage[]> {
  return request<LimitUsage[]>("GET", "/reservations/usage");
}

/** PATCH /reservations/{id}: changes how many people and the note. Possible until the booking starts. */
export function updateReservation(id: number, update: ReservationUpdate): Promise<Reservation> {
  return request<Reservation>("PATCH", `/reservations/${id}`, { attendees: update.attendees, note: update.note.trim() });
}

/** PATCH /reservations/{id}/reschedule: moves the booking to start at another slot of the same facility, keeping its length. A 409 means it was just taken, the cutoff passed, or a limit would be broken. */
export function rescheduleReservation(id: number, newSlotId: number): Promise<Reservation> {
  return request<Reservation>("PATCH", `/reservations/${id}/reschedule`, { newSlotId });
}

/** PATCH /reservations/{id}/cancel. A 409 means the cutoff has passed. */
export function cancelReservation(id: number): Promise<Reservation> {
  return request<Reservation>("PATCH", `/reservations/${id}/cancel`);
}
