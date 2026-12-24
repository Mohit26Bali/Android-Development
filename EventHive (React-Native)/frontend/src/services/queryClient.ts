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

// What is still useful without a connection. An organiser's list of people is not kept: it holds their contacts
const KEPT = new Set(["events", "event", "mine", "hosting"]);

export const persistOptions = {
  persister: createAsyncStoragePersister({ storage: AsyncStorage, key: "saved" }),
  maxAge: WEEK,
  dehydrateOptions: {
    shouldDehydrateQuery: (query: Query) => query.state.status === "success" && KEPT.has(String(query.queryKey[0])),
  },
};

// Signed out: names and phone numbers must not stay behind on the phone
useSession.subscribe((now, before) => {
  if (before.token && !now.token) queryClient.clear();
});
