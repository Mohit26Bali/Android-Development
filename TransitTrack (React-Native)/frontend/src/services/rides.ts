import type { Fix, Ride } from "../models/ride";
import { request } from "./api";

export const startRide = (routeId: number, untilStopId: number, simulated: boolean) =>
  request<Ride>("POST", "/rides", { routeId, untilStopId, simulated }, { auth: "required" });

export const sendPosition = (rideId: number, fix: Fix) =>
  request<Ride>("POST", `/rides/${rideId}/position`, {
    latitude: fix.latitude,
    longitude: fix.longitude,
    accuracy: fix.accuracy,
    secondsAgo: Math.min(600, Math.max(0, Math.round((Date.now() - fix.time) / 1000))),
  }, { auth: "required" });

export const stopRide = (rideId: number) => request<Ride>("DELETE", `/rides/${rideId}`, undefined, { auth: "required" });
