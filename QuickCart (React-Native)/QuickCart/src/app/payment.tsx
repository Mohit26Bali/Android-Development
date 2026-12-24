import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { router, useLocalSearchParams } from "expo-router";

import PaymentReview from "../components/payment/PaymentReview";
import PaymentStatusView from "../components/payment/PaymentStatusView";
import { usePayment } from "../hooks/usePayment";
import { usePaymentSummary } from "../hooks/usePaymentSummary";
import { useTheme } from "../theme";

import type { OrderResponse } from "../types/order";

// The payment screen. It only puts the pieces together:
//   usePaymentSummary  loads what is being paid for
//   usePayment         runs the payment and tracks where it is
//   PaymentReview / PaymentStatusView  draw the screens
// Open it with ?orderId=12 to pay an existing unpaid order, or without it
// (with ?addressId=3) to pay for the cart.
export default function PaymentScreen() {
  const theme = useTheme();
  const { orderId, addressId } = useLocalSearchParams<{
    orderId?: string;
    addressId?: string;
  }>();

  const {
    summary,
    addressId: chosenAddressId,
    error,
  } = usePaymentSummary({
    orderId,
    addressId,
  });
  const { step, setStep, pay } = usePayment({
    orderId,
    addressId: chosenAddressId,
  });

  function viewOrder(order: OrderResponse) {
    router.replace({
      pathname: "/order-details",
      params: { orderId: String(order.orderId) },
    } as never);
  }

  if (error) {
    return (
      <View style={[styles.center, { backgroundColor: theme.bg }]}>
        <Text style={[styles.title, { color: theme.text }]}>
          Could not load your order
        </Text>
        <Text style={[styles.text, { color: theme.textMuted }]}>{error}</Text>
        <Pressable
          style={[styles.button, { backgroundColor: theme.primary }]}
          onPress={() => router.back()}
        >
          <Text style={{ color: theme.onPrimary, fontWeight: "700" }}>
            Go back
          </Text>
        </Pressable>
      </View>
    );
  }

  if (!summary) {
    return (
      <View style={[styles.center, { backgroundColor: theme.bg }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  if (step.name !== "review") {
    return (
      <PaymentStatusView
        step={step}
        onViewOrder={viewOrder}
        onShop={() => router.replace("/products")}
        onRetry={() => setStep({ name: "review" })}
        onBack={() => router.back()}
      />
    );
  }

  return (
    <PaymentReview
      summary={summary}
      canPay={
        summary.items.length > 0 &&
        (orderId !== undefined || chosenAddressId !== null)
      }
      onPay={pay}
      onBack={() => router.back()}
    />
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
  },
  title: { fontSize: 20, fontWeight: "700", textAlign: "center" },
  text: { fontSize: 15, marginVertical: 12, textAlign: "center" },
  button: { borderRadius: 12, paddingVertical: 13, paddingHorizontal: 28 },
});
