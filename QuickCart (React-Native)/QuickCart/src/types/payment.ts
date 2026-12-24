import type { OrderResponse } from "./order";

// What the payment screen shows before the customer pays. It comes either
// from the cart (a new payment) or from an existing unpaid order.
export type PaymentSummary = {
  items: { key: string; name: string; quantity: number; subtotal: number }[];
  total: number;
  address: {
    name: string;
    lines: string[];
  } | null;
};

// Where the payment screen is in its journey
export type PaymentStep =
  | { name: "review" }
  | { name: "opening" } // asking our server, then opening Razorpay
  | { name: "confirming" } // our server is checking the payment
  | { name: "success"; order: OrderResponse }
  | { name: "refund"; order: OrderResponse } // paid, but an item sold out
  | { name: "failed"; title: string; message: string };
