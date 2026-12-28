/**
 * settings.ts: the booking rules the server tells the app (types only).
 *
 * Layer:   model
 * Used by: settingsService, useSettings, BookingSheet
 * Why:     matches the backend's SettingsResponse. The app reads the rules (such as the cancellation cutoff) from the
 *          server instead of writing "2 hours" into its own text, so changing the rule in one place changes both.
 */
export interface Settings {
  timezone: string;
  cancellationCutoffHours: number;
  slotMinutes: number;
  maxActiveBookings: number;
  /** Whether a priced booking must be paid for, which provider takes the money, and how long a slot is held meanwhile. */
  paymentsEnabled: boolean;
  paymentProvider: "demo" | "razorpay";
  paymentHoldSeconds: number;
  /** How many days ahead a booking can be made (today included); the calendar offers exactly this many days. */
  slotDaysAhead: number;
}
