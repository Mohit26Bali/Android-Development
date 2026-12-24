// Grey placeholder shapes that pulse together while content loads.
import { createContext, ReactNode, useContext, useEffect, useRef } from "react";
import { Animated, Easing, StyleProp, View, ViewStyle } from "react-native";

import { useReducedMotion } from "../../hooks/useReducedMotion";
import { theme } from "../../theme";

const PulseContext = createContext<Animated.Value | null>(null);

export function SkeletonGroup({ children, label }: { children: ReactNode; label: string }) {
  const reduced = useReducedMotion();
  const opacity = useRef(new Animated.Value(0.7)).current;

  useEffect(() => {
    if (reduced) {
      opacity.setValue(0.7);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.4, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [reduced]);

  return (
    <PulseContext.Provider value={opacity}>
      <View accessible accessibilityLabel={label} accessibilityLiveRegion="polite" style={{ flex: 1 }}>
        {children}
      </View>
    </PulseContext.Provider>
  );
}

interface SkeletonBlockProps {
  width?: number | `${number}%`;
  height: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}

export function SkeletonBlock({ width = "100%", height, radius = 8, style }: SkeletonBlockProps) {
  const opacity = useContext(PulseContext);
  return <Animated.View style={[{ width, height, borderRadius: radius, backgroundColor: theme.colors.border, opacity: opacity ?? 1 }, style]} />;
}
