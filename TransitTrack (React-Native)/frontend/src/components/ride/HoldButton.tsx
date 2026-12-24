import { useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import Animated, { cancelAnimation, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { radius, space } from "../../theme/tokens";
import { createStyles, useColors } from "../../theme/useTheme";
import { haptic } from "../../utils/haptics";
import { Txt } from "../common/Txt";

const HOLD_MS = 900;

interface Props {
  label: string;
  busy: boolean;
  onDone: () => void;
}

/** Has to be held for a moment, so nobody starts sharing where they are by accident. */
export function HoldButton({ label, busy, onDone }: Props) {
  const s = useStyles();
  const colors = useColors();
  const filled = useSharedValue(0);
  const [width, setWidth] = useState(0);
  const fill = useAnimatedStyle(() => ({ transform: [{ translateX: (filled.value - 1) * width }] }));
  const finish = () => {
    haptic.success();
    onDone();
  };
  return (
    <Pressable
      disabled={busy}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      onPressIn={() => {
        filled.value = withTiming(1, { duration: HOLD_MS }, (done) => {
          "worklet";
          if (done) runOnJS(finish)();
        });
      }}
      onPressOut={() => {
        cancelAnimation(filled);
        filled.value = withTiming(0, { duration: 160 });
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint="Double tap to start"
      // Holding is hard with a screen reader; its own "activate" is deliberate enough
      accessibilityActions={[{ name: "activate" }]}
      onAccessibilityAction={finish}
      style={s.button}
    >
      <Animated.View style={[s.fill, fill]} />
      <View style={s.content}>
        {busy ? <ActivityIndicator color={colors.background} /> : <Txt variant="heading" tone="background">{label}</Txt>}
      </View>
    </Pressable>
  );
}

const useStyles = createStyles((c) => ({
  button: { minHeight: 64, borderRadius: radius.control, backgroundColor: c.text, overflow: "hidden", justifyContent: "center" },
  fill: { position: "absolute", top: 0, bottom: 0, left: 0, width: "100%", backgroundColor: c.live },
  content: { alignItems: "center", padding: space.m },
}));
