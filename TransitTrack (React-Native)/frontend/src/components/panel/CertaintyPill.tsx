import { useEffect } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";

import type { Confidence } from "../../models/live";
import { space, light } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { confidenceLabel } from "../arrival/arrivalText";
import { ConfidenceMark } from "../arrival/ConfidenceMark";
import { Txt } from "../common/Txt";

/** The level in one word, on the coloured panel. */
export function CertaintyPill({ level }: { level: Confidence }) {
  const s = useStyles();
  return (
    <View style={s.pill}>
      <View>
        {level === "LIVE" ? <Pulse /> : null}
        <ConfidenceMark level={level} onLight />
      </View>
      <Txt variant="label" style={s.text}>{confidenceLabel[level]}</Txt>
    </View>
  );
}

/** A ring that keeps leaving the dot while positions are coming in. */
function Pulse() {
  const s = useStyles();
  const still = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (!still) t.value = withRepeat(withTiming(1, { duration: 1600 }), -1);
  }, [t, still]);
  const ring = useAnimatedStyle(() => ({ opacity: 0.6 * (1 - t.value), transform: [{ scale: 1 + t.value * 1.4 }] }));
  return <Animated.View style={[s.ring, ring]} />;
}

const useStyles = createStyles(() => ({
  pill: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: space.s, backgroundColor: "#FFFFFF", borderRadius: 999, paddingHorizontal: space.m, paddingVertical: 5 },
  text: { color: light.text },
  ring: { position: "absolute", width: 12, height: 12, borderRadius: 6, backgroundColor: light.live },
}));
