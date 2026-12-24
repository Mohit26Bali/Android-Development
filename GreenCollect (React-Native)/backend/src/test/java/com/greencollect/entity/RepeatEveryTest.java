package com.greencollect.entity;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class RepeatEveryTest {

    @ParameterizedTest
    @CsvSource({
            "WEEKLY,      2026-12-24, 2026-12-24, 2026-12-31",
            "WEEKLY,      2026-12-01, 2026-12-24, 2026-12-29", // collected late: keeps its weekday
            "WEEKLY,      2026-12-26, 2026-12-24, 2027-01-02", // collected early: does not book the same date again
            "FORTNIGHTLY, 2026-12-24, 2026-12-24, 2027-01-07",
            "MONTHLY,     2027-01-31, 2027-01-31, 2027-02-28",
            "MONTHLY,     2027-01-31, 2027-03-01, 2027-03-31"})
    void findsTheNextDate(RepeatEvery every, LocalDate from, LocalDate today, LocalDate expected) {
        assertThat(every.nextAfter(from, today)).isEqualTo(expected);
    }
}
