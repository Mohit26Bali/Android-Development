import { View } from "react-native";

import type { EventInfo } from "../../models/event";
import { radius, space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { when } from "../../utils/date";
import { seatsText, spoken } from "../../utils/words";
import { Comb } from "../comb/Comb";
import { Press } from "../common/Press";
import { Txt } from "../common/Txt";

/** The event that matters most now: your own next one, or else the first with a free seat. */
export function NextUp({ event: e, onPress }: { event: EventInfo; onPress: () => void }) {
  const s = useStyles();
  const mine = e.mine?.status === "ACTIVE";
  const title = mine ? "Your next event" : "Next with free seats";
  return (
    <Press onPress={onPress} accessibilityLabel={`${title}: ${spoken(e)}`} android_ripple={{ color: "#FFFFFF22" }} style={s.card}>
      <Txt variant="label" tone={mine ? "yours" : "onPanelMuted"}>{title}</Txt>
      <View style={{ gap: space.xs }}>
        <Txt variant="title" tone="onPanel">{e.title}</Txt>
        <Txt tone="onPanelMuted">{when(e)}</Txt>
        <Txt tone="onPanelMuted">{e.venue}</Txt>
      </View>
      <Comb event={e} />
      {mine ? null : <Txt variant="strong" tone="onPanel">{seatsText(e)}</Txt>}
    </Press>
  );
}

const useStyles = createStyles((c) => ({
  card: { backgroundColor: c.panel, borderRadius: radius.panel, padding: space.screen, gap: space.m, overflow: "hidden" },
}));
