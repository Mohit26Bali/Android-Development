import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { getRoute, getRouteStops } from "../services/transit";
import { useNetworkMap, useRoutes } from "./queries";

const DAY = 24 * 60 * 60 * 1000;

/** Fetches every route's stops once a day, so the whole timetable works offline, not just the routes already opened. */
export function useSavedTimetable() {
  const client = useQueryClient();
  const { data: routes } = useRoutes();
  useNetworkMap();
  useEffect(() => {
    for (const { id } of routes ?? []) {
      void client.prefetchQuery({ queryKey: ["routeStops", id], queryFn: () => getRouteStops(id), staleTime: DAY });
      void client.prefetchQuery({ queryKey: ["route", id], queryFn: () => getRoute(id), staleTime: DAY });
    }
  }, [routes, client]);
}
