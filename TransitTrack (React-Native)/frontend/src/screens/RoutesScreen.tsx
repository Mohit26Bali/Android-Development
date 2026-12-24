import { useNavigation } from "@react-navigation/native";
import { useEffect, useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";

import { Field } from "../components/common/Field";
import { RouteCard } from "../components/common/RouteCard";
import { EmptyState, ErrorState, SkeletonRows } from "../components/common/States";
import { Txt } from "../components/common/Txt";
import { useRoutes } from "../hooks/queries";
import { usePullToRefresh } from "../hooks/usePullToRefresh";
import { messageOf } from "../services/ApiError";
import { useCommute } from "../state/commuteStore";
import { space } from "../theme/tokens";

export function RoutesScreen() {
  const navigation = useNavigation();
  const commute = useCommute((s) => s.commute);
  const [text, setText] = useState("");
  const search = useSettled(text.trim());
  const { data, error, isError, refetch } = useRoutes(search);
  const pull = usePullToRefresh(refetch);

  return (
    <FlatList
      // Without a connection we do not know about alerts, so none are claimed
      data={isError ? data?.map((r) => ({ ...r, currentAlerts: 0 })) : data}
      keyExtractor={(r) => String(r.id)}
      renderItem={({ item, index }) => <RouteCard route={item} index={index} myStopId={commute?.routeId === item.id ? commute.stopId : undefined} onPress={() => navigation.navigate("RouteDetails", { routeId: item.id })} />}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingHorizontal: space.screen, paddingBottom: space.xl, gap: space.m }}
      refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={pull.refresh} />}
      ListHeaderComponent={
        <View style={{ paddingVertical: space.s, gap: space.s }}>
          <Field label="Find a route, place or stop" value={text} onChangeText={setText} placeholder="Dadar" autoCorrect={false} returnKeyType="search" clearButtonMode="while-editing" />
          {isError && data ? <Txt variant="small" tone="ageing">No connection. This is the saved list.</Txt> : null}
        </View>
      }
      ListEmptyComponent={
        data ? (
          <EmptyState icon="routes" title="No route found" text={`Nothing matches "${search}". Try a stop name such as Dadar.`} />
        ) : isError ? (
          <ErrorState message={messageOf(error)} onRetry={() => void refetch()} />
        ) : (
          <SkeletonRows />
        )
      }
    />
  );
}

/** Waits until typing pauses, so the server is not asked for every letter. */
function useSettled(value: string): string {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), 250);
    return () => clearTimeout(timer);
  }, [value]);
  return settled;
}
