import { useId } from "react";
import { StyleSheet } from "react-native";
import Svg, { Defs, Path, Pattern, Rect } from "react-native-svg";

import { stripeOf } from "../../theme/color";

/** Stripes mean "estimate". A weighed layer has none. */
export function Stripes({ color, size = 14 }: { color: string; size?: number }) {
  const id = `s${useId().replace(/\W/g, "")}`; // unique, or a hidden screen's pattern is used and the stripes vanish
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Defs>
        <Pattern id={id} patternUnits="userSpaceOnUse" width={size} height={size}>
          <Rect width={size} height={size} fill={color} />
          <Path d={`M0 ${size} L${size} 0 L${size} ${size / 2} L${size / 2} ${size} Z M0 0 L${size / 2} 0 L0 ${size / 2} Z`} fill={stripeOf(color)} />
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}
