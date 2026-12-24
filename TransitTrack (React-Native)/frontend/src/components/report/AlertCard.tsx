import { View } from "react-native";

import type { Report } from "../../models/report";
import { radius, space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { timeAgo } from "../../utils/time";
import { Icon } from "../common/Icon";
import { Press } from "../common/Press";
import { Txt } from "../common/Txt";
import { issueIcon } from "./issueIcons";
import { issueTitle } from "./ReportRow";
import { VoteButtons } from "./VoteButtons";

/** Something riders should know now. Older reports are plain rows, so these stand out. */
export function AlertCard({ report, now, onPress }: { report: Report; now: number; onPress: () => void }) {
  const s = useStyles();
  const title = issueTitle(report);
  return (
    <View style={s.card}>
      <Press onPress={onPress} accessibilityLabel={`Route ${report.routeNumber}, ${title}, at ${report.stopName}, ${timeAgo(report.createdAt, now)}. ${report.description}`} style={s.top}>
        <View style={[s.band, { backgroundColor: report.routeColor }]}>
          <Txt variant="title" tone="onRoute" maxFontSizeMultiplier={1.2}>{report.routeNumber}</Txt>
          <Icon name={issueIcon[report.issueType]} size={28} tone="onRoute" />
        </View>
        <View style={s.text}>
          <Txt variant="heading">{title}</Txt>
          <Txt variant="small" tone="muted">{report.stopName}, {timeAgo(report.createdAt, now)}</Txt>
          <Txt numberOfLines={2}>{report.description}</Txt>
        </View>
      </Press>
      <View style={s.votes}>
        <VoteButtons report={report} />
      </View>
    </View>
  );
}

const useStyles = createStyles((c) => ({
  card: { backgroundColor: c.surface, borderRadius: radius.card, overflow: "hidden" },
  top: { flexDirection: "row" },
  band: { width: 72, alignItems: "center", justifyContent: "center", gap: space.xs, paddingVertical: space.m },
  text: { flex: 1, padding: space.m, gap: 2 },
  votes: { padding: space.s },
}));
