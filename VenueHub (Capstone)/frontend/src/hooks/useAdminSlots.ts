/**
 * useAdminSlots.ts: one facility's slots for a chosen day, and making more slots.
 *
 * Layer:   hook
 * Uses:    hooks/useAsyncData, services/adminService, utils/time (the day strip)
 * Used by: screens/AdminSlotsScreen
 * Why:     the administrator picks a day on the calendar and sees every hour of that day and what is happening to it.
 *          Slots are normally made automatically (when a facility is created, and by an hourly top-up), so this screen
 *          is mostly for LOOKING; "make slots" is for the rare day that has none (for example a facility whose opening
 *          hours were widened). Making slots is safe to repeat: days that already have them are left alone. The count of
 *          new slots made is reported, so "0 new slots" tells the administrator nothing was missing.
 */
import { useRef, useState } from "react";

import { createSlots, listAdminSlots } from "../services/adminService";
import { errorMessage } from "../services/ApiError";
import { dateKeyOf } from "../utils/time";
import { useAsyncData } from "./useAsyncData";
import { useBookingWindow } from "./useBookingWindow";

export function useAdminSlots(facilityId: number) {
  const { minDate, maxDate, daysAhead } = useBookingWindow();
  const [selectedDate, setSelectedDate] = useState(() => dateKeyOf(Date.now()));
  const slots = useAsyncData(() => listAdminSlots(facilityId, selectedDate), [facilityId, selectedDate]);
  const [making, setMaking] = useState(false);
  const [notice, setNotice] = useState<{ tone: "success" | "danger"; message: string } | null>(null);
  const busy = useRef(false);

  /** Makes slots from `dateKey` for `count` days, then reloads the day on screen. */
  async function make(dateKey: string, count: number) {
    if (busy.current) return;
    busy.current = true;
    setMaking(true);
    setNotice(null);
    try {
      const made = await createSlots(facilityId, dateKey, count);
      setNotice({ tone: "success", message: made === 0 ? "Nothing was missing: every slot already exists." : `Made ${made} new ${made === 1 ? "slot" : "slots"}.` });
      void slots.reload();
    } catch (e) {
      setNotice({ tone: "danger", message: errorMessage(e) });
    } finally {
      busy.current = false;
      setMaking(false);
    }
  }

  return {
    minDate,
    maxDate,
    daysAhead,
    selectedDate,
    selectDate: (key: string) => {
      setNotice(null);
      setSelectedDate(key);
    },
    slots: slots.data ?? [],
    loading: slots.loading,
    error: slots.error,
    reload: slots.reload,
    making,
    notice,
    clearNotice: () => setNotice(null),
    make,
  };
}
