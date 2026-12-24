import type { Pickup, Status } from "../../models/pickup";
import { dateInText, shortDate, today } from "../../utils/date";
import type { IconName } from "../common/Icon";

export const statusWord: Record<Status, string> = { REQUESTED: "Requested", SCHEDULED: "Scheduled", COLLECTED: "Collected", CANCELLED: "Cancelled" };
export const statusIcon: Record<Status, IconName> = { REQUESTED: "clock-outline", SCHEDULED: "calendar-check", COLLECTED: "check-circle", CANCELLED: "close-circle-outline" };

/** What the status means for the person waiting, in one line. */
export function whenText(p: Pickup): string {
  switch (p.status) {
    case "REQUESTED":
      return p.onPickupDay ? `Place held for ${dateInText(p.preferredDate)}` : `Asked for ${dateInText(p.preferredDate)}`;
    case "SCHEDULED":
      return p.scheduledDate! < today() ? `Was planned for ${shortDate(p.scheduledDate!)}` : `Coming ${dateInText(p.scheduledDate!)}`;
    case "COLLECTED":
      return p.collectedAt ? `Collected ${shortDate(p.scheduledDate ?? p.preferredDate)}` : "Collected";
    default:
      return "Cancelled";
  }
}
