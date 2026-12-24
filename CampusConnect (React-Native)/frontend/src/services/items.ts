import type { Category, CategoryCode, Item, ItemDetails, Location, Match, NewReport, Reported, ReportType } from "../models/item";
import { request } from "./api";
import { serverUrl } from "./config";

const signedIn = { auth: "required" } as const;
const anybody = { auth: "optional" } as const;

function query(values: Record<string, string | number | undefined>) {
  const parts = Object.entries(values).filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => `${k}=${encodeURIComponent(v!)}`);
  return parts.length > 0 ? `?${parts.join("&")}` : "";
}

export const getCategories = () => request<Category[]>("GET", "/categories");
export const testServer = (base: string) => request<Category[]>("GET", "/categories", undefined, { base });
export const getLocations = () => request<Location[]>("GET", "/locations");

export interface BoardFilter {
  type?: ReportType;
  status?: "OPEN" | "RETURNED";
  category?: CategoryCode;
  search?: string;
}
export const getBoard = (filter: BoardFilter) => request<Item[]>("GET", `/items${query({ ...filter })}`);
export const getItem = (id: number) => request<ItemDetails>("GET", `/items/${id}`, undefined, anybody);
export const getItemByReference = (reference: string) => request<ItemDetails>("GET", `/items/by-reference/${encodeURIComponent(reference)}`);
export const getMyItems = () => request<Item[]>("GET", "/items/mine", undefined, signedIn);

export interface Draft {
  type: ReportType;
  category: CategoryCode;
  locationId: number;
  eventDate: string;
  itemName?: string;
  description?: string;
}
export const getDraftMatches = (draft: Draft) => request<Match[]>("GET", `/items/matches${query({ ...draft })}`);

export const report = (item: NewReport) => request<Reported>("POST", "/items", item, anybody);
export const closeItem = (id: number, reference?: string) => request<ItemDetails>("POST", `/items/${id}/close${query({ reference })}`, undefined, anybody);
export const receiveItem = (id: number) => request<ItemDetails>("POST", `/desk/items/${id}/received`, undefined, signedIn);

export const sendPhoto = (id: number, jpeg: Uint8Array, reference?: string) =>
  request<void>("PUT", `/items/${id}/photo${query({ reference })}`, jpeg, { ...anybody, timeout: 45_000 });
export const photoUrl = (id: number) => `${serverUrl()}/api/items/${id}/photo`;
