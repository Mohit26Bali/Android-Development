import type { RouteLive } from "../models/live";
import { request } from "./api";

const bus = (routeId: number) => `/demo/routes/${routeId}/bus`;

export const demo = {
  start: (routeId: number) => request<RouteLive>("POST", bus(routeId), { speed: 15 }),
  loseSignal: (routeId: number) => request<RouteLive>("POST", `${bus(routeId)}/lose-signal`),
  restoreSignal: (routeId: number) => request<RouteLive>("POST", `${bus(routeId)}/restore-signal`),
  stop: (routeId: number) => request<RouteLive>("DELETE", bus(routeId)),
};
export type DemoAction = keyof typeof demo;
