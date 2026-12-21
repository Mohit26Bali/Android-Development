package com.quickcart.quickcart_backend.service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.temporal.TemporalAdjusters; // for previousOrSame(DayOfWeek.MONDAY)
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/**
 * The three ways a time chart can group orders, and the rules for each:
 *
 * <pre>
 *   DAILY    one bar per day,   the last 14 days
 *   WEEKLY   one bar per week,  the last 12 weeks  (a week runs Monday to Sunday)
 *   MONTHLY  one bar per month, the last 12 months
 * </pre>
 *
 * Every range ENDS with the current day, week or month, so "today" is always
 * the last bar. A "bucket" below means one bar: a day, a week or a month, named
 * by its first day (its "start").
 *
 * This file only works with dates. It knows nothing about orders or the database.
 */

public enum AnalyticsPeriod {

    DAILY(14),
    WEEKLY(12),
    MONTHLY(12);

    private static final DateTimeFormatter DAY_LABEL =
            DateTimeFormatter.ofPattern("d MMM", Locale.ENGLISH);        // 19 Dec
    private static final DateTimeFormatter MONTH_LABEL =
            DateTimeFormatter.ofPattern("MMM yyyy", Locale.ENGLISH);     // Dec 2026

    private final int bucketCount;

    AnalyticsPeriod(int bucketCount) {
        this.bucketCount = bucketCount;
    }

    /** How many bars a chart of this period has. */
    public int getBucketCount() {
        return bucketCount;
    }

    /**
     * The first day of the bucket this date falls into.
     * DAILY: the date itself. WEEKLY: that week's Monday. MONTHLY: the 1st.
     */
    public LocalDate bucketStart(LocalDate date) {
        return switch (this) {
            case DAILY -> date;
            case WEEKLY -> date.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
            case MONTHLY -> date.withDayOfMonth(1);
        };
    }

    /** The first day of the bucket that comes right after the one starting on {@code start}. */
    public LocalDate nextBucketStart(LocalDate start) {
        return switch (this) {
            case DAILY -> start.plusDays(1);
            case WEEKLY -> start.plusWeeks(1);
            case MONTHLY -> start.plusMonths(1);
        };
    }

    /**
     * The start of every bar in the chart, oldest first, ending with the bucket
     * that contains {@code today}.
     */
    public List<LocalDate> bucketStarts(LocalDate today) {
        LocalDate current = bucketStart(today);

        // Walk backwards from the current bucket, then put the list in time order
        List<LocalDate> starts = new ArrayList<>();
        LocalDate start = current;
        for (int i = 0; i < bucketCount; i++) {
            starts.add(0, start);
            start = previousBucketStart(start);
        }
        return starts;
    }

    /** The first day the chart covers (inclusive). */
    public LocalDate rangeStart(LocalDate today) {
        return bucketStarts(today).get(0);
    }

    /**
     * The day AFTER the chart's last day (exclusive). A query should use
     * {@code orderDate >= rangeStart} and {@code orderDate < rangeEnd}.
     */
    public LocalDate rangeEnd(LocalDate today) {
        return nextBucketStart(bucketStart(today));
    }

    /** The text under a bar: "19 Dec" (day), "14 Dec" (week starting then), "Dec 2026" (month). */
    public String label(LocalDate bucketStart) {
        return this == MONTHLY
                ? bucketStart.format(MONTH_LABEL)
                : bucketStart.format(DAY_LABEL);
    }

    /**
     * Reads the {@code ?period=} value of a request. Capital letters do not
     * matter ("weekly" works). Anything else is a 400 with a clear message.
     */
    public static AnalyticsPeriod from(String text) {
        if (text != null) {
            for (AnalyticsPeriod period : values()) {
                if (period.name().equalsIgnoreCase(text.trim())) {
                    return period;
                }
            }
        }
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "period must be DAILY, WEEKLY or MONTHLY");
    }

    private LocalDate previousBucketStart(LocalDate start) {
        return switch (this) {
            case DAILY -> start.minusDays(1);
            case WEEKLY -> start.minusWeeks(1);
            case MONTHLY -> start.minusMonths(1);
        };
    }
}
