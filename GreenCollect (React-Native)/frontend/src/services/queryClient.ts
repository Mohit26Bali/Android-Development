import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { QueryClient, type Query } from "@tanstack/react-query";

import { useSession } from "../state/sessionStore";

const WEEK = 7 * 24 * 60 * 60 * 1000;

export const queryClient = new QueryClient({
  defaultOptions: {
    // "always": try even without internet, because the server may be on the local network
    queries: { networkMode: "always", retry: 1, staleTime: 10_000, gcTime: WEEK },
    mutations: { networkMode: "always" },
  },
});

// What a collector needs in a basement without signal, and what a resident wants to look up
const KEPT = new Set(["categories", "stops", "pickups", "days"]);

export const persistOptions = {
  persister: createAsyncStoragePersister({ storage: AsyncStorage, key: "saved" }),
  maxAge: WEEK,
  dehydrateOptions: {
    shouldDehydrateQuery: (query: Query) => query.state.status === "success" && KEPT.has(String(query.queryKey[0])),
  },
};

// Signed out: addresses must not stay behind on the phone
useSession.subscribe((now, before) => {
  if (before.token && !now.token) queryClient.clear();
});
