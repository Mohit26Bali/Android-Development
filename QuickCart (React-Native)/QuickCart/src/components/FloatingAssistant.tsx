import { useEffect, useMemo, useState } from "react";
import {
  Animated,
  PanResponder,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme, type Theme } from "../theme";
import Mascot, { type MascotState } from "./Mascot";
import { Text } from "./themed";

type Props = {
  onPress: () => void;
};

type Side = "left" | "right";

// The size of the round button, and how far it floats above the bottom edge
// when it is first shown (clear of the "added to cart" message)
const BUTTON = 74;
const EDGE = 14;
const BOTTOM_GAP = 130;

// How long before the first hello, and how often it says hello again
const FIRST_HELLO_MS = 6000;
const HELLO_EVERY_MS = 60000;

// Moving less than this still counts as a tap
const DRAG_START = 6;

// Where the user left the robot. Kept here, so it stays put when the screen
// is closed and opened again.
const remembered = { x: 0, y: 0, side: "right" as Side };

// Values the touch handlers need, kept up to date by the component below:
// how far the robot may move, and a way to hide the speech bubble
const live = {
  left: 0,
  top: 0,
  bottom: 0,
  hideBubble: () => {},
};

// The chat button that floats over the screen, like in most apps. The robot
// floats, and about once a minute it waves and says hello. You can drag it
// anywhere; it snaps to the left or right edge when you let go.
export default function FloatingAssistant({ onPress }: Props) {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const [mood, setMood] = useState<MascotState>("idle");
  const [side, setSide] = useState<Side>(remembered.side);
  const [pop] = useState(() => new Animated.Value(0)); // speech bubble 0..1
  const [press] = useState(() => new Animated.Value(1)); // button squash
  const [pan] = useState(
    () => new Animated.ValueXY({ x: remembered.x, y: remembered.y }),
  );

  // How far the robot may move from its starting spot, in points.
  // (x: 0 is the right edge, a negative x is towards the left.)
  useEffect(() => {
    const startTop = height - (insets.bottom + BOTTOM_GAP) - BUTTON;
    live.left = -(width - BUTTON - EDGE * 2);
    live.top = insets.top + 80 - startTop;
    live.bottom = height - insets.bottom - BUTTON - 16 - startTop;
  }, [width, height, insets.top, insets.bottom]);

  const [responder] = useState(() => {
    // where the robot was when the finger went down
    let startX = 0;
    let startY = 0;

    return PanResponder.create({
      // A tap goes to the button. Only a real drag takes over.
      onMoveShouldSetPanResponderCapture: (_e, g) =>
        Math.abs(g.dx) > DRAG_START || Math.abs(g.dy) > DRAG_START,
      onPanResponderGrant: () => {
        startX = remembered.x;
        startY = remembered.y;
        live.hideBubble();
      },
      onPanResponderMove: (_e, g) => {
        pan.setValue({ x: startX + g.dx, y: startY + g.dy });
      },
      onPanResponderRelease: (_e, g) => {
        const y = Math.min(live.bottom, Math.max(live.top, startY + g.dy));
        // snap to whichever edge is nearer
        const toLeft = startX + g.dx < live.left / 2;
        const x = toLeft ? live.left : 0;

        remembered.x = x;
        remembered.y = y;
        remembered.side = toLeft ? "left" : "right";
        setSide(remembered.side);

        Animated.spring(pan, {
          toValue: { x, y },
          useNativeDriver: true,
          friction: 7,
          tension: 70,
        }).start();
      },
    });
  });

  // Wave and say hello a moment after opening, then every so often
  useEffect(() => {
    let hideTimer: ReturnType<typeof setTimeout> | undefined;

    function close() {
      Animated.timing(pop, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
      setMood("idle");
    }
    live.hideBubble = () => {
      if (hideTimer) clearTimeout(hideTimer);
      close();
    };

    function hello() {
      setMood("greeting");
      Animated.spring(pop, {
        toValue: 1,
        useNativeDriver: true,
        friction: 6,
      }).start();
      hideTimer = setTimeout(close, 3200);
    }

    const showTimer = setTimeout(hello, FIRST_HELLO_MS);
    const repeat = setInterval(hello, HELLO_EVERY_MS);

    return () => {
      clearTimeout(showTimer);
      if (hideTimer) clearTimeout(hideTimer);
      clearInterval(repeat);
    };
  }, [pop]);

  function squash(to: number) {
    Animated.spring(press, {
      toValue: to,
      useNativeDriver: true,
      friction: 5,
    }).start();
  }

  const bubbleScale = pop.interpolate({
    inputRange: [0, 1],
    outputRange: [0.6, 1],
  });
  const onRight = side === "right";

  return (
    <Animated.View
      {...responder.panHandlers}
      style={[
        styles.wrap,
        {
          bottom: insets.bottom + BOTTOM_GAP,
          transform: pan.getTranslateTransform(),
        },
      ]}
    >
      {/* "Hi! Need help?" on whichever side has room */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.bubble,
          onRight ? styles.bubbleLeftOfButton : styles.bubbleRightOfButton,
          { opacity: pop, transform: [{ scale: bubbleScale }] },
        ]}
      >
        <Text style={styles.bubbleText}>Hi! Need help? 👋</Text>
        <View style={onRight ? styles.tailRight : styles.tailLeft} />
      </Animated.View>

      <Pressable
        onPress={onPress}
        onPressIn={() => squash(0.9)}
        onPressOut={() => squash(1)}
        accessibilityRole="button"
        accessibilityLabel="Ask QuickCart AI. Opens the shopping assistant chat."
        accessibilityHint="You can also drag this button to move it."
      >
        <Animated.View
          style={[styles.button, { transform: [{ scale: press }] }]}
        >
          <Mascot state={mood} size={64} />
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const makeStyles = (t: Theme) => {
  const tail = {
    position: "absolute" as const,
    top: "50%" as const,
    marginTop: -6,
    width: 12,
    height: 12,
    backgroundColor: t.surface,
    borderColor: t.border,
    transform: [{ rotate: "45deg" }],
  };

  return StyleSheet.create({
    wrap: {
      position: "absolute",
      right: EDGE,
      width: BUTTON,
      height: BUTTON,
    },
    button: {
      width: BUTTON,
      height: BUTTON,
      borderRadius: BUTTON / 2,
      backgroundColor: "#ffffff",
      borderWidth: 2,
      borderColor: t.primary,
      alignItems: "center",
      justifyContent: "center",
      elevation: 8,
      shadowColor: "#000000",
      shadowOpacity: 0.25,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 3 },
    },
    bubble: {
      position: "absolute",
      top: (BUTTON - 44) / 2,
      width: 150,
      backgroundColor: t.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: t.border,
      paddingHorizontal: 12,
      paddingVertical: 10,
      elevation: 4,
    },
    bubbleLeftOfButton: { right: BUTTON + 8 },
    bubbleRightOfButton: { left: BUTTON + 8 },
    bubbleText: { color: t.text, fontWeight: "700", fontSize: 14 },
    tailRight: { ...tail, right: -6, borderRightWidth: 1, borderTopWidth: 1 },
    tailLeft: { ...tail, left: -6, borderLeftWidth: 1, borderBottomWidth: 1 },
  });
};
