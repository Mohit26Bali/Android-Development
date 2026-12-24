import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { QueryClient, type Query } from "@tanstack/react-query";

import { NETWORK_VERSION } from "../state/storage";

const WEEK = 7 * 24 * 60 * 60 * 1000;

export const queryClient = new QueryClient({
  defaultOptions: {
    // "always": try even without internet, because the server may be on the local network
    queries: { networkMode: "always", retry: 1, staleTime: 30_000, gcTime: WEEK },
    mutations: { networkMode: "always" },
  },
});

export const persister = createAsyncStoragePersister({ storage: AsyncStorage, key: "timetable" });

// Only the timetable is kept for offline use. Live times are never saved: an old "4 min" would be a lie.
const KEPT = new Set(["routes", "route", "routeStops", "map"]);

export const persistOptions = {
  persister,
  maxAge: WEEK,
  buster: `network-${NETWORK_VERSION}`,
  dehydrateOptions: {
    shouldDehydrateQuery: (query: Query) => query.state.status === "success" && KEPT.has(String(query.queryKey[0])),
  },
};
