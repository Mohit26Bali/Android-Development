/**
 * useBlockForm.ts: the "Block a period" form: a day, a start hour, an end hour and a reason.
 *
 * Layer:   hook
 * Uses:    utils/time (the day strip, the hours as exact moments), utils/validators (the reason), services/adminService
 * Used by: screens/BlockSlotsScreen
 * Why:     the form only collects. The end hour always stays after the start hour, so the "end after start" mistake
 *          cannot be made. The backend refuses a period that holds a confirmed booking (409): that is not a typing
 *          mistake, so its sentence is shown above the button, and the booking has to be cancelled first (blocking
 *          never cancels anyone's booking silently).
 */
import { useRef, useState } from "react";

import { Block } from "../models/admin";
import { useBookingWindow } from "./useBookingWindow";
import { createBlock } from "../services/adminService";
import { errorMessage } from "../services/ApiError";
import { dateKeyOf, toInstant } from "../utils/time";
import { blockReasonProblem } from "../utils/validators";

export function useBlockForm(facilityId: number | null, onBlocked: (block: Block) => void) {
  const { minDate, maxDate } = useBookingWindow();
  const [date, setDate] = useState(() => dateKeyOf(Date.now()));
  const [startHour, setStartHourState] = useState(9);
  const [endHour, setEndHour] = useState(10);
  const [reason, setReasonState] = useState("");
  const [reasonError, setReasonError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const busy = useRef(false);

  // Moving the start past the end pushes the end along with it.
  function setStartHour(hour: number) {
    setStartHourState(hour);
    if (endHour <= hour) setEndHour(hour + 1);
  }

  function setReason(text: string) {
    setReasonState(text);
    setReasonError(undefined);
  }

  async function submit() {
    if (busy.current || facilityId === null) return;
    const problem = blockReasonProblem(reason);
    if (problem) {
      setReasonError(problem);
      return;
    }
    busy.current = true;
    setSubmitting(true);
    setFormError(null);
    try {
      const block = await createBlock({ facilityId, startAt: toInstant(date, startHour), endAt: toInstant(date, endHour), reason });
      setReasonState("");
      onBlocked(block);
    } catch (e) {
      setFormError(errorMessage(e));
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }

  return { minDate, maxDate, date, setDate, startHour, setStartHour, endHour, setEndHour, reason, setReason, reasonError, formError, submitting, submit };
}
