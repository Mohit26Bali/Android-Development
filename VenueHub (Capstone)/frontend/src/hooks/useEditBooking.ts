/**
 * useEditBooking.ts: changes how many people are coming and the note of one booking.
 *
 * Layer:   hook
 * Uses:    services/bookingService (updateReservation), services/ApiError, utils/validators (the same checks as booking)
 * Used by: screens/EditBookingForm
 * Why:     the form starts with the booking's current values. The checks are the ones used when booking (at least 1
 *          person, never above the facility's capacity, a note of at most 200 characters), and the server repeats them.
 *          `saved` is true after a successful save, so the screen can say so; changing anything again clears it. A refusal
 *          (for example "This booking has already started") is shown above the button.
 */
import { useRef, useState } from "react";

import { Reservation } from "../models/booking";
import { ApiError, errorMessage } from "../services/ApiError";
import { updateReservation } from "../services/bookingService";
import { FieldErrors, BookingValues, bookingFieldErrors, validateBooking } from "../utils/validators";

export function useEditBooking(reservation: Reservation, capacity: number) {
  const [attendees, setAttendeesState] = useState(reservation.attendees);
  const [note, setNoteState] = useState(reservation.note ?? "");
  const [errors, setErrors] = useState<FieldErrors<keyof BookingValues>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const busy = useRef(false);

  function touch() {
    setSaved(false);
    setFormError(null);
  }

  function setAttendees(value: number) {
    setAttendeesState(value);
    setErrors((current) => ({ ...current, attendees: undefined }));
    touch();
  }

  function setNote(value: string) {
    setNoteState(value);
    setErrors((current) => ({ ...current, note: undefined }));
    touch();
  }

  async function submit() {
    if (busy.current) return;
    // hours and purpose are not changed here, so they are passed as already valid
    const found = validateBooking({ attendees, hours: reservation.hours, purposeId: null, note }, capacity, reservation.hours, false);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }
    busy.current = true;
    setSubmitting(true);
    setFormError(null);
    try {
      await updateReservation(reservation.id, { attendees, note });
      setSaved(true);
    } catch (e) {
      const fields = e instanceof ApiError ? bookingFieldErrors(e.fieldErrors) : {};
      if (Object.keys(fields).length > 0) setErrors(fields);
      else setFormError(errorMessage(e));
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }

  return { attendees, note, errors, formError, saved, submitting, setAttendees, setNote, submit };
}
