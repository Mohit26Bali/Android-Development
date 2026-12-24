import { useMemo } from "react";
import { FlatList } from "react-native";

import { radius, space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { addDays, dateInText, dayNumber, monthShort, today, weekday } from "../../utils/date";
import { haptic } from "../../utils/haptics";
import { Press } from "../common/Press";
import { Txt } from "../common/Txt";

const WIDTH = 72;
const COUNT = 365; // as far back as the server accepts

/** Today first, then back in time. */
export function PastDates({ value, onChange }: { value: string; onChange: (date: string) => void }) {
  const s = useStyles();
  const from = today();
  const dates = useMemo(() => Array.from({ length: COUNT }, (_, i) => addDays(from, -i)), [from]);
  return (
    <FlatList
      horizontal
      data={dates}
      extraData={value}
      keyExtractor={(d) => d}
      getItemLayout={(_, index) => ({ length: WIDTH + space.s, offset: (WIDTH + space.s) * index, index })}
      showsHorizontalScrollIndicator={false}
      style={s.strip}
      contentContainerStyle={s.content}
      renderItem={({ item: d, index }) => {
        const chosen = d === value;
        const tone = chosen ? "background" : "text";
        return (
          <Press
            onPress={() => {
              haptic.choose();
              onChange(d);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: chosen }}
            accessibilityLabel={dateInText(d)}
            style={[s.tile, chosen && s.chosen]}
          >
            <Txt variant="label" tone={tone} maxFontSizeMultiplier={1.1}>{index === 0 ? "Today" : weekday(d)}</Txt>
            <Txt variant="title" tone={tone} maxFontSizeMultiplier={1.1}>{dayNumber(d)}</Txt>
            <Txt variant="small" tone={chosen ? "background" : "muted"} maxFontSizeMultiplier={1.1}>{monthShort(d)}</Txt>
          </Press>
        );
      }}
    />
  );
}

const useStyles = createStyles((c) => ({
  strip: { marginHorizontal: -space.screen, flexGrow: 0 },
  content: { paddingHorizontal: space.screen, gap: space.s },
  tile: { width: WIDTH, height: 88, borderRadius: radius.control, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  chosen: { backgroundColor: c.text, borderColor: c.text },
}));
