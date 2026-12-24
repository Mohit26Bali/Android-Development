import type { Place } from "./live";

export type Status = "REQUESTED" | "SCHEDULED" | "COLLECTED" | "CANCELLED";
export type Unit = "KG" | "BAGS";
export type Repeat = "NONE" | "WEEKLY" | "FORTNIGHTLY" | "MONTHLY";
export type Role = "RESIDENT" | "COLLECTOR" | "MANAGER";

export interface Category {
  id: number;
  code: string;
  name: string;
  description: string;
  examples: string;
  handling: string;
  color: string;
}

export interface PickupItem {
  categoryId: number;
  code: string;
  name: string;
  color: string;
  quantity: number | null;
  /** Kilos from the collector's scale. Null = not weighed. */
  weighedKg: number | null;
}

/** Dates are "2026-12-26"; moments are ISO in UTC. */
export interface Pickup {
  id: number;
  status: Status;
  items: PickupItem[];
  estimatedQuantity: number;
  quantityUnit: Unit;
  preferredDate: string;
  scheduledDate: string | null;
  area: string;
  onPickupDay: boolean;
  repeatEvery: Repeat;
  missedCount: number;
  totalKg: number | null;
  createdAt: string;
  collectedAt: string | null;
  /** What the person asking may do now. The server decides. */
  nextStatuses: Status[];
  /** Null for people who have nothing to do with this pickup. */
  details: {
    reference: string;
    requesterName: string;
    contact: string;
    address: string;
    instructions: string | null;
    societyName: string | null;
    collectorName: string | null;
    /** Null when nobody told us where the address is on the map. */
    place: Place | null;
    itemNotes: { categoryId: number; note: string }[];
  } | null;
}

export interface HistoryItem {
  event: "CREATED" | "MOVED" | "MISSED";
  oldStatus: Status | null;
  newStatus: Status;
  byRole: Role | null;
  note: string | null;
  changedAt: string;
}

export interface PickupDetails {
  request: Pickup;
  history: HistoryItem[];
}

export interface NewPickup {
  requesterName?: string;
  contact?: string;
  address: string;
  area: string;
  preferredDate: string;
  estimatedQuantity: number;
  quantityUnit: Unit;
  instructions?: string;
  items: { categoryId: number; quantity: number }[];
  repeatEvery: Repeat;
  latitude?: number;
  longitude?: number;
  /** Random id, so sending the same booking twice stores it once. */
  clientKey: string;
}

export interface Booked {
  message: string;
  reference: string;
  request: Pickup;
}

export interface WeighIn {
  weights: { categoryId: number; kg: number }[];
  clientKey: string;
}

export interface Summary {
  requested: number;
  scheduled: number;
  collected: number;
  cancelled: number;
}
