import type { Booked, Category, NewPickup, Pickup, PickupDetails, Status, Summary, WeighIn } from "../models/pickup";
import { request } from "./api";

const signedIn = { auth: "required" } as const;
const anybody = { auth: "optional" } as const;

export const getCategories = () => request<Category[]>("GET", "/waste-categories");
export const testServer = (base: string) => request<Category[]>("GET", "/waste-categories", undefined, { base });

export const getPickups = () => request<Pickup[]>("GET", "/collections", undefined, signedIn);
export const getSummary = () => request<Summary>("GET", "/collections/summary", undefined, anybody);
export const getPickup = (id: number) => request<PickupDetails>("GET", `/collections/${id}`, undefined, anybody);
export const getByReference = (reference: string) => request<PickupDetails>("GET", `/collections/by-reference/${encodeURIComponent(reference)}`);
export const bookPickup = (pickup: NewPickup) => request<Booked>("POST", "/collections", pickup, anybody);

export interface Move {
  status: Status;
  note?: string;
  date?: string;
  /** A guest proves a booking with it. */
  reference?: string;
}
export const movePickup = (id: number, move: Move) => request<PickupDetails>("PATCH", `/collections/${id}/status`, move, anybody);
export const weighPickup = (id: number, weighIn: WeighIn) => request<PickupDetails>("POST", `/collections/${id}/weigh-in`, weighIn, signedIn);
export const missPickup = (id: number, newDate: string, note?: string) => request<PickupDetails>("POST", `/collections/${id}/missed`, { newDate, note }, signedIn);
export const getStops = () => request<Pickup[]>("GET", "/collector/stops", undefined, signedIn);
