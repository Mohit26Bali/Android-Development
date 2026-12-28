/**
 * useAsyncData.ts: loads something once and keeps the loading, error and refresh states.
 *
 * Layer:   hook (generic: knows nothing about facilities or bookings)
 * Uses:    services/ApiError (to turn any failure into a readable sentence)
 * Used by: useFacilities, useFacility, useProfile, and later the bookings hooks
 * Why:     every list or detail screen needs the same four states: loading, showing data, empty or failed with
 *          "Try again", and pull-to-refresh. Writing it once keeps every screen consistent. An answer that arrives
 *          after a newer request was made is ignored, so a slow old answer never overwrites a fresh one.
 */
import { DependencyList, useCallback, useEffect, useRef, useState } from "react";

import { errorMessage } from "../services/ApiError";

export function useAsyncData<T>(load: () => Promise<T>, deps: DependencyList) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true); // first load, or a full reload: show the skeleton
  const [refreshing, setRefreshing] = useState(false); // pull-to-refresh: keep showing the old data meanwhile
  const [error, setError] = useState<string | null>(null);
  const newest = useRef(0); // the number of the latest request

  const run = useCallback(
    async (mode: "reload" | "refresh") => {
      const mine = ++newest.current;
      if (mode === "reload") setLoading(true);
      else setRefreshing(true);
      setError(null);
      try {
        const result = await load();
        if (mine === newest.current) setData(result);
      } catch (e) {
        if (mine === newest.current) setError(errorMessage(e));
      } finally {
        if (mine === newest.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    deps,
  );

  useEffect(() => {
    void run("reload");
    return () => {
      newest.current++; // ignore anything still on its way when the screen closes
    };
  }, [run]);

  // These two MUST keep the same identity from one render to the next (they only change when `deps` change). Screens hand them to
  // useFocusEffect / useEffect; if they were new functions every render, that effect would run again after every render, reload,
  // render again, and loop forever ("Maximum update depth exceeded").
  const reload = useCallback(() => run("reload"), [run]);
  const refresh = useCallback(() => run("refresh"), [run]);

  return { data, loading, refreshing, error, reload, refresh };
}
