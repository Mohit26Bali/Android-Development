/**
 * FloatingAssistant.tsx: the round assistant button that floats over the tab screens. Drag it anywhere; it snaps to the nearest side.
 *
 * Layer:   component
 * Uses:    Mascot, react-native's PanResponder and Animated, safe-area insets, useReduceMotion, theme
 * Used by: navigation/ChatLauncher
 * Why:     help should be one tap away without taking a tab. It starts bottom right, clear of the tab bar. A move of more than a few points is
 *          a drag, anything less is a tap. When let go it springs to the left or right edge (the nearer one) and remembers the spot
 *          while the app is open. A few seconds after the tabs open, and every couple of minutes after that, it says "Hi! Need help?"
 *          for a moment (never while being dragged, and never when animations are off). The doorway face changes while the assistant is thinking.
 */
import { useEffect, useRef, useState } from "react";
import { Animated, PanResponder, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useReduceMotion } from "@/components/motion/useReduceMotion";
import { colors, radius, space, type } from "@/theme";
import { Mascot, MascotState } from "./Mascot";

const BUTTON = 64;
const EDGE = 10;
const TAB_BAR = 68;
const DRAG_START = 6;
const FIRST_HELLO_MS = 7000;
const HELLO_EVERY_MS = 120000;

// Where the member left it, kept for as long as the app is open
const remembered: { x: number | null; y: number | null } = { x: null, y: null };

interface Props {
  mood: MascotState;
  onPress: () => void;
}

export function FloatingAssistant({ mood, onPress }: Props) {
  const reduce = useReduceMotion();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const minY = insets.top + 70;
  const maxY = height - insets.bottom - TAB_BAR - BUTTON - 16;
  const leftX = EDGE;
  const rightX = width - BUTTON - EDGE;

  const [pos] = useState(() => new Animated.ValueXY({ x: remembered.x ?? rightX, y: remembered.y ?? maxY - 56 }));
  const [side, setSide] = useState<"left" | "right">(remembered.x !== null && remembered.x < width / 2 ? "left" : "right");
  const [press] = useState(() => new Animated.Value(1));
  const [bubble] = useState(() => new Animated.Value(0));
  const [hello, setHello] = useState(false);
  const bounds = useRef({ minY, maxY, leftX, rightX });
  bounds.current = { minY, maxY, leftX, rightX };
  const start = useRef({ x: 0, y: 0 });
  const dragging = useRef(false);

  const responder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_e, g) => Math.abs(g.dx) > DRAG_START || Math.abs(g.dy) > DRAG_START,
      onPanResponderGrant: () => {
        dragging.current = true;
        pos.stopAnimation((v) => (start.current = { x: v.x, y: v.y }));
        setHello(false);
      },
      onPanResponderMove: (_e, g) => pos.setValue({ x: start.current.x + g.dx, y: start.current.y + g.dy }),
      onPanResponderRelease: (_e, g) => {
        const b = bounds.current;
        const x0 = start.current.x + g.dx;
        const toLeft = x0 + BUTTON / 2 < (b.leftX + b.rightX + BUTTON) / 2;
        const target = { x: toLeft ? b.leftX : b.rightX, y: Math.min(b.maxY, Math.max(b.minY, start.current.y + g.dy)) };
        remembered.x = target.x;
        remembered.y = target.y;
        setSide(toLeft ? "left" : "right");
        Animated.spring(pos, { toValue: target, useNativeDriver: true, friction: 7, tension: 70 }).start(() => (dragging.current = false));
      },
    }),
  ).current;

  // "Hi! Need help?" now and then
  useEffect(() => {
    if (reduce) return;
    let hide: ReturnType<typeof setTimeout>;
    const say = () => {
      if (dragging.current) return;
      setHello(true);
      hide = setTimeout(() => setHello(false), 3200);
    };
    const first = setTimeout(say, FIRST_HELLO_MS);
    const again = setInterval(say, HELLO_EVERY_MS);
    return () => {
      clearTimeout(first);
      clearTimeout(hide);
      clearInterval(again);
    };
  }, [reduce]);

  useEffect(() => {
    Animated.spring(bubble, { toValue: hello ? 1 : 0, useNativeDriver: true, friction: 6 }).start();
  }, [hello, bubble]);

  const squash = (to: number) => Animated.spring(press, { toValue: to, useNativeDriver: true, friction: 5 }).start();

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Animated.View {...responder.panHandlers} style={[styles.holder, { transform: pos.getTranslateTransform() }]}>
        <Animated.View
          pointerEvents="none"
          style={[styles.bubble, side === "right" ? styles.bubbleLeft : styles.bubbleRight, { opacity: bubble, transform: [{ scale: bubble.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }] }]}
        >
          <Text style={styles.bubbleText}>Hi! Need help?</Text>
        </Animated.View>
        <Pressable
          onPress={onPress}
          onPressIn={() => squash(0.9)}
          onPressOut={() => squash(1)}
          accessibilityRole="button"
          accessibilityLabel="Ask the VenueHub assistant"
          accessibilityHint="Opens the chat. You can also drag this button to move it."
        >
          <Animated.View style={[styles.button, { transform: [{ scale: press }] }]}>
            <Mascot state={hello ? "greeting" : mood} size={BUTTON - 10} />
          </Animated.View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  holder: { position: "absolute", left: 0, top: 0, width: BUTTON, height: BUTTON },
  button: { width: BUTTON, height: BUTTON, borderRadius: radius.full, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: colors.primaryTint, elevation: 6, shadowColor: "#000", shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 3 } },
  bubble: { position: "absolute", top: 12, paddingHorizontal: space[3], paddingVertical: space[2], borderRadius: radius.lg, backgroundColor: colors.secondary, minWidth: 110 },
  bubbleLeft: { right: BUTTON + 6 },
  bubbleRight: { left: BUTTON + 6 },
  bubbleText: { ...type.label, color: colors.onSecondary, textAlign: "center" },
});
