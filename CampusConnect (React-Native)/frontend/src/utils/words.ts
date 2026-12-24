import type { Item, Match } from "../models/item";
import { dateInText } from "./date";

export const lostOrFound = (item: Item) => (item.status === "RETURNED" ? "Returned" : item.status === "WITHDRAWN" ? "Taken down" : item.reportType === "LOST" ? "Lost" : "Found");

/** "Library, yesterday" */
export const whereAndWhen = (item: Item) => `${item.location.name}, ${dateInText(item.eventDate)}`;

/** "Both say blue, steel. Same building. One day apart" */
export const why = (match: Match) => match.reasons.join(". ");

/** For screen readers: everything a tile shows. */
export const spoken = (item: Item) => `${lostOrFound(item)}: ${item.itemName}. ${whereAndWhen(item)}`;
