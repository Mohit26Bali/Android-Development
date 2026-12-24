import { messageOf } from "../../services/ApiError";
import { Screen } from "./Screen";
import { ErrorState, SkeletonRows } from "./States";

/** What a screen shows before it has anything: grey rows, or what went wrong. */
export function Loading({ query }: { query: { error: Error | null; refetch: () => Promise<unknown> } }) {
  return query.error ? <ErrorState message={messageOf(query.error)} onRetry={() => void query.refetch()} /> : <Screen><SkeletonRows /></Screen>;
}
