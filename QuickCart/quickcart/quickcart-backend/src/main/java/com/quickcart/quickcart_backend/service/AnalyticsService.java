package com.quickcart.quickcart_backend.service;

import com.quickcart.quickcart_backend.dto.AnalyticsResponses.CategorySlice;
import com.quickcart.quickcart_backend.dto.AnalyticsResponses.CategorySpendingResponse;
import com.quickcart.quickcart_backend.dto.AnalyticsResponses.MonthTotal;
import com.quickcart.quickcart_backend.dto.AnalyticsResponses.MonthlySpendingResponse;
import com.quickcart.quickcart_backend.dto.AnalyticsResponses.RevenueResponse;
import com.quickcart.quickcart_backend.dto.AnalyticsResponses.TimePoint;
import com.quickcart.quickcart_backend.dto.AnalyticsResponses.TrendResponse;
import com.quickcart.quickcart_backend.entity.OrderStatus;
import com.quickcart.quickcart_backend.repository.OrderItemRepository;
import com.quickcart.quickcart_backend.repository.OrderItemRepository.CategoryTotalRow;
import com.quickcart.quickcart_backend.repository.OrderRepository;
import com.quickcart.quickcart_backend.repository.OrderRepository.OrderAmountRow;
import com.quickcart.quickcart_backend.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/*
 Builds the numbers behind the analytics charts.

 It asks the repositories for the orders in a date range, then:
 1. makes one empty bucket for every day / week / month of the chart
    (AnalyticsPeriod says which buckets exist),
 2. drops each order into the bucket its date belongs to,
 3. adds up the counts and the money.

 Because every bucket is made first, a day with no orders still shows up
 with zeros, so the chart has no gaps.
 Cancelled orders are never counted.
 */
@Service
@Transactional(readOnly = true)
public class AnalyticsService {

    // Orders with this status are left out of every number
    // Cancelled orders and orders still waiting for payment are not sales
    private static final List<OrderStatus> EXCLUDED = List.of(
            OrderStatus.CANCELLED,
            OrderStatus.PENDING_PAYMENT,
            OrderStatus.PAYMENT_FAILED);

    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final UserRepository userRepository;

    public AnalyticsService(OrderRepository orderRepository,
                            OrderItemRepository orderItemRepository,
                            UserRepository userRepository) {
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.userRepository = userRepository;
    }

    // The login token holds the email; the queries need the user id
    private Long userIdOf(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"))
                .getId();
    }

    // ------------------------------------------------------------------
    // Customer
    // ------------------------------------------------------------------

    // Money spent per category over the last 12 months
    public CategorySpendingResponse customerCategorySpending(String email) {
        Long userId = userIdOf(email);
        LocalDate today = LocalDate.now();
        AnalyticsPeriod months = AnalyticsPeriod.MONTHLY;

        List<CategoryTotalRow> rows = orderItemRepository.findCategoryTotalsForUser(
                userId, EXCLUDED,
                months.rangeStart(today).atStartOfDay(),
                months.rangeEnd(today).atStartOfDay());

        return buildCategorySpending(rows);
    }

    // The customer's order value per day / week / month
    public TrendResponse customerOrderTrend(String email, AnalyticsPeriod period) {
        Long userId = userIdOf(email);
        LocalDate today = LocalDate.now();
        List<OrderAmountRow> rows = orderRepository.findAmountsForUser(
                userId, EXCLUDED, from(period, today), to(period, today));

        return buildTrend(period, today, rows);
    }

    // The customer's spending for each of the last 12 months
    public MonthlySpendingResponse customerMonthlySpending(String email) {
        Long userId = userIdOf(email);
        LocalDate today = LocalDate.now();
        AnalyticsPeriod months = AnalyticsPeriod.MONTHLY;
        List<OrderAmountRow> rows = orderRepository.findAmountsForUser(
                userId, EXCLUDED, from(months, today), to(months, today));

        TrendResponse trend = buildTrend(months, today, rows);
        List<MonthTotal> monthTotals = toMonthTotals(trend);
        return new MonthlySpendingResponse(monthTotals, trend.totalValue());
    }

    // ------------------------------------------------------------------
    // Admin (all customers together)
    // ------------------------------------------------------------------

