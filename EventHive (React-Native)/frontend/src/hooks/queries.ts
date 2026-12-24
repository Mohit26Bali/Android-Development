import { useIsFocused } from "@react-navigation/native";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { getEvent, getEvents, getHosting, getPeople, type EventFilter } from "../services/events";
import { getMyRegistrations } from "../services/registrations";
import { useSession } from "../state/sessionStore";

// The user's id is part of every key, so nobody ever sees the last person's data.
// Screens that are not in front stop asking the server.
const useMe = () => useSession((s) => s.user?.id);
const LIVE_MS = 15_000;

export const useEvents = (filter: EventFilter) =>
  useQuery({ queryKey: ["events", useMe(), filter], queryFn: () => getEvents(filter), enabled: useIsFocused(), refetchInterval: LIVE_MS, placeholderData: keepPreviousData });

export const useEvent = (id: number) => useQuery({ queryKey: ["event", useMe(), id], queryFn: () => getEvent(id), enabled: useIsFocused(), refetchInterval: LIVE_MS });

export const useMyRegistrations = () => useQuery({ queryKey: ["mine", useMe()], queryFn: getMyRegistrations, enabled: useIsFocused(), refetchInterval: LIVE_MS });

export const useHosting = () => useQuery({ queryKey: ["hosting", useMe()], queryFn: getHosting, enabled: useIsFocused(), refetchInterval: LIVE_MS });

export const usePeople = (id: number) => useQuery({ queryKey: ["people", useMe(), id], queryFn: () => getPeople(id), enabled: useIsFocused(), refetchInterval: LIVE_MS });
