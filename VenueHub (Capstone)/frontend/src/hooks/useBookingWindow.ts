/**
 * useBookingWindow.ts: the first and last day a member can pick on the calendar.
 *
 * Layer:   hook
 * Uses:    hooks/useSettings (how many days ahead the server keeps slots), utils/time
 * Used by: useAvailability, useBlockForm, useAdminSlots
 * Why:     the first day is today in the venue's time; the last is `slotDaysAhead` days on, which the SERVER decides
 *          (app.slot-days-ahead, 60 by default), so the calendar never offers a day that has no slots and a change on the
 *          server changes the app with no new build. Until the settings arrive it offers 14 days, a safe size, then widens.
 */
import { useMemo } from "react";

import { addDays, dateKeyOf } from "../utils/time";
import { useSettings } from "./useSettings";

const FALLBACK_DAYS = 14;

export function useBookingWindow() {
  const settings = useSettings();
  const daysAhead = settings.data?.slotDaysAhead ?? FALLBACK_DAYS;
  return useMemo(() => {
    const minDate = dateKeyOf(Date.now());
    return { minDate, maxDate: addDays(minDate, daysAhead - 1), daysAhead };
  }, [daysAhead]);
}
