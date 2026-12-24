import { View } from "react-native";

import { issueText, statusText, type Report } from "../../models/report";
import { space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { timeAgo } from "../../utils/time";
import { Icon } from "../common/Icon";
import { Press } from "../common/Press";
import { RouteBadge } from "../common/RouteBadge";
import { Txt } from "../common/Txt";
import { issueIcon } from "./issueIcons";
import { StatusLabel } from "./StatusLabel";

export function issueTitle(report: Pick<Report, "issueType" | "delayMinutes">): string {
  if (report.delayMinutes) return `About ${report.delayMinutes} min late`;
  return report.issueType === "OTHER" ? "Other problem" : issueText[report.issueType].label;
}

/** An older report, or one in a filtered list. Current ones are shown as AlertCard. */
export function ReportRow({ report, now, onPress }: { report: Report; now: number; onPress: () => void }) {
  const s = useStyles();
  const title = issueTitle(report);
  const ago = timeAgo(report.createdAt, now);
  return (
    <Press
      onPress={onPress}
      accessibilityLabel={`Route ${report.routeNumber}, ${title}, at ${report.stopName}, ${ago}, ${statusText[report.status]}`}
      style={s.row}
    >
      <RouteBadge number={report.routeNumber} color={report.routeColor} />
      <View style={s.text}>
        <View style={s.title}>
          <Icon name={issueIcon[report.issueType]} size={20} tone={report.current ? "alert" : "muted"} />
          <Txt variant="strong" tone={report.current ? "alert" : "text"} numberOfLines={1} style={s.shrink}>{title}</Txt>
        </View>
        <Txt variant="small" numberOfLines={1}>{report.stopName}</Txt>
        <View style={s.meta}>
          <Txt variant="small" tone="muted">{ago}</Txt>
          <StatusLabel status={report.status} />
        </View>
      </View>
    </Press>
  );
}

const useStyles = createStyles((c) => ({
  row: { flexDirection: "row", gap: space.m, paddingVertical: space.m, borderBottomWidth: 1, borderBottomColor: c.border },
  text: { flex: 1, gap: 2 },
  title: { flexDirection: "row", alignItems: "center", gap: 6 },
  shrink: { flexShrink: 1 },
  meta: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
}));
