/**
 * BlockCard.tsx: one blocked period of a facility, with its reason and a Remove button.
 *
 * Layer:   component
 * Uses:    Button, Icon, theme, utils/time
 * Used by: BlockSlotsScreen
 * Why:     it shows what was blocked (day and hours) and why. Remove is a quiet secondary button: it only makes the
 *          period bookable again, and nobody's booking is touched, so it needs no "Are you sure?".
 */
import { StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/common/Button";
import { Icon } from "@/components/common/Icon";
import { Block } from "@/models/admin";
import { colors, radius, space, type } from "@/theme";
import { dateKeyOf, formatDay, formatRange, parseInstant } from "@/utils/time";

interface BlockCardProps {
  block: Block;
  busy: boolean;
  onRemove: () => void;
}

export function BlockCard({ block, busy, onRemove }: BlockCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <Icon name="ban" size={20} color={colors.danger} />
        <View style={styles.text}>
          <Text style={styles.day}>{formatDay(dateKeyOf(parseInstant(block.startAt)))}</Text>
          <Text style={styles.time}>{formatRange(block.startAt, block.endAt)}</Text>
        </View>
      </View>
      <Text style={styles.reason}>{block.reason}</Text>
      <Button label="Remove block" variant="secondary" onPress={onRemove} loading={busy} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space[2], padding: space[4], borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  top: { flexDirection: "row", alignItems: "center", gap: space[3] },
  text: { flex: 1 },
  day: { ...type.bodySmall, color: colors.textMuted },
  time: { ...type.heading, color: colors.text },
  reason: { ...type.body, color: colors.text },
});
