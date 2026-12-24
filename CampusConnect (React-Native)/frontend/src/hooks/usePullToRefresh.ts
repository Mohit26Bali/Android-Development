import { useState } from "react";

/** Shows the pull-down spinner only when the person pulled, not on every quiet background refresh. */
export function usePullToRefresh(run?: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);
  const refresh = async () => {
    setRefreshing(true);
    try {
      await run?.();
    } finally {
      setRefreshing(false);
    }
  };
  return { refreshing, refresh };
}
