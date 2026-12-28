/**
 * razorpayNative.ts: Razorpay's own checkout screen (the native SDK), when this build has it.
 *
 * Layer:   service (the only code that touches react-native-razorpay)
 * Uses:    react-native-razorpay (loaded on demand), api.ts
 * Used by: usePayment
 * Why:     the SDK opens Razorpay's checkout over the app (UPI apps, saved cards) and hands back a payment id and a SIGNATURE;
 *          the app sends those to the backend, which recomputes the signature with the secret and only then confirms the
 *          booking. The amount comes from the server's order, never from the phone. The SDK is native code, so it exists only
 *          in a development or release build. In Expo Go, or in a build made without it, loading it fails, and the answer
 *          is "unavailable": the caller then uses the hosted checkout page instead. Paying is the person's choice, so closing
 *          the screen is "cancelled", not an error.
 */
import { request } from "./api";

export type NativeResult = "paid" | "cancelled" | "unavailable";

export interface NativeOrder {
  keyId: string;
  orderId: string;
  amountPaise: number;
  /** Shown under the amount, e.g. "Badminton Court 1, 12 Jan 18:00". */
  description: string;
}

interface Checkout {
  open(options: Record<string, unknown>): Promise<{ razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }>;
}

function loadCheckout(): Checkout | null {
  try {
    const mod = require("react-native-razorpay"); // an optional dependency: missing in Expo Go
    const checkout = (mod.default ?? mod) as Checkout | undefined;
    return checkout && typeof checkout.open === "function" ? checkout : null;
  } catch {
    return null;
  }
}

export async function payWithNativeCheckout(order: NativeOrder): Promise<NativeResult> {
  const checkout = loadCheckout();
  if (!checkout || !order.keyId) return "unavailable";
  try {
    const done = await checkout.open({
      key: order.keyId,
      order_id: order.orderId,
      amount: order.amountPaise,
      currency: "INR",
      name: "VenueHub",
      description: order.description,
      theme: { color: "#0E7C70" },
    });
    await request<unknown>("POST", "/payments/verify", { orderId: done.razorpay_order_id, paymentId: done.razorpay_payment_id, signature: done.razorpay_signature });
    return "paid";
  } catch (e) {
    // The SDK rejects with { code, description } when the person closes it or the payment fails. Anything else (no native
    // module in this build, a TypeError) means the SDK is not really there, so the hosted page takes over. A refused
    // /payments/verify is an ApiError and is left to the caller, which shows its message.
    const sdkRefusal = typeof e === "object" && e !== null && "code" in e && "description" in e;
    if (sdkRefusal) return "cancelled";
    if (e instanceof Error && "status" in e) throw e;
    return "unavailable";
  }
}
