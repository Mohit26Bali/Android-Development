/**
 * adminSlots.ts: words for the administrator's slot view.
 *
 * Layer:   util (pure functions)
 * Uses:    models/admin
 * Used by: AdminSlotsScreen (the summary line), AdminSlotRow (the state word)
 * Why:     "10 free, 3 booked, 1 blocked" tells the administrator at a glance whether a day is in good shape, and an
 *          empty day ("no slots") is the one that needs action. Every state is a WORD, never only a colour.
 */
import { AdminSlot, SlotState } from "../models/admin";

const WORDS: Record<SlotState, string> = { FREE: "Free", BOOKED: "Booked", BLOCKED: "Blocked", CLOSED: "Closed", PAST: "Past" };

export const slotStateWord = (state: SlotState): string => WORDS[state];

/** "10 free, 3 booked, 1 blocked" (only the states that occur), or "No slots on this day". */
export function slotSummary(slots: AdminSlot[]): string {
  if (slots.length === 0) return "No slots on this day";
  const order: SlotState[] = ["FREE", "BOOKED", "BLOCKED", "CLOSED", "PAST"];
  return order
    .map((state) => ({ state, count: slots.filter((s) => s.state === state).length }))
    .filter((part) => part.count > 0)
    .map((part) => `${part.count} ${WORDS[part.state].toLowerCase()}`)
    .join(", ");
}
