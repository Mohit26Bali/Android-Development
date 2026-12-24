import { useIsFocused } from "@react-navigation/native";
import { keepPreviousData, useQueries, useQuery } from "@tanstack/react-query";

import type { Claim } from "../models/claim";
import type { Item, Match } from "../models/item";
import { getClaimByReference, getClaimsOf, getDesk, getMyClaims } from "../services/claims";
import { getBoard, getCategories, getItem, getItemByReference, getLocations, getMyItems, type BoardFilter } from "../services/items";
import { useGuest } from "../state/guestStore";
import { useSession } from "../state/sessionStore";

// The user's id is part of every private key, so nobody ever sees the last person's data.
// Screens that are not in front stop asking the server.
const useMe = () => useSession((s) => s.user?.id);
const LIVE_MS = 15_000;
const HOUR = 60 * 60 * 1000;

export const useCategories = () => useQuery({ queryKey: ["categories"], queryFn: getCategories, staleTime: HOUR });
export const useLocations = () => useQuery({ queryKey: ["locations"], queryFn: getLocations, staleTime: HOUR });

export const useBoard = (filter: BoardFilter) =>
  useQuery({ queryKey: ["board", filter], queryFn: () => getBoard(filter), enabled: useIsFocused(), refetchInterval: LIVE_MS, placeholderData: keepPreviousData });

const itemByReference = (reference: string) => ({ queryKey: ["guestItem", reference], queryFn: () => getItemByReference(reference) });

interface Mine<T> {
  data: T[] | undefined;
  error: Error | null;
  refetch: () => Promise<unknown>;
}

/** What several requests found together. One that fails does not hide the others. */
function together<A, T>(results: { data: A | undefined; error: Error | null; isPending: boolean; refetch: () => Promise<unknown> }[], pick: (a: A) => T): Mine<T> {
  const found = results.flatMap((r) => (r.data ? [pick(r.data)] : []));
  return {
    data: found.length > 0 || results.every((r) => !r.isPending) ? found : undefined,
    error: results.find((r) => r.error)?.error ?? null,
    refetch: () => Promise.all(results.map((r) => r.refetch())),
  };
}

/** Signed in: the posts of this account. Guest: the ones made on this phone. */
export function useMyPosts(): Mine<Item> {
  const me = useMe();
  const live = { enabled: useIsFocused(), refetchInterval: LIVE_MS };
  const references = useGuest((s) => s.items);
  const list = useQuery({ queryKey: ["myItems", me], queryFn: getMyItems, ...live, enabled: me !== undefined && live.enabled });
  const own = useQueries({ queries: (me === undefined ? references : []).map((r) => ({ ...itemByReference(r), ...live })) });
  return me !== undefined ? { data: list.data, error: list.error, refetch: list.refetch } : together(own, (d) => d.item);
}

export function useMyClaims(): Mine<Claim> {
  const me = useMe();
  const live = { enabled: useIsFocused(), refetchInterval: LIVE_MS };
  const references = useGuest((s) => s.claims);
  const list = useQuery({ queryKey: ["myClaims", me], queryFn: getMyClaims, ...live, enabled: me !== undefined && live.enabled });
  const own = useQueries({ queries: (me === undefined ? references : []).map((r) => ({ queryKey: ["guestClaim", r], queryFn: () => getClaimByReference(r), ...live })) });
  return me !== undefined ? { data: list.data, error: list.error, refetch: list.refetch } : together(own, (c) => c);
}

/** A guest only sees the private part of a post with its reference. */
export function useItem(id: number, reference?: string) {
  const me = useMe();
  return useQuery({
    ...(reference ? itemByReference(reference) : { queryKey: ["item", id, me], queryFn: () => getItem(id) }),
    enabled: useIsFocused(),
    refetchInterval: LIVE_MS,
  });
}

/** Found things that look like something this person lost, without what they already claimed. */
export function useMyMatches(): { lost: Item; match: Match }[] {
  const me = useMe();
  const live = { enabled: useIsFocused(), refetchInterval: LIVE_MS };
  const claimed = useMyClaims().data?.map((c) => c.item.id) ?? [];
  const lost = useMyPosts().data?.filter((i) => i.reportType === "LOST" && i.status === "OPEN") ?? [];
  const results = useQueries({
    queries: lost.map((i) => (me === undefined ? { ...itemByReference(i.details!.reference!), ...live } : { queryKey: ["item", i.id, me], queryFn: () => getItem(i.id), ...live })),
  });
  return results.flatMap((r, n) => (r.data?.matches ?? []).filter((m) => !claimed.includes(m.item.id)).map((match) => ({ lost: lost[n]!, match })));
}

export function useDesk() {
  const me = useMe();
  return useQuery({ queryKey: ["desk", me], queryFn: getDesk, enabled: useIsFocused(), refetchInterval: LIVE_MS });
}

export function useClaimsOf(itemId: number, enabled = true) {
  const me = useMe();
  return useQuery({ queryKey: ["claimsOf", itemId, me], queryFn: () => getClaimsOf(itemId), enabled: useIsFocused() && enabled, refetchInterval: LIVE_MS });
}
