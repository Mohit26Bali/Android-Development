/**
 * paymentService.ts: paying for a booking.
 *
 * Layer:   service
 * Uses:    api.ts, config.ts (the server address, to complete the checkout page address), models/booking.ts,
 *          expo-web-browser (the checkout page opens in an in-app tab)
 * Used by: usePayment
 * Why:     the amount, the order and whether a payment is real are all decided by the server; the app only asks to
 *          pay and shows the result. Two providers: "demo" (no real money: one call completes the payment) and
 *          "razorpay" (the server gives a checkout web page; an in-app browser tab opens it, the member pays there, and
 *          the server confirms the booking by itself, so the app just reloads its list when the member comes back).
 */
import * as WebBrowser from "expo-web-browser";

import { PaymentInfo, Reservation } from "../models/booking";
import { request } from "./api";
import { getApiUrl } from "./config";

interface PaymentResponse {
  id: number;
  reservationId: number;
  provider: "demo" | "razorpay";
  orderId: string;
  amountPaise: number;
  payUrl: string | null;
  keyId: string | null;
}

/** POST /reservations/{id}/pay: opens (or reuses) the order of an unpaid booking. */
export async function startPayment(reservationId: number): Promise<PaymentInfo> {
  const r = await request<PaymentResponse>("POST", `/reservations/${reservationId}/pay`);
  return { id: r.id, reservationId: r.reservationId, provider: r.provider, orderId: r.orderId, amountPaise: r.amountPaise, payUri: r.payUrl ? `${getApiUrl()}${r.payUrl}` : null, keyId: r.keyId ?? "" };
}

/** POST /reservations/{id}/demo-pay: completes the payment with the demo provider (no real money). */
export function demoPay(reservationId: number): Promise<Reservation> {
  return request<Reservation>("POST", `/reservations/${reservationId}/demo-pay`);
}

/** Opens the provider's checkout page in the phone's browser. */
/** Opens the checkout page in an in-app browser tab. Resolves when the person closes it (after paying or giving up). */
export async function openCheckout(uri: string): Promise<void> {
  await WebBrowser.openBrowserAsync(uri, { toolbarColor: "#142B3B", controlsColor: "#FFFFFF", showTitle: true });
}
