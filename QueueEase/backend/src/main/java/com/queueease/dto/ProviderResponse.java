package com.queueease.dto;

import com.queueease.entity.ServiceProvider;
import java.time.LocalDateTime;

/**
 * A provider card/detail. nextAvailable = soonest free appointment slot (null when fully booked);
 * queueWaiting / queueWaitMinutes describe today's walk-in line so the card can show "7 waiting · ~21 min".
 */
public record ProviderResponse(
        Long id, String name, String category, String description, String area, String address,
        double rating, int reviewCount, int fee, int durationMinutes, int openHour, int closeHour,
        String imageSlug, LocalDateTime nextAvailable, int queueWaiting, int queueWaitMinutes) {

    public static ProviderResponse of(ServiceProvider p, LocalDateTime nextAvailable, int waiting) {
        return new ProviderResponse(p.getId(), p.getName(), p.getCategory(), p.getDescription(), p.getArea(), p.getAddress(),
                p.getRating(), p.getReviewCount(), p.getFee(), p.getDurationMinutes(), p.getOpenHour(), p.getCloseHour(),
                p.getImageSlug(), nextAvailable, waiting, waiting * p.getPerCustomerMinutes());
    }
}
