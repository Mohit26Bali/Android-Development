import { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { useSafeAreaInsets } from "react-native-safe-area-context";

import Icon from "../Icon";
import { useTheme, type Theme } from "../../theme";
import DeliveryCard from "./DeliveryCard";
import OrderSummaryCard from "./OrderSummaryCard";

import type { PaymentSummary } from "../../types/payment";

type Props = {
  summary: PaymentSummary;
  canPay: boolean;
  onPay: () => void;
  onBack: () => void;
};

// The screen the customer sees before paying
export default function PaymentReview({
  summary,
  canPay,
  onPay,
  onBack,
}: Props) {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable
          onPress={onBack}
          style={styles.back}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={8}
        >
          <Icon name="chevronLeft" size={24} color={theme.text} />
        </Pressable>
        <Text style={styles.title}>Payment</Text>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: 120 + insets.bottom },
        ]}
      >
        <OrderSummaryCard summary={summary} />
        <DeliveryCard address={summary.address} />

        <View style={styles.secure}>
          <Text style={styles.secureTitle}>Secure payment by Razorpay</Text>
          <Text style={styles.secureText}>
            Pay with UPI, card or netbanking. Your card details go straight to
            Razorpay. QuickCart never sees or stores them.
          </Text>
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 12 }]}>
        <Pressable
          style={[styles.payButton, !canPay && styles.disabled]}
          onPress={onPay}
          disabled={!canPay}
          accessibilityRole="button"
          accessibilityLabel={`Pay ${summary.total.toFixed(2)} rupees`}
        >
          <Text style={styles.payText}>Pay ₹{summary.total.toFixed(2)}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function makeStyles(theme: Theme) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: theme.bg },
    header: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: theme.surface,
      paddingHorizontal: 12,
      paddingBottom: 12,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    back: { padding: 6, marginRight: 6 },
    title: { fontSize: 20, fontWeight: "700", color: theme.text },
    content: { padding: 16 },
    secure: {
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
    disabled: { opacity: 0.5 },
    payText: { color: theme.onPrimary, fontSize: 17, fontWeight: "800" },
  });
}
