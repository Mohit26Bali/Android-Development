package com.venuehub.config;

import java.time.ZoneId;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** The business rules that can change without touching code (see application.properties). */
@Component
public class BookingProperties {

    private final ZoneId zone;
    private final int cancellationCutoffHours;
    private final int slotMinutes;
    private final int slotDaysAhead;
    private final int maxActiveBookings;

    public BookingProperties(@Value("${app.timezone}") String zone,
                             @Value("${app.cancellation-cutoff-hours}") int cancellationCutoffHours,
                             @Value("${app.slot-minutes}") int slotMinutes,
                             @Value("${app.slot-days-ahead}") int slotDaysAhead,
                             @Value("${app.max-active-bookings}") int maxActiveBookings) {
        this.maxActiveBookings = maxActiveBookings;
        this.zone = ZoneId.of(zone);
        this.cancellationCutoffHours = cancellationCutoffHours;
        this.slotMinutes = slotMinutes;
        this.slotDaysAhead = slotDaysAhead;
    }

    public ZoneId zone() { return zone; }
    public int cancellationCutoffHours() { return cancellationCutoffHours; }
    public int slotMinutes() { return slotMinutes; }
    public int slotDaysAhead() { return slotDaysAhead; }
    public int maxActiveBookings() { return maxActiveBookings; }
}
