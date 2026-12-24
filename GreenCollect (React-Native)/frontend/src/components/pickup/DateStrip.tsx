import { useMemo } from "react";
import { FlatList, View } from "react-native";

import type { PickupDay } from "../../models/society";
import { radius, space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { addDays, dayNumber, monthShort, shortDate, today, weekday } from "../../utils/date";
import { haptic } from "../../utils/haptics";
import { Icon } from "../common/Icon";
import { Press } from "../common/Press";
import { Txt } from "../common/Txt";

const WIDTH = 68;

interface Props {
  value: string;
  onChange: (date: string) => void;
  /** Days on which a collector comes to this society anyway; they get a truck and the places left. */
  days?: PickupDay[];
  from?: string;
  count?: number;
}

/** Days side by side. */
export function DateStrip({ value, onChange, days = [], from = today(), count = 60 }: Props) {
  const s = useStyles();
  const dates = useMemo(() => Array.from({ length: count }, (_, i) => addDays(from, i)), [from, count]);
  const start = Math.max(0, dates.indexOf(value) - 1);
  return (
    <FlatList
      horizontal
      data={dates}
      keyExtractor={(d) => d}
      initialScrollIndex={start}
      getItemLayout={(_, index) => ({ length: WIDTH + space.s, offset: (WIDTH + space.s) * index, index })}
      showsHorizontalScrollIndicator={false}
      style={s.strip}
      contentContainerStyle={s.content}
      renderItem={({ item: d }) => {
        const day = days.find((x) => x.date === d);
        const full = day?.placesLeft === 0;
        const chosen = d === value;
        const tone = chosen ? "background" : full ? "muted" : "text";
        return (
          <Press
            disabled={full}
            onPress={() => {
              haptic.choose();
              onChange(d);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: chosen, disabled: full }}
            accessibilityLabel={`${shortDate(d)}${day ? (full ? ", pickup day, full" : `, pickup day, ${day.placesLeft} places left`) : ""}`}
            style={[s.tile, day && !full && s.pickupDay, chosen && s.chosen]}
          >
            <Txt variant="label" tone={tone} maxFontSizeMultiplier={1.1}>{weekday(d)}</Txt>
            <Txt variant="title" tone={tone} maxFontSizeMultiplier={1.1} style={full && s.full}>{dayNumber(d)}</Txt>
            {day ? (
              <View style={s.places}>
                {full ? null : <Icon name="truck-outline" size={14} tone={tone} />}
                <Txt variant="label" tone={tone} style={s.tiny} maxFontSizeMultiplier={1.1}>{full ? "Full" : `${day.placesLeft} left`}</Txt>
              </View>
            ) : (
              <Txt variant="small" tone={chosen ? "background" : "muted"} style={s.tiny} maxFontSizeMultiplier={1.1}>{monthShort(d)}</Txt>
            )}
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
  pickupDay: { borderWidth: 3, borderColor: c.action },
  chosen: { backgroundColor: c.action, borderColor: c.action },
  full: { textDecorationLine: "line-through" },
  places: { flexDirection: "row", alignItems: "center", gap: 3 },
  tiny: { fontSize: 13, lineHeight: 17 },
}));
