import { useMemo } from "react";
import { FlatList } from "react-native";

import { radius, space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { addDays, dayInText, dayNumber, monthShort, today, weekday } from "../../utils/date";
import { haptic } from "../../utils/haptics";
import { Press } from "../common/Press";
import { Txt } from "../common/Txt";

const DAYS = 180;
const WIDTH = 60;
const STEP = WIDTH + space.s;

/** The next half year, one day beside the other. */
export function DayStrip({ value, onPick }: { value: string; onPick: (day: string) => void }) {
  const s = useStyles();
  const days = useMemo(() => Array.from({ length: DAYS }, (_, i) => addDays(today(), i)), []);
  const start = Math.max(0, days.indexOf(value));
  return (
    <FlatList
      horizontal
      data={days}
      extraData={value}
      keyExtractor={(day) => day}
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={{ marginHorizontal: -space.screen }}
      contentContainerStyle={{ paddingHorizontal: space.screen, gap: space.s }}
      getItemLayout={(_, index) => ({ length: STEP, offset: STEP * index, index })}
      initialScrollIndex={start}
      renderItem={({ item: day }) => {
        const chosen = day === value;
        const tone = chosen ? "onAction" : "muted";
        return (
          <Press
            onPress={() => {
              haptic.choose();
              onPick(day);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: chosen }}
            accessibilityLabel={dayInText(day)}
            style={[s.day, chosen && s.chosen]}
          >
            <Txt variant="small" tone={tone} maxFontSizeMultiplier={1.2}>{weekday(day)}</Txt>
            <Txt variant="heading" tone={chosen ? "onAction" : "text"} maxFontSizeMultiplier={1.2}>{dayNumber(day)}</Txt>
            <Txt variant="small" tone={tone} maxFontSizeMultiplier={1.2}>{monthShort(day)}</Txt>
          </Press>
        );
      }}
    />
  );
}

const useStyles = createStyles((c) => ({
  day: { width: WIDTH, minHeight: 82, alignItems: "center", justifyContent: "center", borderRadius: radius.control, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, overflow: "hidden" },
  chosen: { backgroundColor: c.action, borderColor: c.action },
}));
