import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { IconButton } from "../components/common/IconButton";
import { RouteTiles } from "../components/common/RouteTiles";
import { ErrorState, Skeleton } from "../components/common/States";
import { Txt } from "../components/common/Txt";
import { SimulatedTag } from "../components/demo/SimulatedTag";
import { NearbyCard } from "../components/map/NearbyCard";
import { NetworkMap } from "../components/map/NetworkMap";
import { StopCard } from "../components/map/StopCard";
import { useLiveBuses, useNetworkMap, useRoutes } from "../hooks/queries";
import { useNearby } from "../hooks/useNearby";
import { useNow } from "../hooks/useNow";
import type { TabParams } from "../navigation/types";
import { messageOf } from "../services/ApiError";
import { radius, space } from "../theme/tokens";
import { createStyles } from "../theme/useTheme";

const TOO_OLD_MS = 12_000;

export function MapScreen({ route: { params }, navigation }: BottomTabScreenProps<TabParams, "Map">) {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const now = useNow(3000);
  const network = useNetworkMap();
  const routes = useRoutes();
  const live = useLiveBuses();
  const [routeId, setRouteId] = useState(params?.routeId);
  const [stopId, setStopId] = useState<number>();
  const { me, busy, problem, find, clear } = useNearby();

  // Opened from a route: show that one
  useEffect(() => {
    if (params?.routeId !== undefined) {
      setRouteId(params.routeId);
      setStopId(undefined);
      navigation.setParams({ routeId: undefined });
    }
  }, [params?.routeId, navigation]);

  if (!network.data) {
    return (
      <View style={{ paddingTop: insets.top + space.l, paddingHorizontal: space.screen }}>
        {network.error ? <ErrorState message={messageOf(network.error)} onRetry={() => void network.refetch()} /> : <Skeleton height={420} />}
      </View>
    );
  }
  // An old position would be a lie, so without fresh data there are no buses on the map
  const fresh = !live.isError && now - live.dataUpdatedAt < TOO_OLD_MS;
  const buses = fresh ? (live.data ?? []) : [];
  const shown = buses.filter((b) => routeId === undefined || b.routeId === routeId);
  const stop = network.data.stops.find((x) => x.id === stopId);
  const count = shown.reduce((n, b) => n + b.vehicles.length, 0);
  const status = live.isError ? "No connection. Buses are hidden." : count === 0 ? "No bus can be seen right now" : count === 1 ? "1 bus on the map" : `${count} buses on the map`;

  return (
    <View style={s.screen}>
      <NetworkMap data={network.data} buses={buses} routeId={routeId} stopId={stopId} onStop={setStopId} me={me} />

      <View style={[s.top, { paddingTop: insets.top + space.s }]} pointerEvents="box-none">
        {routes.data ? (
          <RouteTiles
            routes={routes.data}
            selectedId={routeId}
            onSelect={(id) => {
              setRouteId(id === routeId ? undefined : id);
              setStopId(undefined);
            }}
          />
        ) : null}
        <View style={s.status}>
          <Txt variant="label" accessibilityLiveRegion="polite">{busy ? "Finding you…" : (problem ?? status)}</Txt>
          {shown.some((b) => b.vehicles.some((v) => v.simulated)) ? <SimulatedTag /> : null}
        </View>
      </View>

      <View style={s.bottom} pointerEvents="box-none">
        <View style={s.me}>
          <IconButton
            icon={me ? "crosshairs-gps" : "crosshairs"}
            label="Stops near me"
            onPress={() => {
              if (busy) return;
              setRouteId(undefined);
              setStopId(undefined);
              void find();
            }}
          />
        </View>
        {stop ? (
          <ScrollView style={s.card} contentContainerStyle={{ padding: space.xs }}>
            <StopCard stop={stop} onClose={() => setStopId(undefined)} />
          </ScrollView>
        ) : me ? (
          <ScrollView style={s.card} contentContainerStyle={{ padding: space.xs }}>
            <NearbyCard data={network.data} me={me} onStop={setStopId} onClose={clear} />
          </ScrollView>
        ) : null}
        <Txt style={s.credit}>Route lines © OpenStreetMap contributors</Txt>
      </View>
    </View>
  );
}

const useStyles = createStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.background },
  top: { position: "absolute", top: 0, left: 0, right: 0, paddingHorizontal: space.l, gap: space.s },
  status: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: space.s, backgroundColor: c.background, borderRadius: radius.control, paddingHorizontal: space.m, paddingVertical: space.s },
  bottom: { position: "absolute", bottom: space.s, left: 0, right: 0, paddingHorizontal: space.m, gap: space.s },
  me: { alignSelf: "flex-end", backgroundColor: c.background, borderRadius: 24 },
  card: { maxHeight: 340 },
  credit: { fontSize: 11, lineHeight: 14, alignSelf: "flex-start", backgroundColor: c.background + "CC", paddingHorizontal: 4 },
}));
