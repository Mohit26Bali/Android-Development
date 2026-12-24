import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from "react-native-reanimated";

import { useColors } from "../../theme/useTheme";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const SPRING = { damping: 20, stiffness: 400 };

interface Props extends Omit<PressableProps, "style"> {
  style?: StyleProp<ViewStyle>;
}

/** Everything that can be pressed: shrinks a little under the finger, and ripples on Android. */
export function Press({ style, onPressIn, onPressOut, ...rest }: Props) {
  const colors = useColors();
  const still = useReducedMotion();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <AnimatedPressable
      accessibilityRole="button"
      android_ripple={{ color: colors.border }}
      onPressIn={(e) => {
        if (!still) scale.value = withSpring(0.98, SPRING);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.value = withSpring(1, SPRING);
        onPressOut?.(e);
      }}
      style={[style, animated]}
      {...rest}
    />
  );
}
