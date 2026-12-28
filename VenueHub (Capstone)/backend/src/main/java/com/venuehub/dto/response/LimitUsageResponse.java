package com.venuehub.dto.response;

/**
 * One booking allowance of a member: how many bookings they hold in a period, out of how many they may hold.
 * period is WEEK, MONTH or YEAR; label says which one in words ("December 2026").
 */
public record LimitUsageResponse(String period, String label, int used, int limit) {
}
