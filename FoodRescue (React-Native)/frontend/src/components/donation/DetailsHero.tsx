// The big photo at the top of the details screen. It moves slower than the content as you scroll (parallax)
// and stretches when you pull down. Category and status sit on top of it.
import { Animated, StyleSheet, Text, View } from "react-native";

import { useNow } from "../../hooks/useNow";
import { Donation } from "../../models/donation";
import { brand, radius, spacing, theme, typography } from "../../theme";
import { CATEGORY_LABELS } from "../../utils/categories";
import { displayStatus } from "../../utils/donations";
import { PhotoBanner } from "../common/PhotoBanner";
import { StatusBadge } from "../common/StatusBadge";

export const HERO_HEIGHT = 240;

interface DetailsHeroProps {
  donation: Donation;
  scrollY: Animated.Value;
}

export function DetailsHero({ donation, scrollY }: DetailsHeroProps) {
  const now = useNow();
  const translateY = scrollY.interpolate({ inputRange: [-HERO_HEIGHT, 0, HERO_HEIGHT], outputRange: [-HERO_HEIGHT / 2, 0, HERO_HEIGHT / 2] });
  const scale = scrollY.interpolate({ inputRange: [-HERO_HEIGHT, 0], outputRange: [2, 1], extrapolateRight: "clamp" });

  return (
    <View style={styles.hero}>
      <Animated.View style={{ transform: [{ translateY }, { scale }] }}>
        <PhotoBanner photoUrl={donation.photoUrl} height={HERO_HEIGHT} />
      </Animated.View>
      <View style={styles.tags} pointerEvents="none">
        <View style={styles.tag}>
          <Text style={styles.tagText}>{CATEGORY_LABELS[donation.category]}</Text>
        </View>
        <StatusBadge status={displayStatus(donation, now)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { height: HERO_HEIGHT, overflow: "hidden", backgroundColor: theme.colors.primarySoft },
  tags: { position: "absolute", top: spacing.md, left: spacing.base, right: spacing.base, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  tag: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs + 1, borderRadius: radius.pill, backgroundColor: brand.forestDark },
  tagText: { fontSize: typography.fontSize.sm, fontWeight: typography.fontWeight.bold, color: "#FFFFFF" },
});
