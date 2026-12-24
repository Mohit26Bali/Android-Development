import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { RefreshControl, ScrollView, SectionList, View } from "react-native";

import { Button } from "../components/common/Button";
import { Chip } from "../components/common/Chip";
import { RouteTiles } from "../components/common/RouteTiles";
import { EmptyState, ErrorState, SkeletonRows } from "../components/common/States";
import { Txt } from "../components/common/Txt";
import { AlertCard } from "../components/report/AlertCard";
import { QueuedRow } from "../components/report/QueuedRow";
import { ReportRow } from "../components/report/ReportRow";
import { useReports, useRoutes } from "../hooks/queries";
import { useNow } from "../hooks/useNow";
import { usePullToRefresh } from "../hooks/usePullToRefresh";
import { statusText, type ReportStatus } from "../models/report";
import { messageOf } from "../services/ApiError";
import { useOutbox } from "../state/outboxStore";
import { space } from "../theme/tokens";
import { clock } from "../utils/time";

const FILTERS: (ReportStatus | null)[] = [null, "OPEN", "IN_REVIEW", "RESOLVED"];

/** What riders should know now comes first and is big; older reports follow as a plain list. */
export function AlertsScreen() {
  const navigation = useNavigation();
  const now = useNow(30_000);
  const [status, setStatus] = useState<ReportStatus | null>(null);
  const [routeId, setRouteId] = useState<number>();
  const queue = useOutbox((o) => o.queue);
  const routes = useRoutes();
  const reports = useReports(status);
  const pull = usePullToRefresh(() => Promise.all([reports.refetch(), routes.refetch()]));

  const shown = reports.data?.filter((r) => routeId === undefined || r.routeId === routeId) ?? [];
  const current = shown.filter((r) => r.current);
  const earlier = shown.filter((r) => !r.current);
  const sections = [
    { title: "Happening now", data: current },
    { title: "Earlier", data: earlier },
  ].filter((s) => s.data.length > 0);
  const open = (reportId: number) => navigation.navigate("ReportDetails", { reportId });

  return (
    <SectionList
      sections={sections}
      keyExtractor={(r) => String(r.id)}
      stickySectionHeadersEnabled={false}
      renderSectionHeader={({ section }) => (
        <Txt variant="heading" accessibilityRole="header" style={{ paddingTop: space.xl, paddingBottom: space.s }}>{section.title}</Txt>
      )}
      renderItem={({ item }) =>
        item.current ? (
          <View style={{ paddingBottom: space.m }}><AlertCard report={item} now={now} onPress={() => open(item.id)} /></View>
        ) : (
          <ReportRow report={item} now={now} onPress={() => open(item.id)} />
        )
      }
      contentContainerStyle={{ paddingHorizontal: space.screen, paddingBottom: space.xl }}
      refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={pull.refresh} />}
      ListHeaderComponent={
        <View style={{ gap: space.m, paddingVertical: space.s }}>
          {routes.data ? <RouteTiles routes={routes.data} selectedId={routeId} onSelect={(id) => setRouteId(id === routeId ? undefined : id)} showState={!reports.isError} /> : null}
          <Button icon="alert-circle-outline" label="Report a problem" onPress={() => navigation.navigate("ReportIssue", routeId ? { routeId } : undefined)} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.s }} accessibilityRole="radiogroup">
            {FILTERS.map((f) => (
              <Chip key={f ?? "all"} label={f ? statusText[f] : "All"} selected={status === f} onPress={() => setStatus(f)} />
            ))}
          </ScrollView>
          {reports.isError && reports.data ? <Txt variant="small" tone="ageing">No connection. This list is from {clock(reports.dataUpdatedAt)}.</Txt> : null}
          {queue.map((item) => <QueuedRow key={item.report.clientKey} item={item} />)}
        </View>
      }
      ListEmptyComponent={
        reports.data ? (
          <EmptyState icon="check-circle-outline" title="Nothing here" text={status || routeId ? "No reports match these filters." : "Nobody has reported a problem."} />
        ) : reports.isError ? (
          <ErrorState message={messageOf(reports.error)} onRetry={() => void reports.refetch()} />
        ) : (
          <SkeletonRows />
        )
      }
    />
  );
}
