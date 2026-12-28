/**
 * useAvailability.ts: the free slots of one facility, for the chosen day.
 *
 * Layer:   hook
 * Uses:    hooks/useAsyncData, services/bookingService, utils/time (the day strip)
 * Used by: screens/BookingSection
 * Why:     `forReservationId` is used when moving a booking: the member's own hours are then offered as free too. The person picks a day on the calendar (from the venue's today up to as far ahead as the server allows) and sees that day's free slots.
 *          Changing the day loads again. `reload` is also called after a booking or a lost race, so the grid always
 *          matches the server.
 */
import { useState } from "react";

import { getAvailability } from "../services/bookingService";
import { dateKeyOf } from "../utils/time";
import { useAsyncData } from "./useAsyncData";
import { useBookingWindow } from "./useBookingWindow";

export function useAvailability(facilityId: number, forReservationId?: number) {
  const { minDate, maxDate } = useBookingWindow(); // the calendar's first and last allowed day
  const [selectedDate, setSelectedDate] = useState(() => dateKeyOf(Date.now()));
  const slots = useAsyncData(() => getAvailability(facilityId, selectedDate, forReservationId), [facilityId, selectedDate, forReservationId]);

  return {
    minDate,
    maxDate,
    selectedDate,
    selectDate: setSelectedDate,
    slots: slots.data ?? [],
    loading: slots.loading,
    error: slots.error,
    reload: slots.reload,
  };
}
