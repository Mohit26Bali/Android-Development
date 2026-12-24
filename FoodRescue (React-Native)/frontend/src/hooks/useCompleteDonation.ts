// The operator marks a reserved donation as collected.
import { useRef, useState } from "react";

import { completeDonation } from "../services/donationService";
import { ApiError, errorMessage } from "../services/ApiError";
import { haptics } from "../utils/haptics";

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
      haptics.success();
      onFinished();
    } catch (e) {
      setError(errorMessage(e));
      if (e instanceof ApiError && e.status === 409) {
        haptics.warning();
        onFinished();
      } else {
        haptics.error();
      }
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }

  return { submitting, error, complete };
}
