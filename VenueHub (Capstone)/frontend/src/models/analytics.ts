/**
 * analytics.ts: the numbers behind the administrator's dashboard and a member's activity card (types only).
 *
 * Layer:   model
 * Used by: analyticsService, useDashboard, useMyActivity, the dashboard components
 * Why:     matches the backend's AnalyticsResponse and ActivityResponse. Money is whole paise.
 */
export interface DayStat {
  date: string; // "2026-12-29", India time
  bookings: number;
  revenuePaise: number;
}

export interface TopFacility {
  facilityId: number;
  name: string;
  type: "COURT" | "HALL" | "ROOM";
  bookings: number;
  hours: number;
  revenuePaise: number;
}

export interface Dashboard {
  days: number;
  bookingsToday: number;
  upcomingBookings: number;
  pendingPayments: number;
  revenueThisMonthPaise: number;
  revenueWindowPaise: number;
  utilisationPercent: number;
  activeMembers: number;
  cancelledInWindow: number;
  daily: DayStat[];
  topFacilities: TopFacility[];
  byType: { type: "COURT" | "HALL" | "ROOM"; bookings: number }[];
  /** 24 numbers, hour 0 to 23: how many booked hours fall in that hour of the day. */
  bookedByHour: number[];
}

export interface Activity {
  bookings: number;
  upcoming: number;
  hours: number;
  spentPaise: number;
  favouriteFacility: string | null;
  favouriteCount: number;
  cancelled: number;
}
