import { useIsFocused } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { useEffect, type ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Animated, { interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { useState } from "react";

import type { Confidence } from "../../models/live";
import { certaintyColor } from "../../theme/color";

interface Props {
  color: string;
  confidence: Confidence;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** The coloured block behind the answer. Full colour = we can see the bus. It darkens as we know less. */
export function CertaintyPanel({ color, confidence, children, style }: Props) {
  const focused = useIsFocused();
  const target = certaintyColor(color, confidence);
  const still = useReducedMotion();
  const [change, setChange] = useState({ from: target, to: target });
  const share = useSharedValue(1);

  if (change.to !== target) setChange({ from: change.to, to: target });
  useEffect(() => {
    share.value = 0;
    share.value = withTiming(1, { duration: still ? 0 : 700 });
  }, [change, share, still]);

  const animated = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(share.value, [0, 1], [change.from, change.to]) }));
  return (
    <Animated.View style={[style, animated]}>
      {focused ? <StatusBar style="light" /> : null}
      {children}
    </Animated.View>
  );
}
