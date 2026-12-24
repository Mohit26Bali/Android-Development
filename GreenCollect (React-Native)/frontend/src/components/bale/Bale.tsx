import { useEffect } from "react";
import { View } from "react-native";
import Animated, { FadeOut, LinearTransition, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, type EntryAnimationsValues } from "react-native-reanimated";

import { inkOn } from "../../theme/color";
import { radius, space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { Txt } from "../common/Txt";
import { GAP, heightsOf, MIN_LAYER, type BaleLayer } from "./layers";
import { Stripes } from "./Stripes";

const settle = LinearTransition.springify().damping(18).stiffness(220);

// A new material falls onto the bale
const drop = (_: EntryAnimationsValues) => {
  "worklet";
  return {
    initialValues: { opacity: 0, transform: [{ translateY: -70 }] },
    animations: { opacity: withSpring(1), transform: [{ translateY: withSpring(0, { damping: 13, stiffness: 190 }) }] },
  };
};

interface Props {
  layers: BaleLayer[];
  weighed: boolean;
  height: number;
  unit: string;
  /** Presses the bale down once, when it was just weighed. */
  press?: boolean;
}

/** One pickup as a pressed bale. Striped = estimate, solid with straps = weighed. */
export function Bale({ layers, weighed, height, unit, press = false }: Props) {
  const s = useStyles();
  const still = useReducedMotion();
  const squeeze = useSharedValue(press && !still ? 1.35 : 1);
  useEffect(() => {
    squeeze.value = withDelay(250, withSpring(1, { damping: 9, stiffness: 160 }));
  }, [squeeze]);
  const pressed = useAnimatedStyle(() => ({ transform: [{ scaleY: squeeze.value }] }));
  const heights = heightsOf(layers, height, MIN_LAYER);
  return (
    <Animated.View
      style={[s.bale, { transformOrigin: "bottom" }, pressed]}
      accessible
      accessibilityLabel={`${weighed ? "Weighed" : "Estimate"}: ${layers.map((l) => `${l.name}${l.value ? ` ${l.value} ${unit}` : ""}`).join(", ")}`}
    >
      {layers.map((l, i) => {
        const ink = inkOn(l.color);
        return (
          <Animated.View
            key={l.code}
            layout={still ? undefined : settle}
            entering={still ? undefined : drop}
            exiting={still ? undefined : FadeOut.duration(120)}
            // Slightly uneven, like real pressed material
            style={[s.layer, { height: heights[i], backgroundColor: l.color, marginLeft: (l.code.charCodeAt(0) * 3) % 7, marginRight: (l.code.charCodeAt(1) * 5) % 8 }]}
          >
            {weighed ? null : <Stripes color={l.color} />}
            <Txt variant="strong" style={{ color: ink }} numberOfLines={1} maxFontSizeMultiplier={1.2}>{l.name}</Txt>
            <Txt variant="title" style={{ color: ink }} maxFontSizeMultiplier={1.2}>{l.value}</Txt>
          </Animated.View>
        );
      })}
      {weighed ? <><View style={[s.strap, { left: "36%" }]} /><View style={[s.strap, { left: "62%" }]} /></> : null}
    </Animated.View>
  );
}

const useStyles = createStyles((c) => ({
  bale: { gap: GAP },
  layer: { borderRadius: radius.layer, overflow: "hidden", flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: space.m },
  strap: { position: "absolute", top: -3, bottom: 0, width: 7, borderRadius: 2, backgroundColor: c.plate },
}));
