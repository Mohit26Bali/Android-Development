import { StyleSheet, Text, View } from "react-native";

import { useTheme } from "../theme";

// "In stock" (green), "Only 3 left" (orange) or "Out of stock" (red)
export default function StockBadge({ quantity }: { quantity: number }) {
  const theme = useTheme();

  const { label, color } =
    quantity <= 0
      ? { label: "Out of stock", color: theme.danger }
      : quantity <= 5
        ? { label: `Only ${quantity} left`, color: theme.warning }
        : { label: "In stock", color: theme.success };

  return (
    <View style={[styles.badge, { borderColor: color }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.text, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    gap: 5,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  text: { fontSize: 11, fontWeight: "700" },
});
