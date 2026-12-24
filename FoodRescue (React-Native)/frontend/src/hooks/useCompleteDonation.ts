// The operator marks a reserved donation as collected.
import { useRef, useState } from "react";

import { completeDonation } from "../services/donationService";
import { ApiError, errorMessage } from "../services/ApiError";

export function useCompleteDonation(donationId: number, onFinished: () => void) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  async function complete() {
    if (busy.current) return;
    busy.current = true;
    setSubmitting(true);
    setError(null);
    try {
      await completeDonation(donationId);
      onFinished();
    } catch (e) {
      setError(errorMessage(e));
      if (e instanceof ApiError && e.status === 409) onFinished(); // already changed: show the real status
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }

  return { submitting, error, complete };
}
