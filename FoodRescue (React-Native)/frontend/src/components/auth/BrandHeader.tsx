// The FoodRescue mark, name and tagline shown at the top of the login and sign-up screens.
// The mark is the brand's own drawing (assets/brand/foodrescue-mark.svg) redrawn as a component.
import { StyleSheet, Text, View } from "react-native";
import { brand, spacing, theme, typography } from "../../theme";
import { BrandMark } from "../common/BrandMark";

export function BrandHeader() {
  return (
    <View style={styles.container} accessible accessibilityRole="header" accessibilityLabel="FoodRescue. Donate, reserve, reduce waste.">
      <BrandMark size={88} />
      <Text style={styles.name}>
        {/* "Rescue" uses the darker orange: the bright brand orange is too faint as text */}
        <Text style={{ color: brand.forestDark }}>Food</Text>
        <Text style={{ color: brand.orangeDark }}>Rescue</Text>
      </Text>
      <Text style={styles.tagline}>DONATE  •  RESERVE  •  REDUCE WASTE</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", gap: spacing.sm, marginBottom: spacing.base },
  name: { fontSize: typography.fontSize["4xl"], fontWeight: typography.fontWeight.extrabold, letterSpacing: typography.letterSpacing.tight },
  tagline: { fontSize: typography.fontSize.xs, fontWeight: typography.fontWeight.bold, letterSpacing: 2, color: theme.colors.textSecondary },
});
