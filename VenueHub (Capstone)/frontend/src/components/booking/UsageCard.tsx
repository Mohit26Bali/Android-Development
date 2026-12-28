/**
 * UsageCard.tsx: "your booking allowance": one row per limit with a bar and the numbers in words.
 *
 * Layer:   component
 * Uses:    theme, models/booking (LimitUsage), utils/bookings (usageWords)
 * Used by: MyBookingsScreen
 * Why:     the venue limits how many bookings one person can hold per week, month or year, so nobody hoards. Seeing
 *          "3 of 8 used" before booking is kinder than finding out from a refusal. The bar is petrol, and turns red
 *          with the words "Limit reached" when it is full, so colour is never the only signal.
 */
import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";

import { LimitUsage } from "@/models/booking";
import { colors, radius, space, type } from "@/theme";
import { usageTitle, usageWords } from "@/utils/bookings";

/** The bar fills from empty to its share when the card appears, and eases to a new share when it changes. */
function Fill({ share, color }: { share: number; color: string }) {
  const width = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(width, { toValue: share, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [share, width]);
  return <Animated.View style={[styles.fill, { width: width.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }), backgroundColor: color }]} />;
}

export function UsageCard({ limits }: { limits: LimitUsage[] }) {
  if (limits.length === 0) return null; // no limit is switched on
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Your booking allowance</Text>
      {limits.map((item) => {
        const { text, full } = usageWords(item.used, item.limit);
        const share = Math.min(item.used / item.limit, 1);
        return (
          <View key={item.period} style={styles.row} accessibilityLabel={`${usageTitle(item.period, item.label)}: ${text}${full ? ", limit reached" : ""}`}>
            <View style={styles.line}>
              <Text style={styles.label}>{usageTitle(item.period, item.label)}</Text>
              <Text style={[styles.value, full && styles.full]}>{full ? `${text} · Limit reached` : text}</Text>
            </View>
            <View style={styles.track}>
              <Fill share={share} color={full ? colors.danger : colors.primary} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space[3], padding: space[4], borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  title: { ...type.subtitle, color: colors.text },
  row: { gap: space[1] },
  line: { flexDirection: "row", justifyContent: "space-between", gap: space[2] },
  label: { ...type.bodySmall, color: colors.textMuted, flex: 1 },
  value: { ...type.label, color: colors.text },
  full: { color: colors.danger },
  track: { height: 8, borderRadius: radius.sm, backgroundColor: colors.surfaceSunken, overflow: "hidden" },
  fill: { height: 8, borderRadius: radius.sm },
});
