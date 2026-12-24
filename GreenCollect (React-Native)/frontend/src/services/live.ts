import type { Live, Place } from "../models/live";
import { request } from "./api";

const signedIn = { auth: "required" } as const;

export const sendPosition = (roundKey: string, { latitude, longitude }: Place) => request<void>("PUT", "/collector/position", { roundKey, latitude, longitude }, signedIn);
export const endRound = (roundKey: string) => request<void>("DELETE", `/collector/position?roundKey=${encodeURIComponent(roundKey)}`, undefined, signedIn);
export const getLive = (id: number) => request<Live>("GET", `/collections/${id}/live`, undefined, signedIn);
export const getLiveByReference = (reference: string) => request<Live>("GET", `/collections/by-reference/${encodeURIComponent(reference)}/live`);
