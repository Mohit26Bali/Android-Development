package com.quickcart.quickcart_backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

/**
 * Checks the date rules of AnalyticsPeriod. No Spring and no database: it only
 * works with dates, so it runs in a moment.
 *
 * "Today" in these tests is Saturday 19 December 2026.
 */
class AnalyticsPeriodTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 19);

    @Test
    void dailyCoversTheLast14DaysEndingToday() {
        List<LocalDate> days = AnalyticsPeriod.DAILY.bucketStarts(TODAY);

        assertEquals(14, days.size());
        assertEquals(LocalDate.of(2026, 12, 6), days.get(0));
        assertEquals(TODAY, days.get(13));
        assertEquals(LocalDate.of(2026, 12, 20), AnalyticsPeriod.DAILY.rangeEnd(TODAY));
    }

    @Test
    void aWeekRunsMondayToSunday() {
        // Saturday 19 Dec and Sunday 20 Dec belong to the week starting Monday 14 Dec
        assertEquals(LocalDate.of(2026, 12, 14), AnalyticsPeriod.WEEKLY.bucketStart(TODAY));
        assertEquals(LocalDate.of(2026, 12, 14), AnalyticsPeriod.WEEKLY.bucketStart(LocalDate.of(2026, 12, 20)));
        // Monday 21 Dec starts a new week, and Monday 14 Dec is its own start
        assertEquals(LocalDate.of(2026, 12, 21), AnalyticsPeriod.WEEKLY.bucketStart(LocalDate.of(2026, 12, 21)));
        assertEquals(LocalDate.of(2026, 12, 14), AnalyticsPeriod.WEEKLY.bucketStart(LocalDate.of(2026, 12, 14)));
    }

    @Test
    void weeklyCoversTheLast12WeeksEndingWithThisWeek() {
        List<LocalDate> weeks = AnalyticsPeriod.WEEKLY.bucketStarts(TODAY);

        assertEquals(12, weeks.size());
        assertEquals(LocalDate.of(2026, 9, 28), weeks.get(0));
        assertEquals(LocalDate.of(2026, 12, 14), weeks.get(11));
        assertEquals(LocalDate.of(2026, 12, 21), AnalyticsPeriod.WEEKLY.rangeEnd(TODAY));
    }

    @Test
    void monthlyCoversTheLast12MonthsEndingThisMonth() {
        List<LocalDate> months = AnalyticsPeriod.MONTHLY.bucketStarts(TODAY);

        assertEquals(12, months.size());
        assertEquals(LocalDate.of(2026, 1, 1), months.get(0));
        assertEquals(LocalDate.of(2026, 12, 1), months.get(11));
        assertEquals(LocalDate.of(2027, 1, 1), AnalyticsPeriod.MONTHLY.rangeEnd(TODAY));
    }

    @Test
    void monthlyRangeCrossesTheNewYear() {
        List<LocalDate> months = AnalyticsPeriod.MONTHLY.bucketStarts(LocalDate.of(2027, 2, 10));

        assertEquals(LocalDate.of(2026, 3, 1), months.get(0));
        assertEquals(LocalDate.of(2027, 2, 1), months.get(11));
    }

    @Test
    void labelsAreShortAndReadable() {
        assertEquals("19 Dec", AnalyticsPeriod.DAILY.label(TODAY));
        assertEquals("14 Dec", AnalyticsPeriod.WEEKLY.label(LocalDate.of(2026, 12, 14)));
        assertEquals("Dec 2026", AnalyticsPeriod.MONTHLY.label(LocalDate.of(2026, 12, 1)));
    }

    @Test
    void periodTextIsReadIgnoringCapitals() {
        assertEquals(AnalyticsPeriod.DAILY, AnalyticsPeriod.from("daily"));
        assertEquals(AnalyticsPeriod.WEEKLY, AnalyticsPeriod.from("WEEKLY"));
        assertEquals(AnalyticsPeriod.MONTHLY, AnalyticsPeriod.from(" Monthly "));
    }

    @Test
    void anUnknownPeriodIsRefusedWithAClearMessage() {
        ResponseStatusException error = assertThrows(
                ResponseStatusException.class, () -> AnalyticsPeriod.from("yearly"));
        assertEquals("period must be DAILY, WEEKLY or MONTHLY", error.getReason());

        assertThrows(ResponseStatusException.class, () -> AnalyticsPeriod.from(null));
        assertThrows(ResponseStatusException.class, () -> AnalyticsPeriod.from(""));
    }
}
