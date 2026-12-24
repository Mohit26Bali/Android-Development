import { View } from "react-native";

import { statusText, type HistoryItem } from "../../models/report";
import { space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { dateAndTime } from "../../utils/time";
import { Txt } from "../common/Txt";

/** What happened to a report, oldest first. */
export function StatusTimeline({ history }: { history: HistoryItem[] }) {
  const s = useStyles();
  return (
    <View>
      {history.map((item, i) => {
        const last = i === history.length - 1;
        return (
          <View key={item.changedAt + item.newStatus} style={s.item}>
            <View style={s.rail}>
              <View style={[s.dot, last && s.dotNow]} />
              {last ? null : <View style={s.link} />}
            </View>
            <View style={s.text}>
              <Txt variant="strong">{item.oldStatus === null ? "Reported" : statusText[item.newStatus]}</Txt>
              <Txt variant="small" tone="muted">{dateAndTime(item.changedAt)}</Txt>
              {item.note ? <Txt>{item.note}</Txt> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const useStyles = createStyles((c) => ({
  item: { flexDirection: "row", gap: space.m },
  rail: { width: 16, alignItems: "center", paddingTop: 5 },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: c.muted },
  dotNow: { backgroundColor: c.action, borderColor: c.action },
  link: { flex: 1, width: 2, backgroundColor: c.border, marginTop: 2 },
  text: { flex: 1, paddingBottom: space.l },
}));
