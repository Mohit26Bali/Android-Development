import { useHeaderHeight } from "@react-navigation/elements";
import { KeyboardAvoidingView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "../components/common/Icon";
import { RouteBadge } from "../components/common/RouteBadge";
import { Screen } from "../components/common/Screen";
import { Section } from "../components/common/Section";
import { ErrorState, SkeletonRows } from "../components/common/States";
import { Txt } from "../components/common/Txt";
import { CertaintyPanel } from "../components/panel/CertaintyPanel";
import { issueIcon } from "../components/report/issueIcons";
import { OperatorPanel } from "../components/report/OperatorPanel";
import { issueTitle } from "../components/report/ReportRow";
import { StatusLabel } from "../components/report/StatusLabel";
import { StatusTimeline } from "../components/report/StatusTimeline";
import { VoteButtons } from "../components/report/VoteButtons";
import { useReport } from "../hooks/queries";
import type { ScreenProps } from "../navigation/types";
import { messageOf } from "../services/ApiError";
import { useSession } from "../state/sessionStore";
import { space, TOUCH } from "../theme/tokens";
import { createStyles } from "../theme/useTheme";

export function ReportDetailsScreen({ route: { params } }: ScreenProps<"ReportDetails">) {
  const s = useStyles();
  const { data, error, refetch } = useReport(params.reportId);
  const isOperator = useSession((x) => x.user?.role === "OPERATOR");
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();

  if (!data) {
    return (
      <View style={{ paddingTop: headerHeight }}>
        {error ? <ErrorState message={messageOf(error)} onRetry={() => void refetch()} /> : <Screen><SkeletonRows /></Screen>}
      </View>
    );
  }
  const { report, history } = data;
  return (
    <KeyboardAvoidingView behavior="padding" style={s.screen}>
      <CertaintyPanel color={report.routeColor} confidence={report.current ? "LIVE" : "SCHEDULED"} style={[s.panel, { paddingTop: insets.top + space.s }]}>
        <View style={s.where}>
          <RouteBadge number={report.routeNumber} color={report.routeColor} inverted />
          <View style={s.fill}>
            <Txt variant="heading" tone="onRoute" numberOfLines={1}>{report.stopName}</Txt>
            <Txt variant="small" tone="onRouteMuted" numberOfLines={1}>{report.routeName}</Txt>
          </View>
        </View>
        <View style={s.title}>
          <Icon name={issueIcon[report.issueType]} tone="onRoute" size={36} />
          <Txt variant="number" tone="onRoute" style={s.fill} maxFontSizeMultiplier={1.3}>{issueTitle(report)}</Txt>
        </View>
        <Txt tone="onRouteMuted">{report.current ? "Riders on this route see this as an alert now." : "No longer shown to riders as an alert."}</Txt>
      </CertaintyPanel>
      <Screen onRefresh={refetch}>
        <View style={s.description}>
          <Txt>{report.description}</Txt>
          <View style={s.status}>
            <StatusLabel status={report.status} />
            <Txt variant="small" tone="muted">Report {report.id}</Txt>
          </View>
        </View>
        {report.current ? (
          <Section title="Is this still happening?">
            <VoteButtons report={report} />
          </Section>
        ) : null}
        {isOperator ? (
          <Section title="Operator">
            <OperatorPanel report={report} />
          </Section>
        ) : null}
        <Section title="History">
          <StatusTimeline history={history} />
        </Section>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const useStyles = createStyles(() => ({
  screen: { flex: 1 },
  fill: { flex: 1 },
  panel: { paddingHorizontal: space.screen, paddingBottom: space.l, gap: space.m, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  where: { flexDirection: "row", gap: space.m, alignItems: "center", paddingLeft: TOUCH, minHeight: TOUCH },
  title: { flexDirection: "row", gap: space.m, alignItems: "center" },
  description: { gap: space.m, paddingTop: space.m },
  status: { flexDirection: "row", justifyContent: "space-between" },
}));
