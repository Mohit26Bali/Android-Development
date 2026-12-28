/**
 * useMoveBooking.ts: moves a booking to another start time at the same facility, keeping its length.
 *
 * Layer:   hook
 * Uses:    hooks/useAvailability (the days and free slots), services/bookingService (rescheduleReservation),
 *          utils/bookings (which starts leave room for the whole booking), services/ApiError
 * Used by: screens/MoveBookingSection
 * Why:     a booking of 2 hours can only start where 2 free hours follow each other, so only those starts are offered
 *          (the booking's own current hours count as free, so moving it one hour later is possible). The booking's current
 *          start is left out: moving to where it already is changes nothing. The server decides in the end: if the time
 *          was just taken, or the cutoff passed, or a booking limit would be broken, its sentence is shown and the free
 *          times reload so the grid is true again.
 */
import { useMemo, useRef, useState } from "react";

import { Reservation, Slot } from "../models/booking";
import { ApiError, errorMessage } from "../services/ApiError";
import { rescheduleReservation } from "../services/bookingService";
import { bookableHours } from "../utils/bookings";
import { useAvailability } from "./useAvailability";

export function useMoveBooking(reservation: Reservation, onMoved: () => void) {
  const availability = useAvailability(reservation.facilityId, reservation.id);
  const [selected, setSelected] = useState<Slot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [moving, setMoving] = useState(false);
  const busy = useRef(false);
  const { slots } = availability;

  // Starts where the whole booking fits (its own length, back to back), except the time it already has.
  const options = useMemo(
    () => slots.filter((slot, i) => slot.id !== reservation.slotId && bookableHours(slots, i, reservation.hours) >= reservation.hours),
    [slots, reservation.slotId, reservation.hours],
  );
  const index = selected ? slots.findIndex((s) => s.id === selected.id) : -1;
  const endAt = index >= 0 ? slots[index + reservation.hours - 1]?.endAt ?? selected?.endAt ?? "" : "";

  async function move() {
    if (busy.current || !selected) return;
    busy.current = true;
    setMoving(true);
    setError(null);
    try {
      await rescheduleReservation(reservation.id, selected.id);
      onMoved();
    } catch (e) {
      setError(errorMessage(e));
      if (e instanceof ApiError && e.status === 409) {
        setSelected(null);
        availability.reload(); // show what is really free now
      }
    } finally {
      busy.current = false;
      setMoving(false);
    }
  }

  return {
    minDate: availability.minDate,
    maxDate: availability.maxDate,
    selectedDate: availability.selectedDate,
    selectDate: (key: string) => {
      setSelected(null);
      setError(null);
      availability.selectDate(key);
    },
    options,
    loading: availability.loading,
    loadError: availability.error,
    reload: availability.reload,
    selected,
    select: (slot: Slot) => {
      setError(null);
      setSelected(slot);
    },
    endAt,
    error,
    moving,
    move,
  };
}
