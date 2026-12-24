// The FoodRescue mark, name and tagline shown at the top of the login and sign-up screens.
// The mark is the brand's own drawing (assets/brand/foodrescue-mark.svg) redrawn as a component.
import { StyleSheet, Text, View } from "react-native";
import Svg, { G, Path } from "react-native-svg";

import { brand, spacing, theme, typography } from "../../theme";

export function BrandHeader() {
  return (
    <View style={styles.container} accessible accessibilityRole="header" accessibilityLabel="FoodRescue. Donate, reserve, reduce waste.">
      <Svg width={88} height={88} viewBox="0 0 320 320">
        <G fill="none" stroke={brand.forest} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M62 104 A105 105 0 0 1 232 75 M215 55 L240 73 L212 88" />
          <Path d="M258 216 A105 105 0 0 1 87 246 M105 265 L80 247 L108 232" />
          <Path d="M73 130 L160 110 L247 130 L232 222 L88 222Z" />
          <Path d="M73 130 L105 157 L160 173 L215 157 L247 130" />
          <Path d="M160 178 Q138 151 121 174 Q125 204 160 223 Q195 204 199 174 Q182 151 160 178Z" />
        </G>
      </Svg>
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
