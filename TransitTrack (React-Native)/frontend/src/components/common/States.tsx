import type { ReactNode } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { useEffect } from "react";

import { radius, space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { Button } from "./Button";
import { Icon, type IconName } from "./Icon";
import { Txt } from "./Txt";

/** Nothing to show, and what to do about it. */
export function EmptyState({ icon, title, text, children }: { icon: IconName; title: string; text: string; children?: ReactNode }) {
  const s = useStyles();
  return (
    <View style={s.centre}>
      <Icon name={icon} size={40} tone="muted" />
      <Txt variant="heading" style={s.centreText}>{title}</Txt>
      <Txt tone="muted" style={s.centreText}>{text}</Txt>
      {children}
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <EmptyState icon="lan-disconnect" title="This could not be loaded" text={message}>
      <Button label="Try again" icon="refresh" onPress={onRetry} />
    </EmptyState>
  );
}

/** Shown when the server is out of reach but older data is still useful. */
export function OfflineBanner() {
  const s = useStyles();
  return (
    <View style={s.banner} accessibilityRole="alert">
      <Icon name="wifi-off" size={20} tone="ageing" />
      <Txt variant="small" style={s.bannerText}>
        No connection. Live times are hidden; these are the planned times.
      </Txt>
    </View>
  );
}

/** A grey block in the place and size of what is coming. */
export function Skeleton({ height, width = "100%" }: { height: number; width?: number | `${number}%` }) {
  const s = useStyles();
  const still = useReducedMotion();
  const opacity = useSharedValue(0.9);
  useEffect(() => {
    if (!still) opacity.value = withRepeat(withTiming(0.45, { duration: 800 }), -1, true);
  }, [opacity, still]);
  const pulse = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View style={[s.skeleton, { height, width }, pulse]} />;
}

export function SkeletonRows({ count = 5 }: { count?: number }) {
  const s = useStyles();
  return (
    <View style={s.rows} accessibilityLabel="Loading" accessibilityRole="progressbar">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} height={56} />
      ))}
    </View>
  );
}

const useStyles = createStyles((c) => ({
  centre: { alignItems: "center", gap: space.m, paddingVertical: space.xxl, paddingHorizontal: space.screen },
  centreText: { textAlign: "center" },
  banner: { flexDirection: "row", gap: space.s, alignItems: "center", padding: space.m, borderRadius: radius.control, borderWidth: 1, borderColor: c.ageing },
  bannerText: { flex: 1 },
  skeleton: { backgroundColor: c.border, borderRadius: radius.control },
  rows: { gap: space.m, paddingVertical: space.m },
}));
