import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import type { ComponentProps } from "react";

import type { Colors } from "../../theme/tokens";
import { useColors } from "../../theme/useTheme";

export type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

interface Props {
  name: IconName;
  size?: number;
  tone?: keyof Colors;
  /** Only for a material's own colour; otherwise use tone. */
  color?: string;
}

/** The app's one icon family. Icons are decoration here: the text next to them is what screen readers read. */
export function Icon({ name, size = 22, tone = "text", color }: Props) {
  const colors = useColors();
  return (
    <MaterialCommunityIcons name={name} size={size} color={color ?? colors[tone]} accessibilityElementsHidden importantForAccessibility="no" />
  );
}
