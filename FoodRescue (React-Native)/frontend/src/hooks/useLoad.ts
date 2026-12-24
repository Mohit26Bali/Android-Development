// Loads data for a screen and keeps it up to date.
//
//   const load = useCallback(() => getDonations(category), [category]);
//   const { data, loading, refreshing, error, refresh, retry } = useLoad(load);
//
//   if (loading) return <LoadingView />;
//   if (error && !data) return <ErrorView message={error} onRetry={retry} />;
//   ... show `data`; give the list refreshing={refreshing} onRefresh={refresh}
//
// IMPORTANT: wrap the loader in useCallback with the values it uses (like `category`).
// When the loader changes, the screen starts again from scratch.
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";

import { LoadController, LoadState } from "./loadController";

export function useLoad<T>(loader: () => Promise<T>): LoadState<T> & { refresh: () => void; retry: () => void } {
  const controller = useMemo(() => new LoadController<T>(), []);
  const state = useSyncExternalStore(controller.subscribe, controller.getState);

  // Load when the screen opens and whenever the loader changes (different filter...)
  useEffect(() => {
    controller.start(loader);
  }, [controller, loader]);

  // Stop listening when the screen closes
  useEffect(() => controller.dispose, [controller]);

  // Quiet reload each time the screen comes back into view
  useFocusEffect(
    useCallback(() => {
      controller.onFocus();
    }, [controller])
  );

  return { ...state, refresh: controller.refresh, retry: controller.retry };
}
