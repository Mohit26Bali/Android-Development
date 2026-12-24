import type { ReactNode } from "react";
import { View } from "react-native";

import { radius, space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { Bump } from "../common/Bump";
import { Txt } from "../common/Txt";
import { Bale } from "./Bale";
import type { BaleLayer } from "./layers";

interface Props {
  layers: BaleLayer[];
  weighed: boolean;
  height: number;
  unit: string;
  /** The number on the display, for example "9.7" */
  reading: string;
  caption: string;
  press?: boolean;
  /** Stands on the scale while there is no bale. */
  empty?: ReactNode;
}

/** The app's picture of a pickup: a bale standing on a weighing scale. */
export function Scale({ layers, weighed, height, unit, reading, caption, press, empty }: Props) {
  const s = useStyles();
  return (
    <View>
      <View style={s.load}>{layers.length > 0 ? <Bale layers={layers} weighed={weighed} height={height} unit={unit} press={press} /> : empty}</View>
      <View style={s.plate} />
      <View style={s.display}>
        <Txt variant="label" tone="onPlateMuted" style={s.caption} maxFontSizeMultiplier={1.3}>{caption}</Txt>
        <Bump on={reading} style={s.reading}>
          <Txt variant="number" tone="onPlate" maxFontSizeMultiplier={1.2}>{reading}</Txt>
          <Txt variant="heading" tone="onPlateMuted" maxFontSizeMultiplier={1.2}>{unit}</Txt>
        </Bump>
      </View>
    </View>
  );
}

const useStyles = createStyles((c) => ({
  load: { marginHorizontal: space.xl },
  plate: { height: 10, borderRadius: 3, backgroundColor: c.plate, marginTop: 2 },
  display: { marginHorizontal: space.l, backgroundColor: c.plate, borderBottomLeftRadius: radius.card, borderBottomRightRadius: radius.card, paddingHorizontal: space.l, paddingVertical: space.s, minHeight: 60, flexDirection: "row", alignItems: "center", gap: space.m },
  caption: { flex: 1 },
  reading: { flexDirection: "row", alignItems: "baseline", gap: space.xs },
}));
