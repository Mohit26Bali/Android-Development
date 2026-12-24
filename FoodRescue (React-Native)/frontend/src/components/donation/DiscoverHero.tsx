// The warm strip at the top of Discover: the brand mark and a live line about what is waiting.
// It fades out as the list scrolls (the opacity comes from the collapsing header).
import { Animated, LayoutChangeEvent, StyleSheet, Text, View } from "react-native";

import { brand, radius, spacing, theme, typography } from "../../theme";
import { DiscoverSummary, heroLine } from "../../utils/discoverFilter";
import { BrandMark } from "../common/BrandMark";
import { ImpactStrip } from "./ImpactStrip";

interface DiscoverHeroProps {
  summary: DiscoverSummary;
  opacity: Animated.AnimatedInterpolation<number>;
  onLayout: (event: LayoutChangeEvent) => void;
}

export function DiscoverHero({ summary, opacity, onLayout }: DiscoverHeroProps) {
  return (
    <Animated.View style={[styles.hero, { opacity }]} onLayout={onLayout}>
      <View style={styles.top}>
        <View style={styles.markCircle}>
          <BrandMark size={40} color={brand.forestDark} />
        </View>
        <View style={styles.texts} accessible accessibilityRole="header">
          <Text style={styles.title}>Good food, ready to collect</Text>
          <Text style={styles.sub} accessibilityLiveRegion="polite">
            {heroLine(summary)}
          </Text>
        </View>
      </View>
      <ImpactStrip />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  hero: {
    gap: spacing.xs,
    marginHorizontal: spacing.base,
    marginTop: spacing.sm,
    padding: spacing.base,
    borderRadius: radius.xl,
    backgroundColor: theme.colors.backgroundWarm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  markCircle: { width: 56, height: 56, borderRadius: 28, backgroundColor: brand.mint, alignItems: "center", justifyContent: "center" },
  texts: { flex: 1, gap: spacing.xxs },
  title: { fontSize: typography.fontSize.lg, fontWeight: typography.fontWeight.bold, color: brand.forestDark },
  sub: { fontSize: typography.fontSize.md, lineHeight: typography.lineHeight.md, color: theme.colors.textSecondary },
});
