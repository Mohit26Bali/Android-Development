import { useEffect, useMemo, useRef, useState } from "react";

import {
  ActivityIndicator,
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Icon from "../components/Icon";
import { SessionExpiredError } from "../services/api";
import { getAddresses } from "../services/addressService";
import { getCart } from "../services/cartService";
import {
  payWithRazorpay,
  reconcilePayment,
  reportPaymentFailed,
  startCheckout,
  verifyPayment,
} from "../services/paymentService";
import { endSession } from "../services/session";
import { useTheme, type Theme } from "../theme";

import type { Address } from "../types/address";
import type { CartResponse } from "../types/cartApi";
import type { OrderResponse } from "../types/order";

// The payment screen. It shows what the customer is paying for, then walks
// through: paying -> confirming -> success or failure. All the real checking
// happens on the backend; this screen only shows what is going on.
type Step =
  | { name: "review" }
  | { name: "opening" } // asking our server, then opening Razorpay
  | { name: "confirming" } // our server is checking the payment
  | { name: "success"; order: OrderResponse }
  | { name: "refund"; order: OrderResponse } // paid, but an item sold out
  | { name: "failed"; title: string; message: string };

const NOT_CHARGED =
  "You were not charged. Your cart is saved, so you can try again.";

export default function PaymentScreen() {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const insets = useSafeAreaInsets();

  const { addressId } = useLocalSearchParams<{ addressId?: string }>();

  const [cart, setCart] = useState<CartResponse | null>(null);
  const [address, setAddress] = useState<Address | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [step, setStep] = useState<Step>({ name: "review" });

  // Stops a double tap from starting two payments
  const busy = useRef(false);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [cartData, addresses] = await Promise.all([
          getCart(),
          getAddresses(),
        ]);
        if (!active) return;

        setCart(cartData);
        const wanted = Number(addressId);
        setAddress(
          addresses.find((a) => a.id === wanted) ??
            addresses.find((a) => a.defaultAddress) ??
            addresses[0] ??
            null,
        );
      } catch (err) {
        if (!active) return;
        if (err instanceof SessionExpiredError) {
          await endSession();
          return;
        }
        setLoadError(
          err instanceof Error ? err.message : "Unable to load your order.",
        );
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [addressId]);

  // While the payment is being opened or checked, the Back button must not
  // leave the screen
  const working = step.name === "opening" || step.name === "confirming";
  useEffect(() => {
    const sub = BackHandler.addEventListener(
      "hardwareBackPress",
      () => working,
    );
    return () => sub.remove();
  }, [working]);

  async function handlePay() {
    if (busy.current || !address) return;
    busy.current = true;

    let razorpayOrderId: string | null = null;

    try {
      setStep({ name: "opening" });

      const checkout = await startCheckout(address.id);
      razorpayOrderId = checkout.razorpayOrderId;

      const result = await payWithRazorpay(checkout);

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
      const order = await verifyPayment(
        checkout.razorpayOrderId,
        result.paymentId,
        result.signature,
      );
      showOutcome(order);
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

  function showOutcome(order: OrderResponse) {
    if (order.status === "CANCELLED") {
      setStep({ name: "refund", order });
    } else {
      setStep({ name: "success", order });
    }
  }

  function viewOrder(order: OrderResponse) {
    router.replace({
      pathname: "/order-details",
      params: { orderId: String(order.orderId) },
    } as never);
  }

  // ---- Working: the customer must not tap anything ----
  if (working) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={styles.centerTitle}>
          {step.name === "opening"
            ? "Opening secure payment..."
            : "Confirming your payment..."}
        </Text>
        <Text style={styles.centerText}>
          Please do not close the app or press Back.
        </Text>
      </View>
    );
  }

  // ---- Success ----
  if (step.name === "success") {
    const order = step.order;
    return (
      <View style={[styles.center, { paddingBottom: insets.bottom + 20 }]}>
        <View style={[styles.badge, { backgroundColor: theme.success }]}>
          <Icon name="check" size={44} color="#ffffff" strokeWidth={3} />
        </View>
        <Text style={styles.centerTitle}>Payment successful</Text>
        <Text style={styles.centerText}>
          Order #{order.orderId} is confirmed.
        </Text>
        <Text style={styles.bigAmount}>₹{order.totalAmount.toFixed(2)}</Text>

        <Pressable
          style={styles.primaryButton}
          onPress={() => viewOrder(order)}
          accessibilityRole="button"
        >
          <Text style={styles.primaryText}>View order</Text>
        </Pressable>
        <Pressable
          style={styles.linkButton}
          onPress={() => router.replace("/products")}
          accessibilityRole="button"
        >
          <Text style={styles.linkText}>Continue shopping</Text>
        </Pressable>
      </View>
    );
  }

  // ---- Paid, but an item sold out ----
  if (step.name === "refund") {
    return (
      <View style={[styles.center, { paddingBottom: insets.bottom + 20 }]}>
        <View style={[styles.badge, { backgroundColor: theme.warning }]}>
          <Text style={styles.badgeMark}>!</Text>
        </View>
        <Text style={styles.centerTitle}>Payment received, but...</Text>
        <Text style={styles.centerText}>
          An item sold out while you were paying, so the order was cancelled.
          Your payment will be refunded.
        </Text>

        <Pressable
          style={styles.primaryButton}
          onPress={() => router.replace("/products")}
          accessibilityRole="button"
        >
          <Text style={styles.primaryText}>Back to shopping</Text>
        </Pressable>
      </View>
    );
  }

  // ---- Failed or cancelled ----
  if (step.name === "failed") {
    return (
      <View style={[styles.center, { paddingBottom: insets.bottom + 20 }]}>
        <View style={[styles.badge, { backgroundColor: theme.danger }]}>
          <Icon name="close" size={40} color="#ffffff" strokeWidth={3} />
        </View>
        <Text style={styles.centerTitle}>{step.title}</Text>
        <Text style={styles.centerText}>{step.message}</Text>

        <Pressable
          style={styles.primaryButton}
          onPress={() => setStep({ name: "review" })}
          accessibilityRole="button"
        >
          <Text style={styles.primaryText}>Try again</Text>
        </Pressable>
        <Pressable
          style={styles.linkButton}
          onPress={() => router.back()}
          accessibilityRole="button"
        >
          <Text style={styles.linkText}>Back to cart</Text>
        </Pressable>
      </View>
    );
  }

  // ---- Review ----
  if (loadError) {
    return (
      <View style={styles.center}>
        <Text style={styles.centerTitle}>Could not load your order</Text>
        <Text style={styles.centerText}>{loadError}</Text>
        <Pressable style={styles.primaryButton} onPress={() => router.back()}>
          <Text style={styles.primaryText}>Back to cart</Text>
        </Pressable>
      </View>
    );
  }

  if (!cart) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  const canPay = cart.items.length > 0 && address !== null;

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable
          onPress={() => router.back()}
          style={styles.headerBack}
          accessibilityRole="button"
          accessibilityLabel="Back to cart"
          hitSlop={8}
        >
          <Icon name="chevronLeft" size={24} color={theme.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Payment</Text>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 120 + insets.bottom },
        ]}
      >
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Order summary</Text>

          {cart.items.map((item) => (
            <View key={item.itemId} style={styles.itemRow}>
              <Text style={styles.itemName} numberOfLines={2}>
                {item.productName}
                <Text style={styles.itemQty}> × {item.quantity}</Text>
              </Text>
              <Text style={styles.itemPrice}>₹{item.subtotal.toFixed(2)}</Text>
            </View>
          ))}

          <View style={styles.divider} />
          <View style={styles.itemRow}>
            <Text style={styles.totalLabel}>Total to pay</Text>
            <Text style={styles.totalValue}>
              ₹{cart.totalAmount.toFixed(2)}
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Delivering to</Text>
          {address ? (
            <>
              <Text style={styles.addressName}>{address.recipientName}</Text>
              <Text style={styles.addressLine}>
                {address.addressLine1}
                {address.addressLine2 ? `, ${address.addressLine2}` : ""}
              </Text>
              <Text style={styles.addressLine}>
                {address.city}, {address.state} {address.pinCode}
              </Text>
              <Text style={styles.addressLine}>{address.phoneNumber}</Text>
            </>
          ) : (
            <Text style={styles.addressLine}>
              No delivery address yet. Add one in your cart first.
            </Text>
          )}
        </View>

        <View style={styles.secureNote}>
          <Text style={styles.secureTitle}>Secure payment by Razorpay</Text>
          <Text style={styles.secureText}>
            Pay with UPI, card or netbanking. Your card details go straight to
            Razorpay. QuickCart never sees or stores them.
          </Text>
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 12 }]}>
        <Pressable
          style={[styles.payButton, !canPay && styles.payButtonDisabled]}
          onPress={handlePay}
          disabled={!canPay}
          accessibilityRole="button"
          accessibilityLabel={`Pay ${cart.totalAmount.toFixed(2)} rupees`}
        >
          <Text style={styles.payText}>Pay ₹{cart.totalAmount.toFixed(2)}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function makeStyles(theme: Theme) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: theme.bg },
    center: {
      flex: 1,
      backgroundColor: theme.bg,
      alignItems: "center",
      justifyContent: "center",
      padding: 28,
    },
    centerTitle: {
      fontSize: 22,
      fontWeight: "700",
      color: theme.text,
      marginTop: 18,
      textAlign: "center",
    },
    centerText: {
      fontSize: 15,
      color: theme.textMuted,
      marginTop: 8,
      marginBottom: 20,
      textAlign: "center",
      lineHeight: 22,
    },
    bigAmount: {
      fontSize: 34,
      fontWeight: "800",
      color: theme.text,
      marginBottom: 28,
    },
    badge: {
      width: 84,
      height: 84,
      borderRadius: 42,
      alignItems: "center",
      justifyContent: "center",
    },
    badgeMark: { color: "#ffffff", fontSize: 44, fontWeight: "800" },
    primaryButton: {
      minWidth: 220,
      backgroundColor: theme.primary,
      borderRadius: 12,
      paddingVertical: 14,
      paddingHorizontal: 24,
      alignItems: "center",
    },
    primaryText: { color: theme.onPrimary, fontSize: 16, fontWeight: "700" },
    linkButton: { paddingVertical: 14, paddingHorizontal: 20 },
    linkText: { color: theme.primaryDark, fontSize: 15, fontWeight: "600" },

    header: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: theme.surface,
      paddingHorizontal: 12,
      paddingBottom: 12,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    headerBack: { padding: 6, marginRight: 6 },
    headerTitle: { fontSize: 20, fontWeight: "700", color: theme.text },
    content: { padding: 16 },
    card: {
      backgroundColor: theme.surface,
      borderRadius: 14,
      padding: 16,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: theme.border,
    },
    cardTitle: {
      fontSize: 13,
      fontWeight: "700",
      color: theme.textMuted,
      textTransform: "uppercase",
      letterSpacing: 0.6,
      marginBottom: 10,
    },
    itemRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      paddingVertical: 5,
    },
    itemName: { flex: 1, fontSize: 15, color: theme.text, paddingRight: 12 },
    itemQty: { color: theme.textMuted },
    itemPrice: { fontSize: 15, color: theme.text, fontWeight: "600" },
    divider: {
      height: 1,
      backgroundColor: theme.border,
      marginVertical: 8,
    },
    totalLabel: { fontSize: 16, fontWeight: "700", color: theme.text },
    totalValue: { fontSize: 18, fontWeight: "800", color: theme.primaryDark },
    addressName: {
      fontSize: 16,
      fontWeight: "700",
      color: theme.text,
      marginBottom: 2,
    },
    addressLine: { fontSize: 14, color: theme.textMuted, lineHeight: 20 },
    secureNote: {
      backgroundColor: theme.primarySoft,
      borderRadius: 14,
      padding: 14,
    },
    secureTitle: {
      fontSize: 14,
      fontWeight: "700",
      color: theme.primaryDark,
      marginBottom: 4,
    },
    secureText: { fontSize: 13, color: theme.text, lineHeight: 19 },
    bottomBar: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: theme.surface,
      borderTopWidth: 1,
      borderTopColor: theme.border,
      paddingHorizontal: 16,
      paddingTop: 12,
    },
    payButton: {
      backgroundColor: theme.primary,
      borderRadius: 12,
      paddingVertical: 15,
      alignItems: "center",
    },
    payButtonDisabled: { opacity: 0.5 },
    payText: { color: theme.onPrimary, fontSize: 17, fontWeight: "800" },
  });
}
