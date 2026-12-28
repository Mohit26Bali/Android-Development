/**
 * StatusBadge.tsx: a booking's status as a word on a tint ("Confirmed", "Cancelled", "Past").
 *
 * Layer:   component
 * Uses:    theme, utils/bookings (the DisplayStatus type)
 * Used by: ReservationCard
 * Why:     the design system says status is always a WORD, never colour alone. Green for confirmed, blue for a
 *          booking waiting for payment, red for cancelled, and a quiet grey for one that has passed or expired.
 */
import { StyleSheet, Text, View } from "react-native";

import { colors, radius, space, type } from "@/theme";
import { DisplayStatus } from "@/utils/bookings";

const LOOKS: Record<DisplayStatus, { background: string; text: string }> = {
  Confirmed: { background: colors.successTint, text: colors.success },
  "Awaiting payment": { background: colors.infoTint, text: colors.info },
  Cancelled: { background: colors.dangerTint, text: colors.danger },
  Expired: { background: colors.surfaceSunken, text: colors.textMuted },
  Past: { background: colors.surfaceSunken, text: colors.textMuted },
};

export function StatusBadge({ status }: { status: DisplayStatus }) {
  const look = LOOKS[status];
  return (
    <View style={[styles.badge, { backgroundColor: look.background }]}>
      <Text style={[styles.label, { color: look.text }]}>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { paddingHorizontal: space[2], paddingVertical: 2, borderRadius: radius.sm, alignSelf: "flex-start" },
  label: { ...type.caption },
});
