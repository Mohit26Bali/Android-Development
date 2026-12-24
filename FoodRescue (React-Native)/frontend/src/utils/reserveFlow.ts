// The reserve call and what to do with each outcome, as plain code so it can be tested without the screen.
import { Reservation } from "../models/reservation";
import { ApiError, errorMessage } from "../services/ApiError";
import { reserveDonation } from "../services/donationService";
import { haptics } from "./haptics";

export interface ReserveOutcome {
  onReserved: (reservation: Reservation) => void;
  onRefused: (message: string) => void; // someone else got it first (409) or it is gone (404)
  onFailed: (message: string) => void; // anything else: no connection, server problem...
}

export async function runReserve(donationId: number, note: string, outcome: ReserveOutcome): Promise<void> {
  try {
    const reservation = await reserveDonation(donationId, note.trim() || undefined);
    haptics.success();
    outcome.onReserved(reservation);
  } catch (e) {
    const message = errorMessage(e);
    if (e instanceof ApiError && (e.status === 409 || e.status === 404)) {
      haptics.warning();
      outcome.onRefused(message);
    } else {
      haptics.error();
      outcome.onFailed(message);
    }
  }
}
