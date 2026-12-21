package com.quickcart.quickcart_backend.service;

import com.quickcart.quickcart_backend.dto.AnalyticsResponses.CategorySpendingResponse;
import com.quickcart.quickcart_backend.dto.AnalyticsResponses.TimePoint;
import com.quickcart.quickcart_backend.dto.AnalyticsResponses.TrendResponse;
import com.quickcart.quickcart_backend.repository.OrderItemRepository.CategoryTotalRow;
import com.quickcart.quickcart_backend.repository.OrderRepository.OrderAmountRow;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

// Checks the number-crunching of AnalyticsService without a database.
// "Today" is always Saturday 2026-12-19, so the results never change.
class AnalyticsServiceTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 19);

    private static OrderAmountRow order(String dateTime, String amount) {
        LocalDateTime date = LocalDateTime.parse(dateTime);
        BigDecimal total = new BigDecimal(amount);
        return new OrderAmountRow() {
            public LocalDateTime getOrderDate() { return date; }
            public BigDecimal getTotalAmount() { return total; }
        };
    }

    private static CategoryTotalRow category(String name, String amount, long orders) {
        BigDecimal total = new BigDecimal(amount);
        return new CategoryTotalRow() {
            public String getCategory() { return name; }
            public BigDecimal getAmount() { return total; }
            public Long getOrders() { return orders; }
        };
    }

    @Test
    void dailyTrendHasFourteenBucketsAndFillsEmptyDaysWithZero() {
        TrendResponse trend = AnalyticsService.buildTrend(
                AnalyticsPeriod.DAILY, TODAY, List.of());

        assertEquals("DAILY", trend.period());
        assertEquals(14, trend.points().size());
        assertEquals(LocalDate.of(2026, 12, 6), trend.points().get(0).start());
        assertEquals(TODAY, trend.points().get(13).start());
        assertEquals(0, trend.totalOrders());
        assertEquals(new BigDecimal("0.00"), trend.totalValue());
    }

    @Test
    void ordersOfTheSameDayAreAddedTogether() {
        TrendResponse trend = AnalyticsService.buildTrend(
                AnalyticsPeriod.DAILY, TODAY, List.of(
                        order("2026-12-19T09:00:00", "100.50"),
                        order("2026-12-19T22:30:00", "200.25"),
                        order("2026-12-18T10:00:00", "50.00")));

        TimePoint last = trend.points().get(13);
        assertEquals(2, last.orderCount());
        assertEquals(new BigDecimal("300.75"), last.totalValue());

        TimePoint yesterday = trend.points().get(12);
        assertEquals(1, yesterday.orderCount());
        assertEquals(new BigDecimal("50.00"), yesterday.totalValue());

        assertEquals(3, trend.totalOrders());
        assertEquals(new BigDecimal("350.75"), trend.totalValue());
    }

    @Test
    void weeklyTrendPutsSundayAndMondayInDifferentWeeks() {
        // Sunday 13 Dec belongs to the week of Monday 7 Dec,
        // Monday 14 Dec starts a new week
        TrendResponse trend = AnalyticsService.buildTrend(
                AnalyticsPeriod.WEEKLY, TODAY, List.of(
                        order("2026-12-13T23:59:00", "10"),
                        order("2026-12-14T00:00:00", "20")));

        assertEquals(12, trend.points().size());
        TimePoint thisWeek = trend.points().get(11);
        TimePoint lastWeek = trend.points().get(10);

        assertEquals(LocalDate.of(2026, 12, 14), thisWeek.start());
        assertEquals(1, thisWeek.orderCount());
        assertEquals(new BigDecimal("20.00"), thisWeek.totalValue());

        assertEquals(LocalDate.of(2026, 12, 7), lastWeek.start());
        assertEquals(1, lastWeek.orderCount());
        assertEquals(new BigDecimal("10.00"), lastWeek.totalValue());
    }

    @Test
    void monthlyTrendGroupsByMonthAndLabelsThem() {
        TrendResponse trend = AnalyticsService.buildTrend(
                AnalyticsPeriod.MONTHLY, TODAY, List.of(
                        order("2026-12-01T00:00:00", "1000"),
                        order("2026-11-30T23:59:00", "500"),
                        order("2026-12-19T12:00:00", "250")));

        assertEquals(12, trend.points().size());
        assertEquals("Jan 2026", trend.points().get(0).label());

        TimePoint december = trend.points().get(11);
        assertEquals("Dec 2026", december.label());
        assertEquals(2, december.orderCount());
        assertEquals(new BigDecimal("1250.00"), december.totalValue());

        TimePoint november = trend.points().get(10);
        assertEquals(1, november.orderCount());
        assertEquals(new BigDecimal("500.00"), november.totalValue());
    }

    @Test
    void ordersOutsideTheChartAreIgnored() {
        TrendResponse trend = AnalyticsService.buildTrend(
                AnalyticsPeriod.DAILY, TODAY, List.of(
                        order("2026-12-05T10:00:00", "999"),   // before the 14 days
                        order("2026-12-20T10:00:00", "888"))); // after today

        assertEquals(0, trend.totalOrders());
        assertEquals(new BigDecimal("0.00"), trend.totalValue());
    }

    @Test
    void categorySlicesGetTheirShareOfTheTotal() {
        CategorySpendingResponse response = AnalyticsService.buildCategorySpending(List.of(
                category("Smartphone", "750.00", 3),
                category("Power", "200.00", 1),
                category("Deleted product", "50.00", 1)));

        assertEquals(new BigDecimal("1000.00"), response.total());
        assertEquals(3, response.slices().size());
        assertEquals("Smartphone", response.slices().get(0).category());
        assertEquals(75.0, response.slices().get(0).percent());
        assertEquals(20.0, response.slices().get(1).percent());
        assertEquals(5.0, response.slices().get(2).percent());
        assertEquals(3, response.slices().get(0).orders());
    }

    @Test
    void categoryPercentIsRoundedToOneDecimal() {
        CategorySpendingResponse response = AnalyticsService.buildCategorySpending(List.of(
                category("A", "1.00", 1),
                category("B", "2.00", 1)));

        assertEquals(33.3, response.slices().get(0).percent());
        assertEquals(66.7, response.slices().get(1).percent());
    }

    @Test
    void noCategoryRowsGivesAnEmptyResultWithoutDividingByZero() {
        CategorySpendingResponse response = AnalyticsService.buildCategorySpending(List.of());

        assertTrue(response.slices().isEmpty());
        assertEquals(new BigDecimal("0.00"), response.total());
    }
}
