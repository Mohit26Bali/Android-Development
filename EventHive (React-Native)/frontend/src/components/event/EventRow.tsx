import type { ReactNode } from "react";
import { View } from "react-native";

import type { EventInfo } from "../../models/event";
import { space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { dayNumber, dayOf, hours, monthShort, weekday } from "../../utils/date";
import { CATEGORIES, seatsText, spoken } from "../../utils/words";
import { MiniComb } from "../comb/MiniComb";
import { Press } from "../common/Press";
import { Txt } from "../common/Txt";

interface Props {
  event: EventInfo;
  /** False when the row above is on the same day. */
  showDay?: boolean;
  onPress: () => void;
  /** Instead of the seats. */
  children?: ReactNode;
  /** What children say, for screen readers. */
  says?: string;
}

/** One line of the agenda: the day on the left, the event on the right. */
export function EventRow({ event: e, showDay = true, onPress, children, says }: Props) {
  const s = useStyles();
  const day = dayOf(e.startTime);
  const left = seatsText(e);
  return (
    <Press onPress={onPress} accessibilityLabel={says ? `${spoken(e)}. ${says}` : spoken(e)} style={s.row}>
      <View style={s.day}>
        {showDay ? (
          <>
            <Txt variant="small" tone="muted" maxFontSizeMultiplier={1.3}>{weekday(day)}</Txt>
            <Txt variant="day" maxFontSizeMultiplier={1.3}>{dayNumber(day)}</Txt>
            <Txt variant="small" tone="muted" maxFontSizeMultiplier={1.3}>{monthShort(day)}</Txt>
          </>
        ) : null}
      </View>
      <View style={s.text}>
        <Txt variant="heading">{e.title}</Txt>
        <Txt variant="small" tone="muted">{hours(e.startTime, e.endTime)}, {e.venue}</Txt>
        {children ?? (
          <View style={s.seats}>
            <MiniComb event={e} />
            <Txt variant="label" tone={e.seatsLeft === 0 ? "ageing" : "text"}>{left}</Txt>
          </View>
        )}
        {children ? null : <Txt variant="small" tone="muted">{CATEGORIES[e.category].label}</Txt>}
      </View>
    </Press>
  );
}

const useStyles = createStyles((c) => ({
  row: { flexDirection: "row", gap: space.l, paddingVertical: space.l, borderTopWidth: 1, borderTopColor: c.border },
  day: { width: 44 },
  text: { flex: 1, gap: space.xs },
  seats: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: space.s },
}));
