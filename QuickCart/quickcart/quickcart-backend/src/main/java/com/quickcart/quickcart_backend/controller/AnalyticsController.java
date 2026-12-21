package com.quickcart.quickcart_backend.controller;

import com.quickcart.quickcart_backend.dto.AnalyticsResponses.CategorySpendingResponse;
import com.quickcart.quickcart_backend.dto.AnalyticsResponses.MonthlySpendingResponse;
import com.quickcart.quickcart_backend.dto.AnalyticsResponses.RevenueResponse;
import com.quickcart.quickcart_backend.dto.AnalyticsResponses.TrendResponse;
import com.quickcart.quickcart_backend.service.AnalyticsPeriod;
import com.quickcart.quickcart_backend.service.AnalyticsService;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/*
 The analytics endpoints.
 Customer and admin analytics are kept apart:
   /api/analytics/customer/**  only CUSTOMER can call (SecurityConfig)
   /api/analytics/admin/**     only ADMIN can call    (SecurityConfig)
 A customer's numbers always belong to the person in the login token.
 They are never taken from the request, so nobody can ask for another
 customer's data.
 */
@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    public AnalyticsController(AnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    // ---------------- Customer ----------------

    // Spending per product category (donut chart)
    @GetMapping("/customer/category-spending")
    public CategorySpendingResponse categorySpending(
            @AuthenticationPrincipal Jwt jwt) {

        return analyticsService.customerCategorySpending(jwt.getSubject());
    }

    // Order value per day / week / month. period = DAILY | WEEKLY | MONTHLY
    @GetMapping("/customer/order-trend")
    public TrendResponse orderTrend(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(defaultValue = "DAILY") String period) {

        return analyticsService.customerOrderTrend(
                jwt.getSubject(), AnalyticsPeriod.from(period));
    }

    // Spending for each of the last 12 months (pie chart)
    @GetMapping("/customer/monthly-spending")
    public MonthlySpendingResponse monthlySpending(
            @AuthenticationPrincipal Jwt jwt) {

        return analyticsService.customerMonthlySpending(jwt.getSubject());
    }

    // ---------------- Admin ----------------

    // Number of orders of all customers per day / week / month
    @GetMapping("/admin/order-stats")
    public TrendResponse orderStats(
            @RequestParam(defaultValue = "DAILY") String period) {

        return analyticsService.adminOrderStats(AnalyticsPeriod.from(period));
    }

    // Combined order value of all customers for each of the last 12 months
    @GetMapping("/admin/revenue")
    public RevenueResponse revenue() {

        return analyticsService.adminRevenue();
    }
}
