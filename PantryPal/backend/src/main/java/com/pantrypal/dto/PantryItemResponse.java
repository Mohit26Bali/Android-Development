package com.pantrypal.dto;

import com.pantrypal.entity.PantryItem;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

/**
 * What the app receives. Expiry state is computed HERE (backend), never in Flutter, so every
 * screen agrees. expiryStatus: NO_EXPIRY | FRESH | EXPIRING_SOON (0-7 days) | EXPIRED.
 * daysUntilExpiry is negative for expired items.
 * freshnessPercent (0-100, null when there is no expiry date) = how much of the item's shelf life is left,
 * measured from the day it was added to its expiry date. The app draws it as a progress bar.
 */
public record PantryItemResponse(
        Long id, String name, String category, BigDecimal quantity, String unit,
        LocalDate expiryDate, BigDecimal minimumQuantity,
        Long daysUntilExpiry, String expiryStatus, boolean lowStock, Integer freshnessPercent) {

    public static final int EXPIRING_SOON_DAYS = 7;

    public static PantryItemResponse from(PantryItem i) {
        Long days = null;
        Integer freshness = null;
        String status = "NO_EXPIRY";
        if (i.getExpiryDate() != null) {
            LocalDate today = LocalDate.now();
            days = ChronoUnit.DAYS.between(today, i.getExpiryDate());
            status = days < 0 ? "EXPIRED" : days <= EXPIRING_SOON_DAYS ? "EXPIRING_SOON" : "FRESH";
            long shelfLife = ChronoUnit.DAYS.between(i.getCreatedAt().toLocalDate(), i.getExpiryDate());
            if (days <= 0) freshness = 0;            // today or past: nothing left
            else if (shelfLife <= 0) freshness = 100; // added already near expiry; avoid divide-by-zero
            else freshness = (int) Math.max(0, Math.min(100, Math.round(days * 100.0 / shelfLife)));
        }
        // Low stock only applies when the user actually set a minimum.
        boolean low = i.getMinimumQuantity() != null && i.getQuantity().compareTo(i.getMinimumQuantity()) <= 0;
        return new PantryItemResponse(i.getId(), i.getName(), i.getCategory(), i.getQuantity(), i.getUnit(),
                i.getExpiryDate(), i.getMinimumQuantity(), days, status, low, freshness);
    }
}
