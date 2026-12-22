import { useEffect, useMemo, useState } from "react";
import { Animated, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme, type Theme } from "../theme";
import { Text } from "./themed";
import Mascot, { type MascotState } from "./Mascot";

type Props = {
  onPress: () => void;
};

// How far above the bottom edge the button floats (clear of the toast)
const BOTTOM_GAP = 130;

// How long before the first hello, and how often it says hello again
const FIRST_HELLO_MS = 6000;
const HELLO_EVERY_MS = 60000;

// The chat button that floats over the screen, like in most apps. The robot
// floats, and about once a minute it waves and says hello.
export default function FloatingAssistant({ onPress }: Props) {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const insets = useSafeAreaInsets();

  const [mood, setMood] = useState<MascotState>("idle");
  const [pop] = useState(() => new Animated.Value(0)); // speech bubble 0..1
  const [press] = useState(() => new Animated.Value(1)); // button squash

  // Wave and say hello a moment after opening, then every so often
  useEffect(() => {
    let showTimer: ReturnType<typeof setTimeout> | undefined;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;

    function hello() {
      setMood("greeting");
      Animated.spring(pop, {
        toValue: 1,
        useNativeDriver: true,
        friction: 6,
      }).start();

      hideTimer = setTimeout(() => {
        Animated.timing(pop, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }).start();
        setMood("idle");
      }, 3200);
    }

    showTimer = setTimeout(hello, FIRST_HELLO_MS);
    const repeat = setInterval(hello, HELLO_EVERY_MS);

    return () => {
      if (showTimer) clearTimeout(showTimer);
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

  return (
    <Animated.View
      style={[styles.wrap, { bottom: insets.bottom + BOTTOM_GAP }]}
      pointerEvents="box-none"
    >
      {/* "Hi! Need help?" */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.bubble,
          { opacity: pop, transform: [{ scale: bubbleScale }] },
        ]}
      >
        <Text style={styles.bubbleText}>Hi! Need help? 👋</Text>
        <View style={styles.bubbleTail} />
      </Animated.View>

      <Pressable
        onPress={onPress}
        onPressIn={() => squash(0.9)}
        onPressOut={() => squash(1)}
        accessibilityRole="button"
        accessibilityLabel="Ask QuickCart AI. Opens the shopping assistant chat."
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

const makeStyles = (t: Theme) =>
  StyleSheet.create({
    wrap: {
      position: "absolute",
      right: 14,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    button: {
      width: 74,
      height: 74,
      borderRadius: 37,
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
      backgroundColor: t.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: t.border,
      paddingHorizontal: 14,
      paddingVertical: 10,
      elevation: 4,
    },
    bubbleText: { color: t.text, fontWeight: "700", fontSize: 14 },
    bubbleTail: {
      position: "absolute",
      right: -6,
      top: "50%",
      marginTop: -6,
      width: 12,
      height: 12,
      backgroundColor: t.surface,
      borderRightWidth: 1,
      borderTopWidth: 1,
      borderColor: t.border,
      transform: [{ rotate: "45deg" }],
    },
  });
