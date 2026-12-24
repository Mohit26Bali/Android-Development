import { useMemo } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useSafeAreaInsets } from "react-native-safe-area-context";

import Icon from "../Icon";
import { useTheme, type Theme } from "../../theme";

import type { OrderResponse } from "../../types/order";
import type { PaymentStep } from "../../types/payment";

type Props = {
  step: PaymentStep;
  onViewOrder: (order: OrderResponse) => void;
  onShop: () => void;
  onRetry: () => void;
  onBack: () => void;
};

// Every screen the payment can end up on, other than the review:
// working, success, paid-but-refunded, and failed.
export default function PaymentStatusView({
  step,
  onViewOrder,
  onShop,
  onRetry,
  onBack,
}: Props) {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const insets = useSafeAreaInsets();

  const box = [styles.center, { paddingBottom: insets.bottom + 20 }];

  if (step.name === "opening" || step.name === "confirming") {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={styles.title}>
          {step.name === "opening"
            ? "Opening secure payment..."
            : "Confirming your payment..."}
        </Text>
        <Text style={styles.text}>
          Please do not close the app or press Back.
        </Text>
      </View>
    );
  }

  if (step.name === "success") {
    const order = step.order;
    return (
      <View style={box}>
        <View style={[styles.badge, { backgroundColor: theme.success }]}>
          <Icon name="check" size={44} color="#ffffff" strokeWidth={3} />
        </View>
        <Text style={styles.title}>Payment successful</Text>
        <Text style={styles.text}>Order #{order.orderId} is confirmed.</Text>
        <Text style={styles.amount}>₹{order.totalAmount.toFixed(2)}</Text>

        <Pressable style={styles.primary} onPress={() => onViewOrder(order)}>
          <Text style={styles.primaryText}>View order</Text>
        </Pressable>
        <Pressable style={styles.link} onPress={onShop}>
          <Text style={styles.linkText}>Continue shopping</Text>
        </Pressable>
      </View>
    );
  }

  if (step.name === "refund") {
    return (
      <View style={box}>
        <View style={[styles.badge, { backgroundColor: theme.warning }]}>
          <Text style={styles.mark}>!</Text>
        </View>
        <Text style={styles.title}>Payment received, but...</Text>
        <Text style={styles.text}>
          An item sold out while you were paying, so the order was cancelled.
          Your payment will be refunded.
        </Text>
        <Pressable style={styles.primary} onPress={onShop}>
          <Text style={styles.primaryText}>Back to shopping</Text>
        </Pressable>
      </View>
    );
  }

  if (step.name === "failed") {
    return (
      <View style={box}>
        <View style={[styles.badge, { backgroundColor: theme.danger }]}>
          <Icon name="close" size={40} color="#ffffff" strokeWidth={3} />
        </View>
        <Text style={styles.title}>{step.title}</Text>
        <Text style={styles.text}>{step.message}</Text>
        <Pressable style={styles.primary} onPress={onRetry}>
          <Text style={styles.primaryText}>Try again</Text>
        </Pressable>
        <Pressable style={styles.link} onPress={onBack}>
          <Text style={styles.linkText}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  return null;
}

function makeStyles(theme: Theme) {
  return StyleSheet.create({
    center: {
      flex: 1,
      backgroundColor: theme.bg,
      alignItems: "center",
      justifyContent: "center",
      padding: 28,
    },
    title: {
      fontSize: 22,
      fontWeight: "700",
      color: theme.text,
      marginTop: 18,
      textAlign: "center",
    },
    text: {
      fontSize: 15,
      color: theme.textMuted,
      marginTop: 8,
      marginBottom: 20,
      textAlign: "center",
      lineHeight: 22,
    },
    amount: {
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
    mark: { color: "#ffffff", fontSize: 44, fontWeight: "800" },
    primary: {
      minWidth: 220,
      backgroundColor: theme.primary,
      borderRadius: 12,
      paddingVertical: 14,
      paddingHorizontal: 24,
      alignItems: "center",
    },
    primaryText: { color: theme.onPrimary, fontSize: 16, fontWeight: "700" },
    link: { paddingVertical: 14, paddingHorizontal: 20 },
    linkText: { color: theme.primaryDark, fontSize: 15, fontWeight: "600" },
  });
}
