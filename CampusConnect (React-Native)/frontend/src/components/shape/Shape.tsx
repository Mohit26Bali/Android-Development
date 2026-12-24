import { useEffect, type ReactNode } from "react";
import { View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import type { CategoryCode } from "../../models/item";
import type { Colors } from "../../theme/tokens";
import { useColors } from "../../theme/useTheme";
import { shapes } from "./paths";

/** lost: only its painted outline. found: the thing itself. returned: the thing back in its outline. */
export type ShapeState = "lost" | "found" | "returned";

const BOX = "-9 -9 118 118"; // room for the line around a returned thing
const GAP = 3.5;

interface Props {
  category: CategoryCode;
  state: ShapeState;
  size: number;
  tone?: keyof Colors;
  /** What it hangs on. Only a returned thing needs to know. */
  behind?: keyof Colors;
  /** The thing falls into its place when this appears. */
  drop?: boolean;
}

export function Shape({ category, state, size, tone = "text", behind = "background", drop = false }: Props) {
  const colors = useColors();
  const color = colors[tone];
  const { outline, inside } = shapes[category];
  const line = size < 60 ? 5 : 3.5;
  return (
    <View style={{ width: size, height: size }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {state === "lost" ? (
        <Svg width={size} height={size} viewBox={BOX}>
          <Path d={outline} fill="none" stroke={color} strokeWidth={line} strokeDasharray={size < 60 ? "11 7" : "8 6"} strokeLinejoin="round" />
        </Svg>
      ) : null}
      {state === "returned" ? (
        <Svg width={size} height={size} viewBox={BOX} style={{ position: "absolute" }}>
          {/* A line all around the thing, with a gap in between: a wide stroke, and a narrower one in the colour behind it */}
          <Path d={outline} fill={colors[behind]} stroke={color} strokeWidth={2 * (GAP + line)} strokeLinejoin="round" />
          <Path d={outline} fill={colors[behind]} stroke={colors[behind]} strokeWidth={2 * GAP} strokeLinejoin="round" />
        </Svg>
      ) : null}
      {state !== "lost" ? (
        <Falling on={drop} from={size * 0.9}>
          <Svg width={size} height={size} viewBox={BOX}>
            <Path d={`${outline} ${inside}`} fill={color} fillRule="evenodd" />
          </Svg>
        </Falling>
      ) : null}
    </View>
  );
}

function Falling({ on, from, children }: { on: boolean; from: number; children: ReactNode }) {
  const still = useReducedMotion();
  const y = useSharedValue(on && !still ? -from : 0);
  useEffect(() => {
    y.value = withDelay(250, withTiming(0, { duration: 480, easing: Easing.out(Easing.bounce) }));
  }, [y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

export const stateOf = (item: { reportType: "LOST" | "FOUND"; status: string }): ShapeState => (item.status === "RETURNED" ? "returned" : item.reportType === "LOST" ? "lost" : "found");
