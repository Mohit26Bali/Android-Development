import { View } from "react-native";

import { useOutbox, type QueuedReport } from "../../state/outboxStore";
import { space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { Button } from "../common/Button";
import { Icon } from "../common/Icon";
import { RouteBadge } from "../common/RouteBadge";
import { Txt } from "../common/Txt";
import { issueTitle } from "./ReportRow";

/** A report that is still on this phone: waiting for a connection, or refused by the server. */
export function QueuedRow({ item }: { item: QueuedReport }) {
  const s = useStyles();
  const remove = useOutbox((o) => o.remove);
  return (
    <View style={s.row}>
      <RouteBadge number={item.routeNumber} color={item.routeColor} />
      <View style={s.text}>
        <Txt variant="strong">{issueTitle(item.report)}</Txt>
        <Txt variant="small">{item.stopName}</Txt>
        <View style={s.state}>
          <Icon name={item.problem ? "alert-circle-outline" : "cloud-upload-outline"} size={18} tone={item.problem ? "alert" : "ageing"} />
          <Txt variant="small" tone={item.problem ? "alert" : "ageing"} style={s.shrink}>
            {item.problem ? `Not sent: ${item.problem}` : "Waiting to send"}
          </Txt>
        </View>
        {item.problem ? <Button label="Remove" kind="secondary" onPress={() => remove(item.report.clientKey)} /> : null}
      </View>
    </View>
  );
}

const useStyles = createStyles((c) => ({
  row: { flexDirection: "row", gap: space.m, paddingVertical: space.m, borderBottomWidth: 1, borderBottomColor: c.border },
  text: { flex: 1, gap: 2 },
  state: { flexDirection: "row", alignItems: "center", gap: 6 },
  shrink: { flexShrink: 1 },
}));
