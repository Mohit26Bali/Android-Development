/**
 * booking.ts: the shapes of slots and reservations (types only, no code).
 *
 * Layer:   model
 * Used by: bookingService, the booking hooks, utils/time and utils/bookings, the booking components and screens
 * Why:     they match the backend's SlotResponse, ReservationResponse and ReserveRequest records. Times arrive as
 *          UTC text such as "2026-12-27T04:30:00Z"; utils/time.ts turns them into the words people read.
 */

/** One bookable time window of a facility (backend: SlotResponse). */
export interface Slot {
  id: number;
  startAt: string;
  endAt: string;
}

/** PENDING_PAYMENT holds the slot while the member pays; EXPIRED means the hold ran out unpaid. */
export type ReservationStatus = "PENDING_PAYMENT" | "CONFIRMED" | "CANCELLED" | "EXPIRED";

/** A booking (backend: ReservationResponse). memberName is only filled for administrators. */
export interface Reservation {
  id: number;
  facilityId: number;
  facilityName: string;
  /** The slot where the booking starts. */
  slotId: number;
  /** How many back-to-back hours it covers. One booking, however long. */
  hours: number;
  /** What the booking is for ("Wedding or large event"), or null if none was chosen. */
  purpose: string | null;
  startAt: string;
  endAt: string;
  status: ReservationStatus;
  attendees: number;
  note: string | null;
  createdAt: string;
  cancelledAt: string | null;
  /** The last moment the member can still cancel or move it. Null once it is cancelled. */
  cancelBy: string | null;
  memberName: string | null;
  /** The price in whole paise (0 = free). */
  amountPaise: number;
  /** While the booking awaits payment: when it loses its slot. Otherwise null. */
  payBy: string | null;
}

/** How much of one booking allowance a member has used (backend: LimitUsageResponse). Only limits that are switched on are sent. */
export interface LimitUsage {
  period: "WEEK" | "MONTH" | "YEAR";
  /** The period in words: "the week of 28 Dec", "December 2026", "the year 2026". */
  label: string;
  used: number;
  limit: number;
}

/** What a member can change about a booking they hold (backend: UpdateReservationRequest). An empty note clears it. */
export interface ReservationUpdate {
  attendees: number;
  note: string;
}

/** An open payment for a booking (backend: PaymentResponse). payUri is only set for a hosted checkout page. */
export interface PaymentInfo {
  id: number;
  reservationId: number;
  provider: "demo" | "razorpay";
  orderId: string;
  amountPaise: number;
  /** The full web address of the checkout page (razorpay), or null (demo: no page, the app pays directly). */
  payUri: string | null;
  /** Razorpay's PUBLIC key id (never a secret); needed by the native checkout. Empty for the demo provider. */
  keyId: string;
}

/** What a booking can be for at one facility (backend: PurposeResponse). maxHours is the longest booking for it THERE. */
export interface Purpose {
  id: number;
  name: string;
  maxHours: number;
}

/** What the person fills in on the confirm sheet (backend: ReserveRequest). */
export interface BookingInput {
  /** The slot where the booking starts. */
  slotId: number;
  /** How many back-to-back hours (1 up to the facility's longest booking). */
  hours: number;
  /** What it is for, or null when the facility has no purposes to choose from. */
  purposeId: number | null;
  attendees: number;
  note: string;
}
