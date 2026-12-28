package com.venuehub.dto.response;

/** The booking rules the app shows to people, so the app never hard-codes them. */
public record SettingsResponse(String timezone, int cancellationCutoffHours, int slotMinutes, int maxActiveBookings,
                               boolean paymentsEnabled, String paymentProvider, int paymentHoldSeconds, int slotDaysAhead) {
}
