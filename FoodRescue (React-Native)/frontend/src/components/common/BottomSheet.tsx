// A panel that slides up from the bottom over a dimmed screen. Closes from the backdrop, the Close button or the Android back button.
import { ReactNode, useEffect, useRef, useState } from "react";
import { Animated, Easing, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useKeyboardHeight } from "../../hooks/useKeyboardHeight";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { radius, spacing, theme, typography } from "../../theme";
import { motion } from "../../utils/motion";
import { PressableScale } from "./PressableScale";

const BACKDROP = "rgba(23, 37, 29, 0.5)";
const TRAVEL = 600;

interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

export function BottomSheet({ visible, onClose, title, children }: BottomSheetProps) {
  const reduced = useReducedMotion();
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardHeight();
  const progress = useRef(new Animated.Value(0)).current;
  const [rendered, setRendered] = useState(visible);

  useEffect(() => {
    if (visible) {
      setRendered(true);
      Animated.timing(progress, { toValue: 1, duration: motion.entry, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    } else {
      Animated.timing(progress, { toValue: 0, duration: motion.base, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(({ finished }) => {
        if (finished) setRendered(false);
      });
    }
  }, [visible]);

  if (!rendered) return null;

  return (
    <Modal transparent visible animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View style={styles.root}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: BACKDROP, opacity: progress }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheet,
            {
              paddingBottom: keyboard > 0 ? keyboard + spacing.base : insets.bottom + spacing.base,
              opacity: reduced ? progress : 1,
              transform: [{ translateY: reduced ? 0 : progress.interpolate({ inputRange: [0, 1], outputRange: [TRAVEL, 0] }) }],
            },
          ]}
        >
          <View style={styles.grabber} />
          <View style={styles.header}>
            <Text style={styles.title} accessibilityRole="header">
              {title}
            </Text>
            <PressableScale onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close">
              <Text style={styles.close}>Close</Text>
            </PressableScale>
          </View>
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end" },
  sheet: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: radius["2xl"],
    borderTopRightRadius: radius["2xl"],
    paddingHorizontal: spacing.base,
    paddingTop: spacing.sm,
    gap: spacing.base,
    maxHeight: "92%",
  },
  grabber: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: theme.colors.borderStrong },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { flex: 1, fontSize: typography.fontSize.xl, fontWeight: typography.fontWeight.bold, color: theme.colors.textPrimary },
  close: { fontSize: typography.fontSize.base, fontWeight: typography.fontWeight.semibold, color: theme.colors.primary },
});
