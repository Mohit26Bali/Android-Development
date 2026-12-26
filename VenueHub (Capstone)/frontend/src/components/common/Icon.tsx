/**
 * Icon.tsx: draws one of the design system's icons.
 *
 * Layer:   component (reusable, no business logic)
 * Uses:    iconData.ts (the generated shapes), Shapes.tsx (draws them), react-native-svg, theme (default colour)
 * Used by: StatusBanner, TextField, tab bar, InfoRow and most screens
 * Why:     icons are drawn from shapes (Lucide, 2px stroke on a 24 grid), so they stay sharp at any size and take
 *          any colour from the theme. The colour is chosen by the caller, never baked in.
 */
import { ColorValue } from "react-native";
import Svg from "react-native-svg";

import { colors } from "@/theme";
import { ICON_SHAPES, IconName } from "./iconData";
import { Shapes } from "./Shapes";

interface IconProps {
  name: IconName;
  size?: number;
  color?: ColorValue;
}

export function Icon({ name, size = 24, color = colors.text }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Shapes shapes={ICON_SHAPES[name]} />
    </Svg>
  );
}
