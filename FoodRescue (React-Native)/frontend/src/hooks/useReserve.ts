// Reserving a donation: the optional pickup note, the call, and what to do when it works or is refused.
import { useRef, useState } from "react";

import { Reservation } from "../models/reservation";
import { reserveDonation } from "../services/donationService";
import { ApiError, errorMessage } from "../services/ApiError";

export function useReserve(donationId: number, onReserved: (reservation: Reservation) => void, onRefused: () => void) {
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false); // blocks a second tap before the screen has re-drawn

  async function reserve() {
    if (busy.current) return;
    busy.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const reservation = await reserveDonation(donationId, note.trim() || undefined);
      onReserved(reservation);
    } catch (e) {
      setError(errorMessage(e));
      // 409 = someone else got it first, 404 = it is gone: reload the screen so it shows the real status
      if (e instanceof ApiError && (e.status === 409 || e.status === 404)) onRefused();
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }

  return { note, setNote, submitting, error, reserve };
}
