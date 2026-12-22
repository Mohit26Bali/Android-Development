package com.pantrypal.dto;

/** Gamified waste stats. savedPercent = share of removed items that were still good (0 when nothing logged). */
public record PantryStats(long consumedThisWeek, long savedTotal, long wastedTotal, int savedPercent) {
}
