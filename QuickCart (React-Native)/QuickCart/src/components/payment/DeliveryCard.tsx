import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";

import { useTheme, type Theme } from "../../theme";
import { makeCardStyles } from "./cardStyles";

import type { PaymentSummary } from "../../types/payment";

// Where the order is going
export default function DeliveryCard({
  address,
}: {
  address: PaymentSummary["address"];
}) {
  const theme = useTheme();
  const card = useMemo(() => makeCardStyles(theme), [theme]);
  const styles = useMemo(() => makeStyles(theme), [theme]);

  return (
    <View style={card.card}>
      <Text style={card.cardTitle}>Delivering to</Text>
      {address ? (
        <>
          <Text style={styles.name}>{address.name}</Text>
          {address.lines.map((line) => (
            <Text key={line} style={styles.line}>
              {line}
            </Text>
          ))}
        </>
      ) : (
        <Text style={styles.line}>
          No delivery address yet. Add one in your cart first.
        </Text>
      )}
    </View>
  );
}

function makeStyles(theme: Theme) {
  return StyleSheet.create({
    name: {
      fontSize: 16,
      fontWeight: "700",
      color: theme.text,
      marginBottom: 2,
    },
    line: { fontSize: 14, color: theme.textMuted, lineHeight: 20 },
  });
}
