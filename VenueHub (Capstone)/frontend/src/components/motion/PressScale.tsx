/**
 * PressScale.tsx: a Pressable that shrinks a little under the finger and springs back.
 *
 * Layer:   component (motion)
 * Uses:    useReduceMotion, react-native's Pressable and Animated
 * Used by: Button, FacilityCard
 * Why:     colour change says "pressed"; a tiny squash says "this is a physical thing". It takes every Pressable prop, so it
 *          is a drop-in replacement. The scale is 0.97 for big things (cards) and 0.96 for buttons.
 */
import { ReactNode, useRef } from "react";
import { Animated, Pressable, PressableProps, StyleProp, ViewStyle } from "react-native";

import { haptic, HapticKind } from "./haptics";
import { useReduceMotion } from "./useReduceMotion";

interface Props extends Omit<PressableProps, "style" | "children"> {
  children: ReactNode | ((state: { pressed: boolean }) => ReactNode);
  style?: PressableProps["style"];
  /** Style of the moving wrapper (for layout such as margins or width). */
  wrapperStyle?: StyleProp<ViewStyle>;
  scaleTo?: number;
  /** A short vibration when the press completes. */
  feel?: HapticKind;
}

export function PressScale({ children, style, wrapperStyle, scaleTo = 0.97, feel, onPress, onPressIn, onPressOut, ...rest }: Props) {
  const reduce = useReduceMotion();
  const scale = useRef(new Animated.Value(1)).current;

  function to(value: number) {
    if (reduce) return;
    Animated.spring(scale, { toValue: value, useNativeDriver: true, speed: 40, bounciness: value === 1 ? 10 : 0 }).start();
  }

  return (
    <Animated.View style={[wrapperStyle, { transform: [{ scale }] }]}>
      <Pressable
        {...rest}
        onPress={(e) => {
          if (feel) haptic(feel);
          onPress?.(e);
        }}
        onPressIn={(e) => {
          to(scaleTo);
          onPressIn?.(e);
        }}
        onPressOut={(e) => {
          to(1);
          onPressOut?.(e);
        }}
        style={style}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
