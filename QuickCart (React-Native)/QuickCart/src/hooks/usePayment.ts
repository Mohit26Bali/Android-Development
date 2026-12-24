import { useEffect, useRef, useState } from "react";
import { BackHandler } from "react-native";

import { SessionExpiredError } from "../services/api";
import {
  createPaymentOrder,
  loadPrefill,
  payWithRazorpay,
  reconcilePayment,
  reportPaymentFailed,
  startCheckout,
  verifyPayment,
} from "../services/paymentService";
import { endSession } from "../services/session";

import type { OrderResponse } from "../types/order";
import type { PaymentStep } from "../types/payment";

const NOT_CHARGED =
  "You were not charged. Your cart is saved, so you can try again.";

type Target = {
  orderId?: string; // pay an existing unpaid order
  addressId: number | null; // or start a new payment from the cart
};

// The whole payment journey: ask our server, open Razorpay, have our server
// check the result. The phone never decides that a payment is real.
export function usePayment({ orderId, addressId }: Target) {
  const [step, setStep] = useState<PaymentStep>({ name: "review" });

  // Stops a double tap from starting two payments
  const busy = useRef(false);

  // While working, the Back button must not leave the screen
  const working = step.name === "opening" || step.name === "confirming";
  useEffect(() => {
    const sub = BackHandler.addEventListener(
      "hardwareBackPress",
      () => working,
    );
    return () => sub.remove();
  }, [working]);

  function showOutcome(order: OrderResponse) {
    setStep(
      order.status === "CANCELLED"
        ? { name: "refund", order }
        : { name: "success", order },
    );
  }

  async function pay() {
    if (busy.current) return;
    if (!orderId && addressId === null) return;
    busy.current = true;

    let razorpayOrderId: string | null = null;

    try {
      setStep({ name: "opening" });

      const checkout = orderId
        ? await createPaymentOrder(Number(orderId))
        : await startCheckout(addressId);
      razorpayOrderId = checkout.razorpayOrderId;

      const result = await payWithRazorpay(checkout, await loadPrefill());

      if (result.kind !== "success") {
        // It may still have been paid (the window closed right after paying)
        setStep({ name: "confirming" });
        const settled = await reconcilePayment().catch(() => null);
        if (settled?.paid && settled.order) {
          showOutcome(settled.order);
          return;
        }

        await reportPaymentFailed(
          checkout.razorpayOrderId,
          result.reason,
        ).catch(() => undefined);
        setStep({
          name: "failed",
          title:
            result.kind === "failed"
              ? "Payment failed"
              : "Payment not completed",
          message: NOT_CHARGED,
        });
        return;
      }

      // The backend checks the signature, and only then confirms the order
      setStep({ name: "confirming" });
      showOutcome(
        await verifyPayment(
          checkout.razorpayOrderId,
          result.paymentId,
          result.signature,
        ),
      );
    } catch (err) {
      if (err instanceof SessionExpiredError) {
        await endSession();
        return;
      }

      // Something broke after the payment was created: free it for a retry
      if (razorpayOrderId) {
        await reportPaymentFailed(razorpayOrderId, "App error").catch(
          () => undefined,
        );
      }

      setStep({
        name: "failed",
        title: "Payment could not be completed",
        message:
          (err instanceof Error
            ? err.message
            : "Unable to start the payment.") +
          '\n\nIf money was taken, open your cart and tap "I already paid: check status".',
      });
    } finally {
      busy.current = false;
    }
  }

  return { step, setStep, working, pay };
}
