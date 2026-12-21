package com.quickcart.quickcart_backend.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/*
 The answers of the analytics endpoints (/api/analytics/...).

 These are plain data holders: no logic. They are grouped in one file because
 the whole analytics module uses them together. Each one is shaped for what a
 chart needs, so the app can draw straight from the answer.
 
 The rules that apply to every number here:
- CANCELLED orders are never counted.
 - Money is in rupees, with 2 decimals.
 - Empty days, weeks and months are included with zero values, so a chart has no gaps.
 */

public final class AnalyticsResponses {

    private AnalyticsResponses() {
    }

    // ------------------------------------------------------------------
    // Time charts: used for the customer's "order value" chart and for the
    // admin's "number of orders" chart. Same shape, so one chart component
    // in the app can draw both.
    // ------------------------------------------------------------------

    /**
     * One bar (or point) on a time chart: a day, a week or a month.
     *
     * @param label      short text to show under the bar: "19 Dec" (a day), "14 Dec" (the week
     *                   starting 14 Dec), "Dec 2026" (a month)
     * @param start      the first day of this day, week or month (a week starts on Monday)
     * @param orderCount how many orders were placed in it
     * @param totalValue the combined order value in it
     */
    public record TimePoint(
            String label,
            LocalDate start,
            long orderCount,
            BigDecimal totalValue) {
    }

    /**
     * A time chart: one point per day, week or month, oldest first.
     * Example: {"period":"WEEKLY","points":[{"label":"14 Dec","start":"2026-12-14",
     * "orderCount":6,"totalValue":48200.00}, ...],"totalOrders":27,"totalValue":489008.00}
     *
     * @param period      DAILY, WEEKLY or MONTHLY
     * @param totalOrders the orders in all the points together
     * @param totalValue  the order value in all the points together
     */
    public record TrendResponse(
            String period,
            List<TimePoint> points,
            long totalOrders,
            BigDecimal totalValue) {
    }

    // ------------------------------------------------------------------
    // Customer: spending by product category (the donut chart)
    // ------------------------------------------------------------------

    /**
     * One slice of the category donut.
     *
     * @param category the product category ("Smartphone"); "Deleted product" for
     *                 items whose product no longer exists
     * @param amount   the money spent in this category
     * @param orders   in how many orders this category appears
     * @param percent  this slice's share of the total, 0 to 100, one decimal
     */
    public record CategorySlice(
            String category,
            BigDecimal amount,
            long orders,
            double percent) {
    }

    /**
     * The whole category donut, biggest slice first.
     * Example: {"slices":[{"category":"Smartphone","amount":829980.00,"orders":19,
     * "percent":60.5}, ...],"total":1371876.00}
     */
    public record CategorySpendingResponse(
            List<CategorySlice> slices,
            BigDecimal total) {
    }

    // ------------------------------------------------------------------
    // Months: the customer's monthly-spending pie and the admin's revenue chart
    // ------------------------------------------------------------------

    /**
     * One month.
     *
     * @param month  the month as "2026-12" (sorts correctly and is easy to parse)
     * @param label  the month as text for the chart: "Dec 2026"
     * @param total  the combined order value in that month
     * @param orders how many orders were placed in that month
     */
    public record MonthTotal(
            String month,
            String label,
            BigDecimal total,
            long orders) {
    }

    /**
     * The customer's spending, month by month, oldest first. Every month in the
     * range is listed, even one with no orders (total 0).
     * Example: {"months":[{"month":"2026-11","label":"Nov 2026","total":42000.00,
     * "orders":5}, ...],"total":239289.00}
     *
     * @param total the spending in all the months together
     */
    public record MonthlySpendingResponse(
            List<MonthTotal> months,
            BigDecimal total) {
    }

    /**
     * The admin's revenue: the combined order value of ALL customers, month by
     * month, oldest first.
     * Example: {"months":[...],"totalRevenue":1883666.00,"totalOrders":86}
     */
    public record RevenueResponse(
            List<MonthTotal> months,
            BigDecimal totalRevenue,
            long totalOrders) {
    }
}
