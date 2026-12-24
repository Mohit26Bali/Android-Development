import { View } from "react-native";

import type { MonthReport } from "../../models/society";
import { space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { kg, num } from "../../utils/amount";
import { monthLetters, monthName } from "../../utils/date";
import { Press } from "../common/Press";
import { Txt } from "../common/Txt";

const HEIGHT = 110;

/** Six months side by side, each with its own number. Tap one to open it. */
export function MonthBars({ months, selected, onSelect }: { months: MonthReport["recentMonths"]; selected: string; onSelect: (month: string) => void }) {
  const s = useStyles();
  const most = Math.max(1, ...months.map((m) => m.totalKg));
  return (
    <View style={s.row}>
      {months.map((m) => {
        const on = m.month === selected;
        return (
          <Press key={m.month} style={s.column} onPress={() => onSelect(m.month)} accessibilityState={{ selected: on }} accessibilityLabel={`${monthName(m.month)}: ${kg(m.totalKg)}`}>
            <Txt variant="label" tone={on ? "text" : "muted"} style={s.small} numberOfLines={1} maxFontSizeMultiplier={1.1}>{num(Math.round(m.totalKg))}</Txt>
            <View style={[s.bar, { height: (HEIGHT * m.totalKg) / most }, on && s.on]} />
            <View style={s.base} />
            <Txt variant={on ? "label" : "small"} tone={on ? "text" : "muted"} style={s.small} maxFontSizeMultiplier={1.1}>{monthLetters(m.month)}</Txt>
          </Press>
        );
      })}
    </View>
  );
}

const useStyles = createStyles((c) => ({
  row: { flexDirection: "row", alignItems: "flex-end", paddingTop: space.s },
  column: { flex: 1, alignItems: "center", justifyContent: "flex-end", minHeight: HEIGHT + 48 },
  bar: { width: 24, borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: c.muted, opacity: 0.55, marginTop: 4 },
  on: { backgroundColor: c.action, opacity: 1 },
  base: { alignSelf: "stretch", height: 1, backgroundColor: c.border, marginBottom: 4 },
  small: { fontSize: 13, lineHeight: 18 },
}));
