import type { Crowd, CrowdLevel, RouteLive, StopArrival } from "../models/live";
import type { LiveBuses, NetworkMapData } from "../models/map";
import type { Route, RouteStop } from "../models/route";
import { request } from "./api";

export const getRoutes = (search = "") =>
  request<Route[]>("GET", search ? `/routes?q=${encodeURIComponent(search)}` : "/routes");
export const getRoute = (id: number) => request<Route>("GET", `/routes/${id}`);
export const getRouteStops = (id: number) => request<RouteStop[]>("GET", `/routes/${id}/stops`);
export const getRouteLive = (id: number) => request<RouteLive>("GET", `/routes/${id}/live`);
export const getStopArrivals = (stopId: number) => request<StopArrival[]>("GET", `/stops/${stopId}/arrivals`);
export const getMap = () => request<NetworkMapData>("GET", "/map");
export const getLiveBuses = () => request<LiveBuses[]>("GET", "/live");
export const sayCrowd = (routeId: number, level: CrowdLevel, deviceKey: string) =>
  request<Crowd>("POST", `/routes/${routeId}/crowd`, { level, deviceKey });
/** Used by Settings to test an address before saving it. */
export const testServer = (base: string) => request<Route[]>("GET", "/routes", undefined, { base });
