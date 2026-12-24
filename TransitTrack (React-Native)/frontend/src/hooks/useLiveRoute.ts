import { useIsFocused } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";

import type { RouteLive } from "../models/live";
import { getRouteLive } from "../services/transit";
import { plannedArrivals } from "../utils/timetable";
import { useRoute, useRouteStops } from "./queries";
import { useNow } from "./useNow";

export const POLL_MS = 3000;
const TOO_OLD_MS = 12_000;

/**
 * One route's live state, refreshed every 3 seconds.
 * If the server cannot be reached, everything live is taken away at once and replaced by the saved timetable:
 * the app must never keep showing an old "4 min" as if it were true.
 */
export function useLiveRoute(routeId: number) {
  const now = useNow(POLL_MS);
  const route = useRoute(routeId);
  const stops = useRouteStops(routeId);
  const query = useQuery({
    queryKey: ["live", routeId],
    queryFn: () => getRouteLive(routeId),
    enabled: useIsFocused(),
    refetchInterval: POLL_MS,
    staleTime: 0,
    retry: false,
  });

  const tooOld = !!query.data && now - query.dataUpdatedAt > TOO_OLD_MS;
  const useTimetable = query.isError || tooOld;
  const saved: RouteLive | undefined =
    useTimetable && route.data && stops.data
      ? {
          routeId, routeTime: "", totalMetres: 0, vehicles: [], alerts: [], crowd: null, simulated: false, simulation: null,
          arrivals: plannedArrivals(stops.data, route.data.departures, now),
        }
      : undefined;
  return {
    route, stops,
    live: useTimetable ? saved : query.data,
    /** Show the "no connection" banner. Not while a returning screen is just refreshing. */
    offline: query.isError || (tooOld && !query.isFetching),
    error: query.error,
    refetch: query.refetch,
  };
}