    // Number of orders per day / week / month
    public TrendResponse adminOrderStats(AnalyticsPeriod period) {
        LocalDate today = LocalDate.now();
        List<OrderAmountRow> rows = orderRepository.findAmountsForAll(
                EXCLUDED, from(period, today), to(period, today));

        return buildTrend(period, today, rows);
    }

    // Combined order value of all customers for each of the last 12 months
    public RevenueResponse adminRevenue() {
        LocalDate today = LocalDate.now();
        AnalyticsPeriod months = AnalyticsPeriod.MONTHLY;
        List<OrderAmountRow> rows = orderRepository.findAmountsForAll(
                EXCLUDED, from(months, today), to(months, today));

        TrendResponse trend = buildTrend(months, today, rows);
        return new RevenueResponse(
                toMonthTotals(trend), trend.totalValue(), trend.totalOrders());
    }

    // ------------------------------------------------------------------
    // Building the answers (no database here, so they are easy to test)
    // ------------------------------------------------------------------

    // Start and end of the chart as date-times
    private static LocalDateTime from(AnalyticsPeriod period, LocalDate today) {
        return period.rangeStart(today).atStartOfDay();
    }

    private static LocalDateTime to(AnalyticsPeriod period, LocalDate today) {
        return period.rangeEnd(today).atStartOfDay();
    }

    // Makes every bucket, then puts each order into its bucket
    static TrendResponse buildTrend(AnalyticsPeriod period,
                                    LocalDate today,
                                    List<OrderAmountRow> rows) {

        // 1. One empty bucket per day / week / month, oldest first
        Map<LocalDate, Bucket> buckets = new LinkedHashMap<>();
        for (LocalDate start : period.bucketStarts(today)) {
            buckets.put(start, new Bucket());
        }

        // 2. Each order goes into the bucket its date belongs to
        for (OrderAmountRow row : rows) {
            LocalDate start = period.bucketStart(row.getOrderDate().toLocalDate());
            Bucket bucket = buckets.get(start);
            if (bucket != null) {   // ignore anything outside the chart
                bucket.orders++;
                bucket.value = bucket.value.add(row.getTotalAmount());
            }
        }

        // 3. Turn the buckets into points and add up the totals
        List<TimePoint> points = new ArrayList<>();
        long totalOrders = 0;
        BigDecimal totalValue = BigDecimal.ZERO;

        for (Map.Entry<LocalDate, Bucket> entry : buckets.entrySet()) {
            Bucket bucket = entry.getValue();
            points.add(new TimePoint(
                    period.label(entry.getKey()),
                    entry.getKey(),
                    bucket.orders,
                    money(bucket.value)));
            totalOrders += bucket.orders;
            totalValue = totalValue.add(bucket.value);
        }

        return new TrendResponse(period.name(), points, totalOrders, money(totalValue));
    }

    // Category rows to pie slices, each with its share of the total in percent
    static CategorySpendingResponse buildCategorySpending(List<CategoryTotalRow> rows) {
        BigDecimal total = BigDecimal.ZERO;
        for (CategoryTotalRow row : rows) {
            total = total.add(row.getAmount());
        }

        List<CategorySlice> slices = new ArrayList<>();
        for (CategoryTotalRow row : rows) {
            double percent = total.signum() == 0
                    ? 0
                    : row.getAmount()
                        .multiply(BigDecimal.valueOf(100))
                        .divide(total, 1, RoundingMode.HALF_UP)
                        .doubleValue();
            slices.add(new CategorySlice(
                    row.getCategory(), money(row.getAmount()), row.getOrders(), percent));
        }

        return new CategorySpendingResponse(slices, money(total));
    }

    // A monthly trend becomes a list of months: "2026-12", "Dec 2026", total, orders
    private static List<MonthTotal> toMonthTotals(TrendResponse trend) {
        List<MonthTotal> months = new ArrayList<>();
        for (TimePoint point : trend.points()) {
            months.add(new MonthTotal(
                    point.start().toString().substring(0, 7),
                    point.label(),
                    point.totalValue(),
                    point.orderCount()));
        }
        return months;
    }

    // Always 2 decimals, like rupees and paise
    private static BigDecimal money(BigDecimal value) {
        return value.setScale(2, RoundingMode.HALF_UP);
    }

    // One bar of a chart while we are still adding to it
    private static class Bucket {
        long orders = 0;
        BigDecimal value = BigDecimal.ZERO;
    }
}
