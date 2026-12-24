import type { Collector, MonthReport, PickupDay, Society } from "../models/society";
import { request } from "./api";

const signedIn = { auth: "required" } as const;

export const getSocieties = () => request<Society[]>("GET", "/societies");
export const getPickupDays = () => request<PickupDay[]>("GET", "/pickup-days", undefined, signedIn);
export const addPickupDay = (day: { date: string; collectorId: number; capacity: number }) => request<PickupDay>("POST", "/pickup-days", day, signedIn);
export const removePickupDay = (id: number) => request<void>("DELETE", `/pickup-days/${id}`, undefined, signedIn);
export const confirmDay = (id: number) => request<{ confirmed: number }>("POST", `/pickup-days/${id}/schedule`, undefined, signedIn);
export const getCollectors = () => request<Collector[]>("GET", "/collectors", undefined, signedIn);
export const getReport = (month: string) => request<MonthReport>("GET", `/society/report?month=${month}`, undefined, signedIn);
