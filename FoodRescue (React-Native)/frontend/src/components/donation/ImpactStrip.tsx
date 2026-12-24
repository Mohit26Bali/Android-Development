// "Our impact so far": three numbers that count up. Hidden while loading or if the numbers could not be loaded,
// because the donation list is the point of the screen and this is only a bonus.
import { StyleSheet, Text, View } from "react-native";

import { useCountUp } from "../../hooks/useCountUp";
import { useStats } from "../../hooks/useStats";
import { brand, radius, spacing, theme, typography } from "../../theme";
import { plural } from "../../utils/countUp";

function Stat({ value, one, many }: { value: number; one: string; many: string }) {
  const shown = useCountUp(value);
  return (
    <View style={styles.stat} accessible accessibilityLabel={plural(value, one, many)}>
      <Text style={styles.number}>{shown}</Text>
      <Text style={styles.word}>{value === 1 ? one : many}</Text>
    </View>
  );
}

export function ImpactStrip() {
  const { data } = useStats();
  if (!data) return null;

  return (
    <View style={styles.strip}>
      <Stat value={data.donationsRescued} one="donation rescued" many="donations rescued" />
      <View style={styles.divider} />
      <Stat value={data.organisationsHelped} one="organisation helped" many="organisations helped" />
      <View style={styles.divider} />
      <Stat value={data.availableNow} one="available now" many="available now" />
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: "row", alignItems: "stretch", paddingTop: spacing.md, marginTop: spacing.xs, borderTopWidth: 1, borderTopColor: theme.colors.border },
  stat: { flex: 1, alignItems: "center", gap: spacing.xxs },
  number: { fontSize: typography.fontSize["2xl"], fontWeight: typography.fontWeight.bold, color: brand.forestDark },
  word: { fontSize: typography.fontSize.xs, textAlign: "center", color: theme.colors.textSecondary },
  divider: { width: 1, backgroundColor: theme.colors.border, borderRadius: radius.pill },
});
