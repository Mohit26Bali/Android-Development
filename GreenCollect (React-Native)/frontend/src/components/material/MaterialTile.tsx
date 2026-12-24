import { View } from "react-native";

import type { Category } from "../../models/pickup";
import { inkOn } from "../../theme/color";
import { radius, space, TOUCH } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { num } from "../../utils/amount";
import { Icon } from "../common/Icon";
import { Press } from "../common/Press";
import { Txt } from "../common/Txt";
import { materialIcon } from "./icons";

/** Tap to put one on the bale; then plus and minus. */
export function MaterialTile({ category: c, amount, onAdd }: { category: Category; amount: number; onAdd: (by: number) => void }) {
  const s = useStyles();
  const ink = inkOn(c.color);
  if (amount === 0) {
    return (
      <Press onPress={() => onAdd(1)} style={s.tile} accessibilityLabel={`Add ${c.name}`}>
        <View style={[s.icon, { backgroundColor: c.color }]}><Icon name={materialIcon(c.code)} color={ink} /></View>
        <Txt variant="strong" numberOfLines={1} style={s.name} maxFontSizeMultiplier={1.3}>{c.name}</Txt>
      </Press>
    );
  }
  const step = (by: number, icon: "minus" | "plus") => (
    <Press onPress={() => onAdd(by)} android_ripple={{ color: ink + "22" }} accessibilityLabel={`${by > 0 ? "More" : "Less"} ${c.name}`} style={s.step}>
      <Icon name={icon} color={ink} />
    </Press>
  );
  return (
    <View style={[s.tile, s.on, { backgroundColor: c.color }]}>
      {step(-1, "minus")}
      <View style={s.middle} accessible accessibilityLabel={`${c.name}: ${amount}`}>
        <Txt variant="title" style={{ color: ink }} maxFontSizeMultiplier={1.2}>{num(amount)}</Txt>
        <Txt variant="small" style={{ color: ink }} numberOfLines={1} maxFontSizeMultiplier={1.2}>{c.name}</Txt>
      </View>
      {step(1, "plus")}
    </View>
  );
}

const useStyles = createStyles((c) => ({
  tile: { flexBasis: "47%", flexGrow: 1, height: 64, flexDirection: "row", alignItems: "center", gap: space.m, borderRadius: radius.control, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, paddingHorizontal: space.s, overflow: "hidden" },
  on: { borderWidth: 0, paddingHorizontal: 0, gap: 0 },
  icon: { width: 44, height: 44, borderRadius: radius.layer, alignItems: "center", justifyContent: "center" },
  name: { flex: 1 },
  middle: { flex: 1, alignItems: "center" },
  step: { width: TOUCH, height: 64, alignItems: "center", justifyContent: "center" },
}));
