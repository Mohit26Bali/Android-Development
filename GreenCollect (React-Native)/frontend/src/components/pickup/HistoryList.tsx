import { View } from "react-native";

import type { HistoryItem } from "../../models/pickup";
import { space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { dateAndTime } from "../../utils/date";
import { Icon } from "../common/Icon";
import { Txt } from "../common/Txt";
import { statusIcon, statusWord } from "./status";

const who = { RESIDENT: "by the resident", COLLECTOR: "by the collector", MANAGER: "by the manager" };

export function HistoryList({ history }: { history: HistoryItem[] }) {
  const s = useStyles();
  return (
    <View>
      {[...history].reverse().map((h, i) => (
        <View key={`${h.changedAt}-${i}`} style={s.row}>
          <Icon name={h.event === "MISSED" ? "calendar-refresh" : statusIcon[h.newStatus]} size={20} tone={i === 0 ? "text" : "muted"} />
          <View style={s.text}>
            <Txt variant="strong">{h.event === "MISSED" ? "Not collected, new date" : statusWord[h.newStatus]}{h.byRole ? <Txt tone="muted"> {who[h.byRole]}</Txt> : null}</Txt>
            {h.note ? <Txt>{h.note}</Txt> : null}
            <Txt variant="small" tone="muted">{dateAndTime(h.changedAt)}</Txt>
          </View>
        </View>
      ))}
    </View>
  );
}

const useStyles = createStyles(() => ({
  row: { flexDirection: "row", gap: space.m, paddingVertical: space.s },
  text: { flex: 1 },
}));
