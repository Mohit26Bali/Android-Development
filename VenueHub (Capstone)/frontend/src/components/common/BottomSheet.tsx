/**
 * BottomSheet.tsx: a panel that slides up from the bottom, with a drag handle you can pull down to close.
 *
 * Layer:   component (layout and motion only; what is inside is decided by the caller)
 * Uses:    theme, react-native's Modal, Animated and PanResponder (nothing to install)
 * Used by: BookingSheet
 * Why:     a hand-made popup that cannot be dragged away feels wrong on a phone. This one has a visible handle, closes by
 *          swiping down on it, by tapping the dimmed area, by Android's back button, or by whatever the caller does. It slides
 *          in over 250 ms and out over 200 ms (the design system's numbers), and the movement runs on the native side. If
 *          the phone's Reduce Motion setting is on, it appears and disappears at once. The content stays drawn while the
 *          sheet slides out, so it never goes blank mid-movement. Its bottom padding is the phone's bottom inset, so the Android
 *          navigation buttons never draw over its content. The keyboard pushes the sheet up (KEYBOARD_BEHAVIOR).
 */
import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Dimensions, Easing, KeyboardAvoidingView, Modal, PanResponder, Pressable, StyleSheet, View } from "react-native";

import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, KEYBOARD_BEHAVIOR, radius, space } from "@/theme";

const CLOSE_DISTANCE = 90; // dragged down this far (or flicked fast), the sheet closes

interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
}

export function BottomSheet({ visible, onClose, children }: BottomSheetProps) {
  const insets = useSafeAreaInsets();
  const height = Dimensions.get("window").height;
  const offset = useRef(new Animated.Value(height)).current; // 0 = fully shown, `height` = off the bottom
  const [mounted, setMounted] = useState(visible);
  const reduceMotion = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then((on) => {
      reduceMotion.current = on;
    });
  }, []);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      if (reduceMotion.current) offset.setValue(0);
      else Animated.timing(offset, { toValue: 0, duration: 250, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    } else if (mounted) {
      if (reduceMotion.current) {
        offset.setValue(height);
        setMounted(false);
      } else {
        Animated.timing(offset, { toValue: height, duration: 200, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(() => setMounted(false));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // Dragging the handle moves the sheet with the finger; letting go either closes it or springs it back.
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 4,
        onPanResponderMove: (_, g) => offset.setValue(Math.max(g.dy, 0)),
        onPanResponderRelease: (_, g) => {
          if (g.dy > CLOSE_DISTANCE || g.vy > 0.8) onCloseRef.current();
          else Animated.spring(offset, { toValue: 0, useNativeDriver: true, bounciness: 0 }).start();
        },
        onPanResponderTerminate: () => Animated.spring(offset, { toValue: 0, useNativeDriver: true, bounciness: 0 }).start(),
      }),
    [offset],
  );

  const backdropOpacity = offset.interpolate({ inputRange: [0, height], outputRange: [1, 0], extrapolate: "clamp" });

  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={() => onCloseRef.current()} statusBarTranslucent>
      <View style={styles.fill}>
        <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => onCloseRef.current()} accessibilityRole="button" accessibilityLabel="Close" />
        </Animated.View>
        <KeyboardAvoidingView behavior={KEYBOARD_BEHAVIOR} style={styles.end} pointerEvents="box-none">
          <Animated.View style={[styles.sheet, { paddingBottom: insets.bottom, transform: [{ translateY: offset }] }]}>
            <View {...pan.panHandlers} style={styles.handleArea} accessibilityLabel="Drag down to close">
              <View style={styles.handle} />
            </View>
            {children}
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  backdrop: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(20, 38, 44, 0.45)" },
  end: { flex: 1, justifyContent: "flex-end" },
  sheet: { backgroundColor: colors.background, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, maxHeight: "90%" },
  handleArea: { height: space[5], alignItems: "center", justifyContent: "center" },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: colors.borderControl },
});
