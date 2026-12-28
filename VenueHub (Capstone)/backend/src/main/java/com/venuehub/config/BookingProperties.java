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
    private final int limitPerWeek;
    private final int limitPerMonth;
    private final int limitPerYear;

    public BookingProperties(@Value("${app.timezone}") String zone,
                             @Value("${app.cancellation-cutoff-hours}") int cancellationCutoffHours,
                             @Value("${app.slot-minutes}") int slotMinutes,
                             @Value("${app.slot-days-ahead}") int slotDaysAhead,
                             @Value("${app.max-active-bookings}") int maxActiveBookings,
                             @Value("${app.limits.per-week}") int limitPerWeek,
                             @Value("${app.limits.per-month}") int limitPerMonth,
                             @Value("${app.limits.per-year}") int limitPerYear) {
        this.limitPerWeek = limitPerWeek;
        this.limitPerMonth = limitPerMonth;
        this.limitPerYear = limitPerYear;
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
    /** Confirmed bookings allowed per calendar week; 0 means no limit. */
    public int limitPerWeek() { return limitPerWeek; }
    public int limitPerMonth() { return limitPerMonth; }
    public int limitPerYear() { return limitPerYear; }
}
