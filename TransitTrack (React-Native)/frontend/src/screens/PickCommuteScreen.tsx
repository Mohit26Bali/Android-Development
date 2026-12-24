import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { View } from "react-native";

import { RouteTiles } from "../components/common/RouteTiles";
import { Screen } from "../components/common/Screen";
import { ErrorState, SkeletonRows } from "../components/common/States";
import { Txt } from "../components/common/Txt";
import { NearbyChoice } from "../components/map/NearbyChoice";
import { TheLine } from "../components/line/TheLine";
import { useRoutes, useRouteStops } from "../hooks/queries";
import { messageOf } from "../services/ApiError";
import { useCommute, type Commute } from "../state/commuteStore";
import { space } from "../theme/tokens";

/** Pick a route, then tap your stop on its line. That finishes the job, so there is no Save button. */
export function PickCommuteScreen() {
  const navigation = useNavigation();
  const { commute, save } = useCommute();
  const [chosen, setChosen] = useState(commute?.routeId);
  const routes = useRoutes();
  const routeId = chosen ?? routes.data?.[1]?.id ?? routes.data?.[0]?.id;
  const stops = useRouteStops(routeId);
  const route = routes.data?.find((r) => r.id === routeId);
  const error = routes.error ?? stops.error;

  if (!routes.data || !route || !stops.data) {
    return error ? <ErrorState message={messageOf(error)} onRetry={() => { void routes.refetch(); void stops.refetch(); }} /> : <Screen><SkeletonRows /></Screen>;
  }
  const choose = (next: Commute) => {
    save(next);
    navigation.goBack();
  };
  return (
    <Screen>
      <NearbyChoice onChoose={choose} />
      <RouteTiles routes={routes.data} selectedId={routeId} onSelect={setChosen} />
      <View>
        <Txt variant="title">{route.destination}</Txt>
        <Txt tone="muted">from {route.origin}. {route.serviceLabel}.</Txt>
        <Txt variant="strong" style={{ paddingVertical: space.m }}>Tap the stop where you get on</Txt>
        <TheLine
          stops={stops.data}
          live={undefined}
          color={route.color}
          selectedStopId={commute?.routeId === routeId ? commute?.stopId : undefined}
          onSelect={(stopId) => choose({ routeId: route.id, stopId })}
        />
      </View>
    </Screen>
  );
}
