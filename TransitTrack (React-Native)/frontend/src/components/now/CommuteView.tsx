import { useNavigation } from "@react-navigation/native";
import { RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useLiveRoute } from "../../hooks/useLiveRoute";
import { useNow } from "../../hooks/useNow";
import { usePullToRefresh } from "../../hooks/usePullToRefresh";
import { messageOf } from "../../services/ApiError";
import type { Commute } from "../../state/commuteStore";
import { space } from "../../theme/tokens";
import { createStyles } from "../../theme/useTheme";
import { Button } from "../common/Button";
import { Section } from "../common/Section";
import { ErrorState, OfflineBanner, Skeleton } from "../common/States";
import { CrowdAsk } from "../crowd/CrowdAsk";
import { AlertCard } from "../report/AlertCard";
import { AlsoHere } from "./AlsoHere";
import { NowPanel } from "./NowPanel";

export function CommuteView({ commute }: { commute: Commute }) {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const now = useNow();
  const { route, stops, live, offline, error, refetch } = useLiveRoute(commute.routeId);
  const pull = usePullToRefresh(refetch);

  const stop = stops.data?.find((x) => x.stopId === commute.stopId);
  const arrival = live?.arrivals.find((a) => a.stopId === commute.stopId);

  if (!route.data || !stops.data || !stop || !live || !arrival) {
    if (error) return <View style={{ paddingTop: insets.top }}><ErrorState message={messageOf(error)} onRetry={() => void refetch()} /></View>;
    return <View style={{ paddingTop: insets.top + space.s, paddingHorizontal: space.screen }}><Skeleton height={380} /></View>;
  }
  return (
    <ScrollView refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={pull.refresh} progressViewOffset={insets.top} />}>
      <NowPanel route={route.data} stops={stops.data} stop={stop} arrival={arrival} live={live} />
      <View style={s.body}>
        {offline ? <OfflineBanner /> : null}
        {live.alerts.length > 0 ? (
          <Section title="Happening on this route">
            <View style={s.cards}>
              {live.alerts.slice(0, 3).map((r) => (
                <AlertCard key={r.id} report={r} now={now} onPress={() => navigation.navigate("ReportDetails", { reportId: r.id })} />
              ))}
            </View>
          </Section>
        ) : null}
        {offline ? null : <CrowdAsk routeId={commute.routeId} />}
        {offline ? null : (
          <Button icon="broadcast" label="I'm on board: show others this bus" onPress={() => navigation.navigate("Ride", { routeId: commute.routeId })} />
        )}
        <Button kind="secondary" icon="alert-circle-outline" label="Report a problem" onPress={() => navigation.navigate("ReportIssue", commute)} />
        {offline ? null : <AlsoHere stopId={commute.stopId} exceptRouteId={commute.routeId} />}
        <Button kind="secondary" label="Change my stop" onPress={() => navigation.navigate("PickCommute")} />
      </View>
    </ScrollView>
  );
}

const useStyles = createStyles(() => ({
  body: { padding: space.screen, gap: space.xl },
  cards: { gap: space.m, paddingTop: space.s },
}));
