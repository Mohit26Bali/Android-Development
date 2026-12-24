import { useIsFocused } from "@react-navigation/native";
import { useQueries, useQuery } from "@tanstack/react-query";

import type { Pickup } from "../models/pickup";
import { getByReference, getCategories, getPickup, getPickups, getStops, getSummary } from "../services/pickups";
import { getLive, getLiveByReference } from "../services/live";
import { getCollectors, getPickupDays, getReport, getSocieties } from "../services/society";
import { useGuest } from "../state/guestStore";
import { useSession } from "../state/sessionStore";
import { today } from "../utils/date";

// The user's id is part of every private key, so nobody ever sees the last person's data.
// Screens that are not in front stop asking the server.
const useMe = () => useSession((s) => s.user?.id);
const LIVE_MS = 15_000;

export const useCategories = () => useQuery({ queryKey: ["categories"], queryFn: getCategories, staleTime: 60 * 60 * 1000 });
export const useSocieties = () => useQuery({ queryKey: ["societies"], queryFn: getSocieties });

export function useSummary() {
  const me = useMe();
  return useQuery({ queryKey: ["summary", me], queryFn: getSummary, enabled: useIsFocused(), refetchInterval: LIVE_MS });
}

/** Signed in: the list that belongs to this role. Guest: the bookings made on this phone. */
export function usePickups() {
  const me = useMe();
  const focused = useIsFocused();
  const references = useGuest((s) => s.references);
  const list = useQuery({ queryKey: ["pickups", me], queryFn: getPickups, enabled: me !== undefined && focused, refetchInterval: LIVE_MS });
  const own = useQueries({
    queries: (me === undefined ? references : []).map((reference) => ({
      queryKey: ["guestPickup", reference],
      queryFn: () => getByReference(reference),
      enabled: focused,
      refetchInterval: LIVE_MS,
    })),
  });
  if (me !== undefined) return { data: list.data, error: list.error, refetch: list.refetch as () => Promise<unknown> };
  const found = own.map((q) => q.data?.request).filter((p): p is Pickup => !!p);
  const error = own.find((q) => q.error)?.error ?? null;
  return {
    data: found.length > 0 || own.every((q) => !q.isPending) ? found : undefined,
    error,
    refetch: () => Promise.all(own.map((q) => q.refetch())) as Promise<unknown>,
  };
}

/** A guest only sees the private part of a booking with its reference. */
export function usePickup(id: number, reference: string | undefined) {
  const me = useMe();
  const asGuest = me === undefined && reference !== undefined;
  return useQuery({
    queryKey: asGuest ? ["guestPickup", reference] : ["pickup", id, me],
    queryFn: () => (asGuest ? getByReference(reference) : getPickup(id)),
    refetchInterval: LIVE_MS,
  });
}

/** Follows the collector, on the day itself. Asks more often once the round is on. */
export function useLive(p: Pickup) {
  const user = useSession((s) => s.user);
  const reference = p.details?.reference;
  const mine = user ? user.role === "RESIDENT" : reference !== undefined;
  return useQuery({
    queryKey: ["live", p.id, user?.id],
    queryFn: () => (user ? getLive(p.id) : getLiveByReference(reference!)),
    enabled: useIsFocused() && mine && p.status === "SCHEDULED" && p.scheduledDate! <= today(),
    refetchInterval: ({ state }) => (state.data?.state === "OFF" ? LIVE_MS : 5000),
    staleTime: 0,
  });
}

export function useStops() {
  const me = useMe();
  return useQuery({ queryKey: ["stops", me], queryFn: getStops, enabled: useIsFocused(), refetchInterval: LIVE_MS });
}

export function usePickupDays() {
  const me = useMe();
  return useQuery({ queryKey: ["days", me], queryFn: getPickupDays, enabled: me !== undefined });
}

export const useCollectors = () => useQuery({ queryKey: ["collectors"], queryFn: getCollectors });

export function useReport(month: string) {
  const me = useMe();
  return useQuery({ queryKey: ["report", me, month], queryFn: () => getReport(month) });
}
