import { useId } from "react";
import { StyleSheet } from "react-native";
import Svg, { Circle, Defs, Pattern, Rect } from "react-native-svg";

import { useColors } from "../../theme/useTheme";

export const PEG_STEP = 26;

/** The holes in the board, behind whatever hangs on it. */
export function Pegboard() {
  const colors = useColors();
  const id = `p${useId().replace(/\W/g, "")}`; // unique, or a hidden screen's pattern is used and the holes vanish
  return (
    <Svg style={[StyleSheet.absoluteFill, { pointerEvents: "none" }]} width="100%" height="100%" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Defs>
        <Pattern id={id} patternUnits="userSpaceOnUse" width={PEG_STEP} height={PEG_STEP}>
          <Circle cx={PEG_STEP / 2} cy={PEG_STEP / 2} r={2.6} fill={colors.hole} />
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}
