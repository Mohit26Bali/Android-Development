import { useEffect } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from "react-native-reanimated";
import Svg, { Polygon } from "react-native-svg";

import { useColors } from "../../theme/useTheme";
import { Icon } from "../common/Icon";
import { hexagon } from "./layout";

const SIZE = 132;

/** One large cell. With a seat it drops into its outline; while waiting only the outline is there. */
export function YourCell({ waiting }: { waiting: boolean }) {
  const c = useColors();
  const still = useReducedMotion();
  const y = useSharedValue(still || waiting ? 0 : -70);
  useEffect(() => {
    y.value = withSpring(0, { damping: 11, stiffness: 150 });
  }, [y]);
  const drop = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const middle = { position: "absolute", width: SIZE, height: SIZE, alignItems: "center", justifyContent: "center" } as const;
  return (
    <View style={{ width: SIZE, height: SIZE }}>
      <Svg width={SIZE} height={SIZE} viewBox="0 0 100 100">
        <Polygon points={hexagon(50, 50, 47)} fill="none" stroke={c.onPanelMuted} strokeWidth={2.5} strokeDasharray={waiting ? "6 6" : undefined} />
      </Svg>
      <Animated.View style={[middle, drop]}>
        {waiting ? null : (
          <View style={{ position: "absolute" }}>
            <Svg width={SIZE} height={SIZE} viewBox="0 0 100 100"><Polygon points={hexagon(50, 50, 40)} fill={c.yours} /></Svg>
          </View>
        )}
        <Icon name={waiting ? "timer-sand" : "check-bold"} size={48} tone={waiting ? "onPanel" : "onYours"} />
      </Animated.View>
    </View>
  );
}
