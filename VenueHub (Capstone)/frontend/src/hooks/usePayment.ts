/**
 * usePayment.ts: pays for one unpaid booking and reports how it went.
 *
 * Layer:   hook
 * Uses:    services/paymentService, services/ApiError
 * Used by: screens/MyBookingsScreen
 * Why:     paying works differently per provider, but the screen should not care. With the DEMO provider one call
 *          completes the payment, so the list is reloaded at once. With RAZORPAY the checkout page opens in the browser;
 *          the server confirms the booking when the member finishes there, and the list reloads when the app comes
 *          back (useMyReservations). While a payment is starting, its booking id is in `busyId`, so its button shows a
 *          spinner and a second tap does nothing. A refusal (for example "The time to pay has run out") is kept in
 *          `error` for the screen to show, and the list reloads either way, so it always matches the server.
 */
import { useRef, useState } from "react";

import { Reservation } from "../models/booking";
import { errorMessage } from "../services/ApiError";
import { listMyReservations } from "../services/bookingService";
import { demoPay, openCheckout, startPayment } from "../services/paymentService";
import { payWithNativeCheckout } from "../services/razorpayNative";
import { formatDateTime } from "../utils/time";

export function usePayment(onChanged: () => void) {
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [justPaid, setJustPaid] = useState<Reservation | null>(null); // set when a payment is KNOWN to have gone through
  const busy = useRef(false);

  async function pay(reservation: Reservation) {
    if (busy.current) return;
    busy.current = true;
    setBusyId(reservation.id);
    setError(null);
    try {
      const info = await startPayment(reservation.id);
      if (info.provider === "demo") {
        await demoPay(reservation.id);
        setJustPaid(reservation);
      } else {
        // Razorpay's own screen when this build has it; otherwise the hosted checkout page in an in-app tab.
        const native = await payWithNativeCheckout({ keyId: info.keyId, orderId: info.orderId, amountPaise: info.amountPaise, description: `${reservation.facilityName}, ${formatDateTime(reservation.startAt)}` });
        if (native === "unavailable" && info.payUri) await openCheckout(info.payUri); // returns when the person closes the tab
        const now = (await listMyReservations()).find((r) => r.id === reservation.id);
        if (now?.status === "CONFIRMED") setJustPaid(now); // the server confirms by itself after Razorpay reports success
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      busy.current = false;
      setBusyId(null);
      onChanged();
    }
  }

  return { busyId, error, justPaid, clearPaid: () => setJustPaid(null), clearError: () => setError(null), pay };
}
