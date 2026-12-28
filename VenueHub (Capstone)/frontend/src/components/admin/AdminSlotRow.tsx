/**
 * AdminSlotRow.tsx: one hour of a facility in the administrator's day view.
 *
 * Layer:   component
 * Uses:    theme, models/admin, utils/adminSlots (the state word), utils/time
 * Used by: AdminSlotsScreen
 * Why:     time first, then a state WORD on a tint (Free, Booked, Blocked, Closed, Past), then the detail that explains it:
 *          for a booked hour, who and the booking's status; for a blocked one, why. Free hours are plain, so the hours that
 *          need attention stand out.
 */
import { StyleSheet, Text, View } from "react-native";

import { AdminSlot, SlotState } from "@/models/admin";
import { colors, radius, space, type } from "@/theme";
import { slotStateWord } from "@/utils/adminSlots";
import { formatRange } from "@/utils/time";

const LOOKS: Record<SlotState, { background: string; text: string }> = {
  FREE: { background: colors.successTint, text: colors.success },
  BOOKED: { background: colors.primaryTint, text: colors.primary },
  BLOCKED: { background: colors.dangerTint, text: colors.danger },
  CLOSED: { background: colors.surfaceSunken, text: colors.textMuted },
  PAST: { background: colors.surfaceSunken, text: colors.textMuted },
};

export function AdminSlotRow({ slot }: { slot: AdminSlot }) {
  const look = LOOKS[slot.state];
  const detail = slot.state === "BOOKED"
    ? `${slot.memberName ?? "A member"}${slot.reservationStatus === "PENDING_PAYMENT" ? " (awaiting payment)" : ""}`
    : slot.state === "BLOCKED" ? slot.blockReason : null;
  return (
    <View style={styles.row} accessibilityLabel={`${formatRange(slot.startAt, slot.endAt)}, ${slotStateWord(slot.state)}${detail ? `, ${detail}` : ""}`}>
      <Text style={styles.time}>{formatRange(slot.startAt, slot.endAt)}</Text>
      <View style={styles.right}>
        <View style={[styles.badge, { backgroundColor: look.background }]}>
          <Text style={[styles.state, { color: look.text }]}>{slotStateWord(slot.state)}</Text>
        </View>
        {detail ? <Text style={styles.detail} numberOfLines={1}>{detail}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space[3], padding: space[3], borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  time: { ...type.time, color: colors.text },
  right: { flex: 1, alignItems: "flex-end", gap: 2 },
  badge: { paddingHorizontal: space[2], paddingVertical: 2, borderRadius: radius.sm },
  state: { ...type.caption },
  detail: { ...type.bodySmall, color: colors.textMuted, maxWidth: "100%" },
});
