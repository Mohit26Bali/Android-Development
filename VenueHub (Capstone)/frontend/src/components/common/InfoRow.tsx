/**
 * InfoRow.tsx: one fact with a small label, optionally with an icon ("Opening hours: 06:00 to 22:00").
 *
 * Layer:   component
 * Uses:    Icon, theme
 * Used by: FacilityDetailScreen (location, hours, capacity), AccountScreen (email, phone, address)
 * Why:     a label above a value reads faster than a sentence, and the same row serves both screens.
 */
import { StyleSheet, Text, View } from "react-native";

import { colors, space, type } from "@/theme";
import { Icon } from "./Icon";
import { IconName } from "./iconData";

interface InfoRowProps {
  label: string;
  value: string;
  icon?: IconName;
}

export function InfoRow({ label, value, icon }: InfoRowProps) {
  return (
    <View style={styles.row} accessibilityLabel={`${label}: ${value}`}>
      {icon ? <Icon name={icon} size={22} color={colors.primary} /> : null}
      <View style={styles.text}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start", gap: space[3] },
  text: { flex: 1, gap: 2 },
  label: { ...type.caption, color: colors.textMuted },
  value: { ...type.body, color: colors.text },
});
