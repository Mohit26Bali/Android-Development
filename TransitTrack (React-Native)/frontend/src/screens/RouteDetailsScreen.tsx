import { useState } from "react";
import { useHeaderHeight } from "@react-navigation/elements";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { lateness } from "../components/arrival/arrivalText";
import { Button } from "../components/common/Button";
import { RouteBadge } from "../components/common/RouteBadge";
import { Screen } from "../components/common/Screen";
import { Section } from "../components/common/Section";
import { ErrorState, SkeletonRows } from "../components/common/States";
import { Txt } from "../components/common/Txt";
import { CrowdAsk } from "../components/crowd/CrowdAsk";
import { CrowdNow } from "../components/crowd/CrowdNow";
import { DemoBar } from "../components/demo/DemoBar";
import { SimulatedTag } from "../components/demo/SimulatedTag";
import { TheLine } from "../components/line/TheLine";
import { CertaintyPanel } from "../components/panel/CertaintyPanel";
import { CertaintyPill } from "../components/panel/CertaintyPill";
import { AlertCard } from "../components/report/AlertCard";
import { useLiveRoute } from "../hooks/useLiveRoute";
import { useNow } from "../hooks/useNow";
import type { RouteLive } from "../models/live";
import type { ScreenProps } from "../navigation/types";
import { messageOf } from "../services/ApiError";
import { useCommute } from "../state/commuteStore";
import { useRide } from "../state/rideStore";
import { useSettings } from "../state/settingsStore";
import { space, TOUCH } from "../theme/tokens";
import { createStyles } from "../theme/useTheme";
import { duration } from "../utils/time";

export function RouteDetailsScreen({ navigation, route: { params } }: ScreenProps<"RouteDetails">) {
  const { routeId } = params;
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const now = useNow();
  const headerHeight = useHeaderHeight();
  const { route, stops, live, offline, refetch } = useLiveRoute(routeId);
  const ride = useRide((r) => r.ride);
  const demoTools = useSettings((x) => x.demoTools);
  const { commute, save } = useCommute();
  const [selected, setSelected] = useState(commute?.routeId === routeId ? commute.stopId : undefined);

  if (!stops.data || !route.data) {
    const error = stops.error ?? route.error;
    return (
      <View style={{ paddingTop: headerHeight }}>
        {error ? <ErrorState message={messageOf(error)} onRetry={() => { void stops.refetch(); void route.refetch(); }} /> : <Screen><SkeletonRows count={7} /></Screen>}
      </View>
    );
  }
  const level = live?.vehicles[0]?.confidence ?? "SCHEDULED";
  const sharing = ride?.routeId === routeId;
  const isMine = commute?.routeId === routeId && commute.stopId === selected;
  return (
    <View style={s.screen}>
      <CertaintyPanel color={route.data.color} confidence={level} style={[s.panel, { paddingTop: insets.top + space.s }]}>
        <View style={s.title}>
          <RouteBadge number={route.data.routeNumber} color={route.data.color} inverted />
          <View style={s.names}>
            <Txt variant="title" tone="onRoute" numberOfLines={1}>{route.data.destination}</Txt>
            <Txt variant="small" tone="onRouteMuted" numberOfLines={1}>from {route.data.origin}. {route.data.serviceLabel}.</Txt>
          </View>
        </View>
        <View style={s.state}>
          <CertaintyPill level={level} />
          {live?.simulated ? <SimulatedTag onRoute /> : null}
        </View>
        <Txt tone="onRoute">{offline ? "No connection. These are the planned times." : busSentence(live)}</Txt>
        {live?.crowd ? <CrowdNow crowd={live.crowd} /> : null}
      </CertaintyPanel>
      <Screen onRefresh={refetch} bottomInset={false}>
        <TheLine stops={stops.data} live={live} color={route.data.color} selectedStopId={selected} onSelect={setSelected} />

        {live && live.alerts.length > 0 ? (
          <Section title="Reported now">
            <View style={s.cards}>
              {live.alerts.map((r) => (
                <AlertCard key={r.id} report={r} now={now} onPress={() => navigation.navigate("ReportDetails", { reportId: r.id })} />
              ))}
            </View>
          </Section>
        ) : null}
        {offline ? null : <CrowdAsk routeId={routeId} />}
      </Screen>

      <View style={[s.footer, { paddingBottom: insets.bottom + space.m }]}>
        <View style={s.buttons}>
          <Button kind="secondary" label="Report" onPress={() => navigation.navigate("ReportIssue", { routeId, stopId: selected })} />
          <Button grow icon="broadcast" label={sharing ? "Sharing" : "I'm on board"} onPress={() => navigation.navigate("Ride", { routeId })} />
          {selected !== undefined && !isMine ? <Button kind="secondary" label="Save as my stop" onPress={() => save({ routeId, stopId: selected })} /> : null}
        </View>
        {demoTools ? <DemoBar routeId={routeId} live={live} /> : null}
      </View>
    </View>
  );
}

function busSentence(live: RouteLive | undefined): string {
  if (!live) return "Looking for the bus...";
  const v = live.vehicles[0];
  if (!v) return "No bus can be seen right now. Times are from the timetable.";
  if (v.confidence === "LIVE") return `The bus is live${lateness(v)}.`;
  const seen = `The bus was last seen ${duration(v.secondsSinceSeen)} ago.`;
  return v.confidence === "AGEING" ? `${seen} It is somewhere inside the marker.` : `${seen} Its place is a guess.`;
}

const useStyles = createStyles((c) => ({
  screen: { flex: 1 },
  panel: { paddingHorizontal: space.screen, paddingBottom: space.m, gap: space.s },
  title: { flexDirection: "row", gap: space.m, alignItems: "center", paddingHorizontal: TOUCH, marginRight: -space.s, minHeight: TOUCH },
  state: { flexDirection: "row", gap: space.s, alignItems: "center" },
  cards: { gap: space.m, paddingTop: space.s },
  names: { flex: 1 },
  footer: { paddingHorizontal: space.screen, paddingTop: space.m, gap: space.m, borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.background },
  buttons: { flexDirection: "row", gap: space.s },
}));
