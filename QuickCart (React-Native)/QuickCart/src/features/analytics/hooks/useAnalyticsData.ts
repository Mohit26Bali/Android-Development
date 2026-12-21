import { useCallback, useRef, useState } from "react";

import { useFocusEffect } from "expo-router";

import { SessionExpiredError } from "../../../services/api";
import { endSession } from "../../../services/session";

// Loads the data for ONE chart and keeps track of how the loading is going.
//
//   const { data, loading, error, reload } = useAnalyticsData(loader);
//
// - `loader` is a function that fetches the data, e.g. getMonthlySpending.
//   It must not change on every render. A function from analyticsService can
//   be passed as it is. If it needs a value (like the period), wrap it in
//   useCallback and list that value:
//     const loader = useCallback(() => getCustomerOrderTrend(period), [period]);
// - It loads when the screen comes into view, and again whenever `loader`
//   changes (for example when the user picks another period).
// - While reloading, the old data stays in `data`, so the chart does not
//   flash empty between two periods. `loading` tells the screen to show a
//   small spinner.
// - If the login has ended, it sends the user to the Login screen.
export function useAnalyticsData<T>(loader: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Counts the requests. Only the newest one may change the screen, so a slow
  // old answer (say, Daily) cannot replace a newer one (Weekly).
  const latestRequest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++latestRequest.current;

    try {
      setLoading(true);
      setError(null);

      const result = await loader();
      if (request === latestRequest.current) {
        setData(result);
      }
    } catch (err) {
      if (request !== latestRequest.current) return;

      if (err instanceof SessionExpiredError) {
        await endSession();
        return;
      }

      setError(
        err instanceof Error ? err.message : "Unable to load analytics.",
      );
    } finally {
      if (request === latestRequest.current) {
        setLoading(false);
      }
    }
  }, [loader]);

  // Load each time the screen comes into view, so a new order shows up in
  // the charts without restarting the app
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  return { data, loading, error, reload };
}
