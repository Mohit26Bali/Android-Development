/**
 * admin.ts: the shapes the administrator's screens use (types only, no code).
 *
 * Layer:   model
 * Used by: adminService, the admin hooks, utils/time (none) and the admin components and screens
 * Why:     they match the backend's BlockResponse, BlockRequest, PageResponse, FacilityRequest and PurposeRequest records. A Reservation (in
 *          models/booking.ts) is reused for the admin list: the backend fills memberName only for administrators.
 */
import { Reservation } from "./booking";
import { FacilityType } from "./facility";

/** A period when a facility cannot be booked (backend: BlockResponse). */
export interface Block {
  id: number;
  facilityId: number;
  startAt: string;
  endAt: string;
  reason: string;
}

/** What the administrator sends to block a period (backend: BlockRequest). Times are exact moments in UTC. */
export interface BlockInput {
  facilityId: number;
  startAt: string;
  endAt: string;
  reason: string;
}

/** One page of the all-bookings list (backend: PageResponse). */
export interface ReservationPage {
  items: Reservation[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
}

/** The filter above the all-bookings list. "ALL" sends no status, so the backend returns both kinds. */
export type StatusFilter = "ALL" | "CONFIRMED" | "CANCELLED";

/** A booking purpose as the administrator sees it, with the switched-off ones too (backend: PurposeResponse). */
export interface AdminPurpose {
  id: number;
  name: string;
  /** Where it makes sense; null means any facility. */
  facilityType: FacilityType | null;
  maxHours: number;
  active: boolean;
}

/** What the facility form holds while it is being filled in. Numbers are kept as TEXT, as typed, and checked on save. */
export interface FacilityValues {
  name: string;
  type: FacilityType;
  description: string;
  location: string;
  capacity: string;
  maxHours: string;
  /** The price of one hour in RUPEES, as typed ("300", "99.50"). The server takes paise. */
  price: string;
  rules: string;
  openingTime: string;
  closingTime: string;
  active: boolean;
}

/** What is sent to create or change a facility (backend: FacilityRequest). Money is in paise. */
export interface FacilityBody {
  name: string;
  type: FacilityType;
  description: string;
  location: string;
  capacity: number;
  maxHours: number;
  pricePerHourPaise: number;
  rules: string;
  openingTime: string;
  closingTime: string;
  active: boolean;
}

/** What the purpose form holds. */
export interface PurposeValues {
  name: string;
  facilityType: FacilityType | null;
  maxHours: string;
  active: boolean;
}

/** What is sent to create or change a purpose (backend: PurposeRequest). */
export interface PurposeBody {
  name: string;
  facilityType: FacilityType | null;
  maxHours: number;
  active: boolean;
}

/** What is happening to one hour of a facility (backend: AdminSlotResponse). */
export type SlotState = "FREE" | "BOOKED" | "BLOCKED" | "CLOSED" | "PAST";

/** One hour of a facility as the administrator sees it. */
export interface AdminSlot {
  id: number;
  startAt: string;
  endAt: string;
  state: SlotState;
  /** For a BOOKED hour: which booking holds it, who booked it, and its status. */
  reservationId: number | null;
  memberName: string | null;
  reservationStatus: string | null;
  /** For a BLOCKED hour: why. */
  blockReason: string | null;
}
