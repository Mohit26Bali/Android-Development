package com.venuehub.dto.response;

import java.util.List;

/**
 * The administrator's dashboard in one answer. Money is whole paise. "Booked" always means CONFIRMED bookings (what really
 * happens), never held-but-unpaid or cancelled ones. days is the window the daily list, the ranking and the hour strip cover.
 */
public record AnalyticsResponse(
        int days,
        long bookingsToday,
        long upcomingBookings,
        long pendingPayments,
        long revenueThisMonthPaise,
        long revenueWindowPaise,
        int utilisationPercent,
        long activeMembers,
        long cancelledInWindow,
        List<Day> daily,
        List<TopFacility> topFacilities,
        List<TypeShare> byType,
        List<Integer> bookedByHour) {

    /** One calendar day (in the business timezone): how many bookings started that day and what they earned. */
    public record Day(String date, long bookings, long revenuePaise) {}

    public record TopFacility(Long facilityId, String name, String type, long bookings, double hours, long revenuePaise) {}

    public record TypeShare(String type, long bookings) {}
}
