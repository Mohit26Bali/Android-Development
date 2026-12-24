import { View } from "react-native";

import { radius, space, NO_ROUTE } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { Txt } from "./Txt";

interface Props {
  number: string;
  color?: string;
  /** White with coloured text, for use on the route's own colour. */
  inverted?: boolean;
}

/** The route number as it looks on the front of a bus, in the route's colour. */
export function RouteBadge({ number, color = NO_ROUTE, inverted = false }: Props) {
  const s = useStyles();
  return (
    <View style={[s.badge, { backgroundColor: inverted ? "#FFFFFF" : color }]} accessibilityLabel={`Route ${number}`}>
      <Txt variant="heading" tone="onRoute" style={inverted ? { color } : undefined} maxFontSizeMultiplier={1.4}>
        {number}
      </Txt>
    </View>
  );
}

const useStyles = createStyles(() => ({
  badge: { alignSelf: "center", borderRadius: radius.control, minWidth: 48, alignItems: "center", paddingHorizontal: space.s, paddingVertical: space.xs },
}));
