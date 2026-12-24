import { Text, type TextProps } from "react-native";

import { type as typeScale, type Colors } from "../../theme/tokens";
import { useColors } from "../../theme/useTheme";

interface Props extends TextProps {
  variant?: keyof typeof typeScale;
  tone?: keyof Colors;
}

/** All text in the app. Follows the phone's font size setting. */
export function Txt({ variant = "body", tone = "text", style, ...rest }: Props) {
  const colors = useColors();
  return <Text style={[typeScale[variant], { color: colors[tone], includeFontPadding: false }, style]} {...rest} />;
}
