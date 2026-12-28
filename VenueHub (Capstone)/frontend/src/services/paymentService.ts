/**
 * paymentService.ts: paying for a booking.
 *
 * Layer:   service
 * Uses:    api.ts, config.ts (the server address, to complete the checkout page address), models/booking.ts,
 *          react-native's Linking (to open the checkout page in the phone's browser)
 * Used by: usePayment
 * Why:     the amount, the order and whether a payment is real are all decided by the server; the app only asks to
 *          pay and shows the result. Two providers: "demo" (no real money: one call completes the payment) and
 *          "razorpay" (the server gives a checkout web page; the phone's browser opens it, the member pays there, and
 *          the server confirms the booking by itself, so the app just reloads its list when the member comes back).
 */
import { Linking } from "react-native";

import { PaymentInfo, Reservation } from "../models/booking";
import { request } from "./api";
import { API_URL } from "./config";

interface PaymentResponse {
  id: number;
  reservationId: number;
  provider: "demo" | "razorpay";
  orderId: string;
  amountPaise: number;
  payUrl: string | null;
}

/** POST /reservations/{id}/pay: opens (or reuses) the order of an unpaid booking. */
export async function startPayment(reservationId: number): Promise<PaymentInfo> {
  const r = await request<PaymentResponse>("POST", `/reservations/${reservationId}/pay`);
  return { id: r.id, reservationId: r.reservationId, provider: r.provider, orderId: r.orderId, amountPaise: r.amountPaise, payUri: r.payUrl ? `${API_URL}${r.payUrl}` : null };
}

/** POST /reservations/{id}/demo-pay: completes the payment with the demo provider (no real money). */
export function demoPay(reservationId: number): Promise<Reservation> {
  return request<Reservation>("POST", `/reservations/${reservationId}/demo-pay`);
}

/** Opens the provider's checkout page in the phone's browser. */
export function openCheckout(uri: string): Promise<void> {
  return Linking.openURL(uri);
}
