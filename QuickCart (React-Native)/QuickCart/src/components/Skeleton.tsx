import { useEffect, useState } from "react";
import { Animated, type StyleProp, type ViewStyle } from "react-native";

import { useTheme } from "../theme";

// A grey block that gently pulses while real content is loading
export default function Skeleton({ style }: { style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  const [pulse] = useState(() => new Animated.Value(0.45));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 700,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.View
      style={[
        { backgroundColor: theme.border, opacity: pulse, borderRadius: 8 },
        style,
      ]}
    />
  );
}
