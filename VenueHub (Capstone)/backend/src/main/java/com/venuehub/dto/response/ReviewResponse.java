package com.venuehub.dto.response;

import java.time.Instant;

import com.venuehub.entity.Review;

/** One review. The reviewer is shown as first name and last initial ("Sachin S."), never the email. */
public record ReviewResponse(Long id, String memberName, int rating, String comment, Instant createdAt, boolean mine) {

    public static ReviewResponse from(Review r, Long viewerId) {
        return new ReviewResponse(r.getId(), shortName(r.getMember().getName()), r.getRating(), r.getComment(), r.getUpdatedAt(),
                r.getMember().getId().equals(viewerId));
    }

    static String shortName(String full) {
        String[] parts = full == null ? new String[0] : full.trim().split("\\s+");
        if (parts.length == 0 || parts[0].isEmpty()) return "A member";
        return parts.length == 1 ? parts[0] : parts[0] + " " + parts[parts.length - 1].charAt(0) + ".";
    }
}
