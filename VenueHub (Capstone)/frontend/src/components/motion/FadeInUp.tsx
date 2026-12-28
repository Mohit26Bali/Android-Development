/**
 * FadeInUp.tsx: fades its content in while sliding up a little, once, when it first appears.
 *
 * Layer:   component (motion)
 * Uses:    useReduceMotion, react-native's Animated (runs on the native side)
 * Used by: FacilitiesScreen (each card, staggered), WelcomeBanner, LoginScreen
 * Why:     lists that simply pop onto the screen feel flat; cards that arrive one after another (`delay`) feel alive. It
 *          plays on mount only, so scrolling back up does not replay it and a refresh does not make the page dance.
 */
import { ReactNode, useEffect, useRef } from "react";
import { Animated, Easing, StyleProp, ViewStyle } from "react-native";

import { useReduceMotion } from "./useReduceMotion";

interface Props {
  children: ReactNode;
  delay?: number;
  distance?: number;
  style?: StyleProp<ViewStyle>;
}

export function FadeInUp({ children, delay = 0, distance = 18, style }: Props) {
  const reduce = useReduceMotion();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduce) {
      progress.setValue(1);
      return;
    }
    Animated.timing(progress, { toValue: 1, duration: 420, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [reduce, delay, progress]);

  return (
    <Animated.View style={[style, { opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}
