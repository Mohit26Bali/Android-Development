// Reserving a donation from the sheet: the optional pickup note, the call, and the outcome.
import { useRef, useState } from "react";

import { Reservation } from "../models/reservation";
import { runReserve } from "../utils/reserveFlow";

export function useReserve(donationId: number, onReserved: (reservation: Reservation) => void, onRefused: (message: string) => void) {
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false); // blocks a second tap before the screen has re-drawn

  async function reserve() {
    if (busy.current) return;
    busy.current = true;
    setSubmitting(true);
    setError(null);
    await runReserve(donationId, note, {
      onReserved,
      onRefused,
      onFailed: setError, // stays in the sheet so the person can try again
    });
    busy.current = false;
    setSubmitting(false);
  }

  return { note, setNote, submitting, error, reserve };
}
