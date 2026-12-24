import { View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

import { useBusGlide } from "../../hooks/useBusGlide";
import type { Confidence } from "../../models/live";
import { createStyles } from "../../theme/useTheme";
import { Icon } from "../common/Icon";

export const MARKER = 36;

interface Props {
  /** Where the bus was last seen. */
  y: number;
  /** As far as it could have come since then. */
  reachY: number;
  confidence: Confidence;
  color: string;
}

/**
 * The bus on the route line. When it has not been seen for a while the marker grows down the line,
 * covering every place the bus could be by now.
 */
export function BusMarker({ y, reachY, confidence, color }: Props) {
  const s = useStyles();
  const { position, stretch } = useBusGlide(y, reachY);
  const place = useAnimatedStyle(() => ({
    transform: [{ translateY: position.value - MARKER / 2 }],
    height: MARKER + stretch.value,
  }));
  const guess = confidence === "ESTIMATED";
  return (
    <Animated.View pointerEvents="none" style={[s.marker, place]}>
      <View style={[s.fill, confidence === "LIVE" ? { backgroundColor: color } : guess ? s.guess : s.ageing]} />
      <View style={s.icon}>
        <Icon name="bus" size={22} tone={confidence === "LIVE" ? "onRoute" : guess ? "muted" : "background"} />
      </View>
    </Animated.View>
  );
}

const useStyles = createStyles((c) => ({
  marker: { position: "absolute", left: 4, top: 0, width: MARKER },
  fill: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, borderRadius: MARKER / 2, borderWidth: 3, borderColor: c.background },
  ageing: { backgroundColor: c.ageing },
  guess: { backgroundColor: c.background, borderColor: c.muted, borderStyle: "dashed" },
  icon: { width: MARKER, height: MARKER, alignItems: "center", justifyContent: "center" },
}));
