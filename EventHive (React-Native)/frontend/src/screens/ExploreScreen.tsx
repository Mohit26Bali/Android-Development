import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";

import { Button } from "../components/common/Button";
import { EmptyState, ErrorState, OfflineBanner, SkeletonRows } from "../components/common/States";
import { EventRow } from "../components/event/EventRow";
import { Filters } from "../components/event/Filters";
import { NextUp } from "../components/event/NextUp";
import { useEvents } from "../hooks/queries";
import { useLater } from "../hooks/useLater";
import { usePullToRefresh } from "../hooks/usePullToRefresh";
import { messageOf } from "../services/ApiError";
import type { EventFilter } from "../services/events";
import { space } from "../theme/tokens";
import { useColors } from "../theme/useTheme";
import { dayOf } from "../utils/date";

const EVERYTHING: EventFilter = { category: null, search: "" };

/** What is coming up, day by day. */
export function ExploreScreen() {
  const navigation = useNavigation();
  const c = useColors();
  const [filter, setFilter] = useState(EVERYTHING);
  const search = useLater(filter.search.trim());
  const { data, error, refetch } = useEvents({ ...filter, search });
  const pull = usePullToRefresh(refetch);
  const filtered = filter.category !== null || search !== "";
  const next = filtered ? undefined : (data?.find((e) => e.mine?.status === "ACTIVE") ?? data?.find((e) => e.seatsLeft > 0 && !e.hosting));
  const open = (id: number) => navigation.navigate("EventDetails", { id });
  return (
    <FlatList
      data={data ?? []}
      keyExtractor={(e) => String(e.id)}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: space.screen, paddingTop: space.s }}
      refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={pull.refresh} colors={[c.action]} tintColor={c.action} />}
      renderItem={({ item: e, index }) => <EventRow event={e} showDay={index === 0 || dayOf(data![index - 1]!.startTime) !== dayOf(e.startTime)} onPress={() => open(e.id)} />}
      ListHeaderComponent={
        <View style={{ gap: space.l, paddingBottom: space.l }}>
          {error && data ? <OfflineBanner /> : null}
          {next ? <NextUp event={next} onPress={() => open(next.id)} /> : null}
          <Filters filter={filter} onChange={setFilter} />
        </View>
      }
      ListEmptyComponent={
        !data ? (
          error ? <ErrorState message={messageOf(error)} onRetry={() => void refetch()} /> : <SkeletonRows />
        ) : filtered ? (
          <EmptyState icon="magnify" title="No event like that" text="Try another word or another category.">
            <Button kind="secondary" label="Show all events" onPress={() => setFilter(EVERYTHING)} />
          </EmptyState>
        ) : (
          <EmptyState icon="calendar-blank-outline" title="Nothing planned yet" text="New events appear here as soon as an organiser adds them." />
        )
      }
    />
  );
}
