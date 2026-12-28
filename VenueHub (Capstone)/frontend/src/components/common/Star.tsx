/**
 * Star.tsx: one star, filled or only outlined.
 *
 * Layer:   component
 * Uses:    react-native-svg, theme
 * Used by: StarRating (shows a rating), StarInput (chooses one)
 * Why:     the icon set draws outlines only; a rating needs a solid star. The path is Lucide's "star".
 */
import Svg, { Path } from "react-native-svg";

import { colors } from "@/theme";

const STAR = "M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z";

export function Star({ filled, size = 18 }: { filled: boolean; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={STAR} fill={filled ? colors.accent : "none"} stroke={filled ? colors.accent : colors.borderControl} strokeWidth={1.6} strokeLinejoin="round" />
    </Svg>
  );
}
