import { View } from "react-native";

import { useRoutes, useRouteStops } from "../../hooks/queries";
import { messageOf } from "../../services/ApiError";
import { space } from "../../theme/tokens";
import { ChoiceRow } from "../common/ChoiceRow";
import { FieldError } from "../common/Field";
import { RouteTiles } from "../common/RouteTiles";
import { Section } from "../common/Section";
import { ErrorState, SkeletonRows } from "../common/States";
import { Txt } from "../common/Txt";

interface Props {
  routeId: number | undefined;
  stopId: number | undefined;
  onRoute: (id: number) => void;
  onStop: (id: number) => void;
  errors: Record<string, string>;
}

/** Choose a route, then one of its stops. Only stops on that route are offered. */
export function StopChoice({ routeId, stopId, onRoute, onStop, errors }: Props) {
  const routes = useRoutes();
  const stops = useRouteStops(routeId);
  const route = routes.data?.find((r) => r.id === routeId);
  if (routes.isError && !routes.data) {
    return <ErrorState message={messageOf(routes.error)} onRetry={() => void routes.refetch()} />;
  }
  return (
    <View style={{ gap: space.xl }}>
      <Section title="Which route?">
        {errors.routeId ? <FieldError>{errors.routeId}</FieldError> : null}
        <View style={{ paddingVertical: space.s }}>
          {routes.data ? <RouteTiles routes={routes.data} selectedId={routeId} onSelect={onRoute} /> : <SkeletonRows count={1} />}
        </View>
        {route ? <Txt variant="small" tone="muted">{route.displayName}</Txt> : null}
      </Section>
      {routeId !== undefined ? (
        <Section title="Which stop?">
          {errors.stopId ? <FieldError>{errors.stopId}</FieldError> : null}
          {stops.data ? (
            stops.data.map((x) => <ChoiceRow key={x.stopId} title={x.name} detail={x.area} selected={x.stopId === stopId} onPress={() => onStop(x.stopId)} />)
          ) : stops.isError ? (
            <ErrorState message={messageOf(stops.error)} onRetry={() => void stops.refetch()} />
          ) : (
            <SkeletonRows />
          )}
        </Section>
      ) : null}
    </View>
  );
}
