package com.greencollect.entity;

import java.time.LocalDate;

public enum RepeatEvery {
    NONE, WEEKLY, FORTNIGHTLY, MONTHLY;

    /** The first repeat after today, counted from the original date so the weekday stays the same. */
    public LocalDate nextAfter(LocalDate from, LocalDate today) {
        if (this == NONE) {
            throw new IllegalStateException("This pickup does not repeat");
        }
        LocalDate last = from.isAfter(today) ? from : today;
        LocalDate next = from;
        for (int i = 1; !next.isAfter(last); i++) {
            next = switch (this) {
                case WEEKLY -> from.plusWeeks(i);
                case FORTNIGHTLY -> from.plusWeeks(2L * i);
                default -> from.plusMonths(i); // counted from the start: 31 Jan, 28 Feb, 31 Mar
            };
        }
        return next;
    }
}
