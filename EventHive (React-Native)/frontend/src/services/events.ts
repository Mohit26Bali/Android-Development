import type { CategoryCode, EventInfo, NewEvent } from "../models/event";
import type { Person } from "../models/registration";
import { request } from "./api";

export interface EventFilter {
  category: CategoryCode | null;
  search: string;
}

const required = { auth: "required" } as const;

export function getEvents({ category, search }: EventFilter) {
  const query = [category ? `category=${category}` : "", search ? `search=${encodeURIComponent(search)}` : ""].filter(Boolean).join("&");
  return request<EventInfo[]>("GET", `/events${query ? `?${query}` : ""}`, undefined, { auth: "optional" });
}
export const getEvent = (id: number) => request<EventInfo>("GET", `/events/${id}`, undefined, { auth: "optional" });

export const getHosting = () => request<EventInfo[]>("GET", "/events/hosting", undefined, required);
export const getPeople = (id: number) => request<Person[]>("GET", `/events/${id}/registrations`, undefined, required);
export const createEvent = (event: NewEvent) => request<EventInfo>("POST", "/events", event, required);
export const changeEvent = (id: number, event: NewEvent) => request<EventInfo>("PUT", `/events/${id}`, event, required);
export const callOffEvent = (id: number) => request<EventInfo>("PATCH", `/events/${id}/cancel`, undefined, required);

/** Does an EventHive server answer at this address? */
export const testServer = (base: string) => request<EventInfo[]>("GET", "/events", undefined, { base, timeout: 4000 });
