import { useEffect, useState } from "react";

import { SessionExpiredError } from "../services/api";
import { getAddresses } from "../services/addressService";
import { getCart } from "../services/cartService";
import { getOrder } from "../services/orderService";
import { endSession } from "../services/session";

import type { Address } from "../types/address";
import type { OrderResponse } from "../types/order";
import type { PaymentSummary } from "../types/payment";

type Source = { orderId?: string; addressId?: string };

function fromAddress(a: Address): PaymentSummary["address"] {
  return {
    name: a.recipientName,
    lines: [
      a.addressLine1 + (a.addressLine2 ? `, ${a.addressLine2}` : ""),
      `${a.city}, ${a.state} ${a.pinCode}`,
      a.phoneNumber,
    ],
  };
}

// The address copied into the order when it was created
function fromOrder(o: OrderResponse): PaymentSummary["address"] {
  if (!o.deliveryAddressLine1) return null;
  return {
    name: o.recipientName ?? o.customerName,
    lines: [
      o.deliveryAddressLine1 +
        (o.deliveryAddressLine2 ? `, ${o.deliveryAddressLine2}` : ""),
      `${o.deliveryCity ?? ""}, ${o.deliveryState ?? ""} ${o.deliveryPinCode ?? ""}`,
      o.deliveryPhone ?? "",
    ].filter(Boolean),
  };
}

// Loads what the payment screen shows.
//  - with an orderId: that existing unpaid order ("Pay now" on an order)
//  - otherwise: the cart plus the chosen delivery address (a new payment)
export function usePaymentSummary({ orderId, addressId }: Source) {
  const [summary, setSummary] = useState<PaymentSummary | null>(null);
  const [chosenAddressId, setChosenAddressId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        if (orderId) {
          const order = await getOrder(Number(orderId));
          if (!active) return;
          setSummary({
            items: order.items.map((i) => ({
              key: String(i.productId),
              name: i.productName,
              quantity: i.quantity,
              subtotal: i.subtotal,
            })),
            total: order.totalAmount,
            address: fromOrder(order),
          });
          return;
        }

        const [cart, addresses] = await Promise.all([
          getCart(),
          getAddresses(),
        ]);
        if (!active) return;

        const address =
          addresses.find((a) => a.id === Number(addressId)) ??
          addresses.find((a) => a.defaultAddress) ??
          addresses[0] ??
          null;

        setChosenAddressId(address?.id ?? null);
        setSummary({
          items: cart.items.map((i) => ({
            key: String(i.itemId),
            name: i.productName,
            quantity: i.quantity,
            subtotal: i.subtotal,
          })),
          total: cart.totalAmount,
          address: address ? fromAddress(address) : null,
        });
      } catch (err) {
        if (!active) return;
        if (err instanceof SessionExpiredError) {
          await endSession();
          return;
        }
        setError(
          err instanceof Error ? err.message : "Unable to load your order.",
        );
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [orderId, addressId]);

  return { summary, addressId: chosenAddressId, error };
}
