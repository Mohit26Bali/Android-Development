// Gently pulses its content while `active`. Used for the "under an hour left" pill.
import { ReactNode, useEffect, useRef } from "react";
import { Animated, Easing, StyleProp, ViewStyle } from "react-native";

import { useReducedMotion } from "../../hooks/useReducedMotion";

interface PulseProps {
  active: boolean;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function Pulse({ active, children, style }: PulseProps) {
  const reduced = useReducedMotion();
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!active || reduced) {
      opacity.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.55, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [active, reduced]);

  return <Animated.View style={[style, { opacity }]}>{children}</Animated.View>;
}
