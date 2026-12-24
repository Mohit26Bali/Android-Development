// A Pressable that shrinks slightly while pressed and springs back. Same props as Pressable.
import { ReactNode, useRef, useState } from "react";
import { Animated, Pressable, PressableProps, PressableStateCallbackType, StyleProp, ViewStyle } from "react-native";

import { useReducedMotion } from "../../hooks/useReducedMotion";
import { motion } from "../../utils/motion";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, "style" | "children"> & {
  style?: StyleProp<ViewStyle> | ((state: PressableStateCallbackType) => StyleProp<ViewStyle>);
  children?: ReactNode | ((state: PressableStateCallbackType) => ReactNode);
  scaleTo?: number;
};

export function PressableScale({ style, children, scaleTo = motion.pressScale, onPressIn, onPressOut, ...rest }: Props) {
  const scale = useRef(new Animated.Value(1)).current;
  const reduced = useReducedMotion();
  const [pressed, setPressed] = useState(false);
  const state: PressableStateCallbackType = { pressed };

  const spring = (toValue: number) => {
    if (reduced) return;
    Animated.spring(scale, { toValue, speed: 40, bounciness: 6, useNativeDriver: true }).start();
  };

  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(event) => {
        setPressed(true);
        spring(scaleTo);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        setPressed(false);
        spring(1);
        onPressOut?.(event);
      }}
      style={[typeof style === "function" ? style(state) : style, { transform: [{ scale }] }]}
    >
      {typeof children === "function" ? children(state) : children}
    </AnimatedPressable>
  );
}
