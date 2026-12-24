// Draws the current toast over the whole app. Mounted once in App.tsx.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { toastStore, ToastState } from "../../context/toastStore";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { radius, spacing, typography } from "../../theme";
import { motion } from "../../utils/motion";
import { getToastColors } from "./toastStyles";

export function ToastHost() {
  const toast = useSyncExternalStore(toastStore.subscribe, toastStore.getState);
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState<ToastState | null>(null);

  useEffect(() => {
    if (toast) {
      setShown(toast);
      AccessibilityInfo.announceForAccessibility(toast.message);
      Animated.timing(progress, { toValue: 1, duration: motion.base, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    } else {
      Animated.timing(progress, { toValue: 0, duration: motion.base, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(({ finished }) => {
        if (finished) setShown(null);
      });
    }
  }, [toast]);

  if (!shown) return null;
  const colors = getToastColors(shown.kind);

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.wrap,
        {
          top: insets.top + spacing.sm,
          opacity: progress,
          transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [reduced ? 0 : -24, 0] }) }],
        },
      ]}
    >
      <Pressable onPress={() => toastStore.hide()} accessibilityRole="alert" style={[styles.toast, { backgroundColor: colors.background }]}>
        <Text style={[styles.text, { color: colors.text }]}>{shown.message}</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: spacing.base, right: spacing.base, alignItems: "center", zIndex: 1000, elevation: 1000 },
  toast: { paddingVertical: spacing.md, paddingHorizontal: spacing.base, borderRadius: radius.md, maxWidth: 520 },
  text: { fontSize: typography.fontSize.base, fontWeight: typography.fontWeight.semibold, textAlign: "center" },
});
