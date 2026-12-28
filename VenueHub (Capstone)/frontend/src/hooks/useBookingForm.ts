/**
 * useBookingForm.ts: the confirm sheet's logic: how many people, a note, and booking.
 *
 * Layer:   hook
 * Uses:    utils/validators (check before sending), services/bookingService (book), services/ApiError
 * Used by: screens/BookingSection
 * Why:     the sheet only draws. `bookable` is how many back-to-back hours fit from the chosen slot (the facility's
 *          longest booking, cut short by the next taken hour). A chosen PURPOSE can shorten it further (a class may be
 *          limited to 2 hours in a hall that allows 8), so the hours offered are worked out here and returned as
 *          `maxHours`. When the facility has purposes, one must be chosen. A 409 from the backend means someone else got the slot first: that is not a form
 *          mistake, so it is handed to `onConflict` (the screen closes the sheet, says so and refreshes the grid)
 *          rather than shown as a field error. A wrong attendee count comes back as a field error and is shown
 *          under the stepper.
 */
import { useEffect, useRef, useState } from "react";

import { Purpose, Reservation, Slot } from "../models/booking";
import { createReservation } from "../services/bookingService";
import { ApiError, errorMessage } from "../services/ApiError";
import { allowedHours } from "../utils/bookings";
import { BookingValues, FieldErrors, bookingFieldErrors, validateBooking } from "../utils/validators";

interface Handlers {
  onBooked: (reservation: Reservation) => void;
  onConflict: (message: string) => void;
}

export function useBookingForm(capacity: number, slot: Slot | null, bookable: number, purposes: Purpose[], handlers: Handlers) {
  const [values, setValues] = useState<BookingValues>({ attendees: 1, hours: 1, purposeId: null, note: "" });
  const [errors, setErrors] = useState<FieldErrors<keyof BookingValues>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const busy = useRef(false);

  // A new slot starts a fresh form.
  useEffect(() => {
    setValues({ attendees: 1, hours: 1, purposeId: null, note: "" });
    setErrors({});
    setFormError(null);
  }, [slot?.id]);

  const chosen = purposes.find((p) => p.id === values.purposeId) ?? null;
  const maxHours = allowedHours(bookable, chosen ? chosen.maxHours : null);

  // Choosing a purpose may shorten what is allowed, so the hours already chosen are pulled back if needed.
  function setPurposeId(purposeId: number) {
    const purpose = purposes.find((p) => p.id === purposeId) ?? null;
    const limit = allowedHours(bookable, purpose ? purpose.maxHours : null);
    setValues((current) => ({ ...current, purposeId, hours: Math.min(current.hours, limit) }));
    setErrors((current) => ({ ...current, purposeId: undefined, hours: undefined }));
  }

  function setAttendees(attendees: number) {
    setValues((current) => ({ ...current, attendees }));
    setErrors((current) => ({ ...current, attendees: undefined }));
  }

  function setHours(hours: number) {
    setValues((current) => ({ ...current, hours }));
    setErrors((current) => ({ ...current, hours: undefined }));
  }

  function setNote(note: string) {
    setValues((current) => ({ ...current, note }));
    setErrors((current) => ({ ...current, note: undefined }));
  }

  async function submit() {
    if (busy.current || !slot) return;
    const found = validateBooking(values, capacity, maxHours, purposes.length > 0);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }
    busy.current = true;
    setSubmitting(true);
    setFormError(null);
    try {
      handlers.onBooked(await createReservation({ slotId: slot.id, ...values }));
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) handlers.onConflict(e.message);
      else {
        const fields = e instanceof ApiError ? bookingFieldErrors(e.fieldErrors) : {};
        if (Object.keys(fields).length > 0) setErrors(fields);
        else setFormError(errorMessage(e));
      }
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }

  return { values, errors, formError, submitting, maxHours, setAttendees, setHours, setPurposeId, setNote, submit };
}
