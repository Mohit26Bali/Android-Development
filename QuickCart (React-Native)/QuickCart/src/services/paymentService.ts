import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";

import { API_BASE_URL, readError, SessionExpiredError } from "./api";
import { getCustomerProfile } from "./customerService";
import { getToken } from "./tokenService";
import { toIndianMobile } from "../utils/phone";

import type { OrderResponse } from "../types/order";

// Online payment (Razorpay). The app only OPENS the payment and passes along
// what Razorpay returns. The backend decides whether the payment is real.

export type Checkout = {
  orderId: number;
  attemptNumber: number; // 1 = first try, 2 = retry of the same order
  razorpayOrderId: string;
  amountPaise: number;
  currency: string;
  keyId: string;
};

// The payment page sends the customer back here when it is done
export const PAYMENT_REDIRECT = "quickcart://payment";

// The page that shows Razorpay's payment window. It lives on our backend.
export function paymentPageUrl(razorpayOrderId: string): string {
  return `${API_BASE_URL.replace(/\/api$/, "")}/pay/${razorpayOrderId}`;
}

async function paymentRequest<T>(path: string, body: object): Promise<T> {
  const token = await getToken();

  if (!token) {
    throw new SessionExpiredError("Please log in again");
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/payments${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(
      "Cannot reach the QuickCart server. Is the backend running?",
    );
  }

  if (response.status === 401) {
    throw new SessionExpiredError("Please log in again");
  }

  if (!response.ok) {
    throw new Error(
      await readError(response, "The payment could not be processed."),
    );
  }

  return (await response.json()) as T;
}

// Step 1: the backend creates the unpaid order and the Razorpay payment
export function startCheckout(addressId: number | null): Promise<Checkout> {
  return paymentRequest<Checkout>("/checkout", addressId ? { addressId } : {});
}

// Same as startCheckout, for an order that already exists and is unpaid
// (the "Pay now" button on an order). Reuses its open payment attempt.
type PaymentOrder = {
  orderId: number;
  paymentId: number;
  razorpayOrderId: string;
  razorpayKeyId: string;
  amount: number; // paise
  currency: string;
  attemptNumber: number;
};

export async function createPaymentOrder(orderId: number): Promise<Checkout> {
  const p = await paymentRequest<PaymentOrder>(`/orders/${orderId}`, {});
  return {
    orderId: p.orderId,
    attemptNumber: p.attemptNumber,
    razorpayOrderId: p.razorpayOrderId,
    amountPaise: p.amount,
    currency: p.currency,
    keyId: p.razorpayKeyId,
  };
}

// Step 3: the backend checks the signature and confirms the order
export function verifyPayment(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string,
): Promise<OrderResponse> {
  return paymentRequest<OrderResponse>("/verify", {
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
  });
}

// The customer closed the payment window, or the payment failed
export function reportPaymentFailed(
  razorpayOrderId: string,
  reason: string,
): Promise<{ status: string }> {
  return paymentRequest<{ status: string }>("/failed", {
    razorpayOrderId,
    reason,
  });
}

// "Did my payment go through?" The backend asks Razorpay itself and, if a
// payment of the right amount was made, settles the order.
export type Reconcile = { paid: boolean; order: OrderResponse | null };

export function reconcilePayment(): Promise<Reconcile> {
  return paymentRequest<Reconcile>("/reconcile", {});
}

// ---------------------------------------------------------------------------
// Opening Razorpay's payment window.
// 1. Preferred: Razorpay's own native SDK (react-native-razorpay). It is a
//    native module, so it exists only in an app built with it.
// 2. Fallback: our payment page in the phone's browser. Used when the SDK is
//    not in this build (for example Expo Go or an older development build).
// Either way the app only gets back the three values Razorpay returns. The
// backend checks them. Nothing here decides that a payment is real.
// ---------------------------------------------------------------------------

export type PayResult =
  | { kind: "success"; paymentId: string; signature: string }
  | { kind: "cancelled"; reason: string }
  | { kind: "failed"; reason: string };

type RazorpaySdk = {
  open: (options: Record<string, unknown>) => Promise<{
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
  }>;
};

function loadRazorpaySdk(): RazorpaySdk | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require("react-native-razorpay");
    const sdk = (mod?.default ?? mod) as RazorpaySdk | undefined;
    return sdk && typeof sdk.open === "function" ? sdk : null;
  } catch {
    return null;
  }
}

// The customer's details, so Razorpay does not ask for them again
export type Prefill = { name?: string; email?: string; contact?: string };

// Never throws: if the profile cannot be read, Razorpay simply asks.
export async function loadPrefill(): Promise<Prefill> {
  try {
    const profile = await getCustomerProfile();
    const contact = toIndianMobile(profile.phoneNumber);
    return {
      name: profile.name || undefined,
      email: profile.email || undefined,
      ...(contact ? { contact } : {}),
    };
  } catch {
    return {};
  }
}

export function payWithRazorpay(
  checkout: Checkout,
  prefill: Prefill = {},
): Promise<PayResult> {
  const sdk = loadRazorpaySdk();
  return sdk ? payWithSdk(sdk, checkout, prefill) : payWithBrowser(checkout);
}

async function payWithSdk(
  sdk: RazorpaySdk,
  checkout: Checkout,
  prefill: Prefill,
): Promise<PayResult> {
  try {
    const data = await sdk.open({
      key: checkout.keyId, // the PUBLIC key id
      amount: checkout.amountPaise, // paise, exactly as the server sent it
      currency: checkout.currency,
      order_id: checkout.razorpayOrderId,
      name: "QuickCart",
      description: `Order #${checkout.orderId}`,
      prefill,
      theme: { color: "#2563eb" },
    });

    return {
      kind: "success",
      paymentId: data.razorpay_payment_id,
      signature: data.razorpay_signature,
    };
  } catch (err) {
    // Razorpay rejects with { code, description }. 2 = the customer closed it.
    const e = err as { code?: number; description?: string };
    if (e?.code === 2) {
      return { kind: "cancelled", reason: "Payment cancelled" };
    }
    return {
      kind: "failed",
      reason: e?.description || "Payment failed",
    };
  }
}

async function payWithBrowser(checkout: Checkout): Promise<PayResult> {
  const result = await WebBrowser.openAuthSessionAsync(
    paymentPageUrl(checkout.razorpayOrderId),
    PAYMENT_REDIRECT,
  );

  if (result.type !== "success") {
    return { kind: "cancelled", reason: "Payment window closed" };
  }

  const params = Linking.parse(result.url).queryParams ?? {};
  const status = String(params.status ?? "");
  const paymentId = String(params.razorpay_payment_id ?? "");
  const signature = String(params.razorpay_signature ?? "");

  if (status === "success" && paymentId && signature) {
    return { kind: "success", paymentId, signature };
  }
  if (status === "failed") {
    return {
      kind: "failed",
      reason: String(params.reason ?? "Payment failed"),
    };
  }
  return { kind: "cancelled", reason: "Payment cancelled" };
}
