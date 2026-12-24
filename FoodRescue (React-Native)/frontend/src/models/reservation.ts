// Reservation model. It matches the backend's ReservationResponse.
import { Donation } from "./donation";

export type ReservationStatus = "RESERVED" | "COMPLETED" | "CANCELLED";

export interface Reservation {
  id: number;
  reference: string; // short code to quote at pickup, e.g. "FR-000042"
  status: ReservationStatus;
  reservedAt: string;
  pickupNote: string | null;
  pickupInstructions: string; // ready-made sentence built by the backend
  organisationId: number;
  donation: Donation; // the full donation is included, so one call fills the whole screen
}
