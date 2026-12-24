import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";

import { useTheme, type Theme } from "../../theme";
import { makeCardStyles } from "./cardStyles";

import type { PaymentSummary } from "../../types/payment";

// The items and the total the customer is about to pay
export default function OrderSummaryCard({
  summary,
}: {
  summary: PaymentSummary;
}) {
  const theme = useTheme();
  const card = useMemo(() => makeCardStyles(theme), [theme]);
  const styles = useMemo(() => makeStyles(theme), [theme]);

  return (
    <View style={card.card}>
      <Text style={card.cardTitle}>Order summary</Text>

      {summary.items.map((item) => (
        <View key={item.key} style={styles.row}>
          <Text style={styles.name} numberOfLines={2}>
            {item.name}
            <Text style={styles.qty}> × {item.quantity}</Text>
          </Text>
          <Text style={styles.price}>₹{item.subtotal.toFixed(2)}</Text>
        </View>
      ))}

      <View style={styles.divider} />
      <View style={styles.row}>
        <Text style={styles.totalLabel}>Total to pay</Text>
        <Text style={styles.totalValue}>₹{summary.total.toFixed(2)}</Text>
      </View>
    </View>
  );
}

function makeStyles(theme: Theme) {
  return StyleSheet.create({
    row: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      paddingVertical: 5,
    },
    name: { flex: 1, fontSize: 15, color: theme.text, paddingRight: 12 },
    qty: { color: theme.textMuted },
    price: { fontSize: 15, color: theme.text, fontWeight: "600" },
    divider: { height: 1, backgroundColor: theme.border, marginVertical: 8 },
    totalLabel: { fontSize: 16, fontWeight: "700", color: theme.text },
    totalValue: { fontSize: 18, fontWeight: "800", color: theme.primaryDark },
  });
}
