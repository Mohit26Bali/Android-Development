/**
 * WelcomeBanner.tsx: a navy greeting at the top of the home screen, with a bell for notifications.
 *
 * Layer:   component
 * Uses:    Logo (mark only is not needed; text is enough), Icon, theme
 * Used by: FacilitiesScreen
 * Why:     the first screen should feel like it knows who you are. It says good morning/afternoon/evening with the first
 *          name, and the bell (with a dot when something is unread) opens the notifications list.
 */
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Icon } from "@/components/common/Icon";
import { BrandGradient } from "@/components/motion/BrandGradient";
import { FadeInUp } from "@/components/motion/FadeInUp";
import { Wiggle } from "@/components/motion/Wiggle";
import { colors, radius, space, TOUCH_MIN, type } from "@/theme";

interface Props {
  name: string;
  hour: number;
  unread: boolean;
  onBell: () => void;
}

export function greeting(hour: number): string {
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

export function WelcomeBanner({ name, hour, unread, onBell }: Props) {
  const first = name.trim().split(/\s+/)[0] || "there";
  return (
    <FadeInUp>
      <BrandGradient style={styles.banner} drift>
        <View style={styles.inner}>
      <View style={styles.text}>
        <Text style={styles.hello}>{greeting(hour)},</Text>
        <Text style={styles.name} numberOfLines={1}>{first}</Text>
        <Text style={styles.sub}>Pick a place, then a time.</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={unread ? "Notifications, unread" : "Notifications"} onPress={onBell} style={styles.bell} hitSlop={8}>
        <Wiggle active={unread}>
          <Icon name="bell" size={24} color={colors.onSecondary} />
        </Wiggle>
        {unread ? <View style={styles.dot} /> : null}
      </Pressable>
        </View>
      </BrandGradient>
    </FadeInUp>
  );
}

const styles = StyleSheet.create({
  banner: { borderRadius: radius.lg, padding: space[4] },
  inner: { flexDirection: "row", alignItems: "center", gap: space[3] },
  text: { flex: 1, gap: 2 },
  hello: { ...type.body, color: colors.highlight },
  name: { ...type.display, color: colors.onSecondary },
  sub: { ...type.bodySmall, color: colors.onSecondary },
  bell: { width: TOUCH_MIN, height: TOUCH_MIN, alignItems: "center", justifyContent: "center" },
  dot: { position: "absolute", top: 10, right: 11, width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent },
});
