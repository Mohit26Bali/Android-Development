import { useIsFocused } from "@react-navigation/native";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import type { ReportStatus } from "../models/report";
import { getReport, getReports } from "../services/reports";
import { getMyReports } from "../services/account";
import { getLiveBuses, getMap, getRoute, getRoutes, getRouteStops, getStopArrivals } from "../services/transit";

// Screens that are not in front stop asking the server.

export const useRoutes = (search = "") =>
  useQuery({
    queryKey: ["routes", search],
    queryFn: () => getRoutes(search),
    placeholderData: keepPreviousData,
  });

export const useRoute = (id: number | undefined) =>
  useQuery({ queryKey: ["route", id], queryFn: () => getRoute(id!), enabled: id !== undefined });

export const useRouteStops = (id: number | undefined) =>
  useQuery({ queryKey: ["routeStops", id], queryFn: () => getRouteStops(id!), enabled: id !== undefined });

/** Roads and stops of the whole network. Kept for offline use. */
export const useNetworkMap = () => useQuery({ queryKey: ["map"], queryFn: getMap, staleTime: 60 * 60 * 1000 });

export const useLiveBuses = () =>
  useQuery({ queryKey: ["liveBuses"], queryFn: getLiveBuses, enabled: useIsFocused(), refetchInterval: 3000, staleTime: 0, retry: false });

export const useMyReports = () => useQuery({ queryKey: ["myReports"], queryFn: getMyReports, staleTime: 0 });

export const useStopArrivals = (stopId: number) =>
  useQuery({
    queryKey: ["stopArrivals", stopId],
    queryFn: () => getStopArrivals(stopId),
    enabled: useIsFocused(),
    refetchInterval: 10_000,
    staleTime: 0,
    retry: false,
  });

export const useReports = (status: ReportStatus | null) =>
  useQuery({
    queryKey: ["reports", status],
    queryFn: () => getReports(status),
    enabled: useIsFocused(),
    refetchInterval: 15_000,
    staleTime: 0,
    placeholderData: keepPreviousData,
  });

export const useReport = (id: number) =>
  useQuery({ queryKey: ["report", id], queryFn: () => getReport(id), refetchInterval: 15_000, staleTime: 0 });
