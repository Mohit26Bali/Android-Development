import type { IconName } from "../components/common/Icon";
import type { CategoryCode, EventInfo } from "../models/event";
import type { Registration } from "../models/registration";
import { when } from "./date";

export const CATEGORIES: Record<CategoryCode, { label: string; icon: IconName }> = {
  TECHNOLOGY: { label: "Technology", icon: "laptop" },
  CULTURE: { label: "Culture", icon: "drama-masks" },
  SPORTS: { label: "Sports", icon: "whistle-outline" },
  COMMUNITY: { label: "Community", icon: "hand-heart-outline" },
};
export const CATEGORY_CODES = Object.keys(CATEGORIES) as CategoryCode[];

export const isOver = (e: EventInfo) => new Date(e.endTime) <= new Date();
export const hasStarted = (e: EventInfo) => new Date(e.startTime) <= new Date();

/** What the seats come down to, in a few words. */
export function seatsText(e: EventInfo) {
  if (e.status === "CANCELLED") return "Called off";
  if (hasStarted(e)) return isOver(e) ? "Over" : "Going on now";
  if (e.seatsLeft === 0) return e.waiting > 0 ? `Full, ${e.waiting} waiting` : "Full";
  return e.seatsLeft === 1 ? "1 seat left" : `${e.seatsLeft} seats left`;
}

export const placeText = (place: number | null) => (place === 1 ? "You get the next free seat" : `You are number ${place} in line`);

/** For screen readers: everything a row shows. */
export const spoken = (e: EventInfo) => `${e.title}. ${CATEGORIES[e.category].label}. ${when(e)}. ${e.venue}. ${seatsText(e)}`;

/** The other event this person has at the same time, if there is one. */
export const clash = (event: EventInfo, mine: Registration[] | undefined) =>
  mine?.find((r) => r.status !== "CANCELLED" && r.event.status === "OPEN" && r.event.id !== event.id && r.event.startTime < event.endTime && event.startTime < r.event.endTime)?.event;
