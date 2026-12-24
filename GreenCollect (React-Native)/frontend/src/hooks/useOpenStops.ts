import { useWeighQueue } from "../state/weighStore";
import { useStops } from "./queries";

/** What is left of today's round, in the server's order. A weigh-in that waits on this phone counts as done. */
export function useOpenStops() {
  const { data, error, refetch } = useStops();
  const waiting = useWeighQueue((s) => s.queue);
  return { data, error, refetch, left: data?.filter((p) => p.status === "SCHEDULED" && !waiting.some((q) => q.pickupId === p.id)) };
}
