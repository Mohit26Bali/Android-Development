package com.queueease.dto;

import com.queueease.entity.QueueToken;
import java.time.LocalDateTime;

/**
 * A walk-in token with its live position, all computed by the backend:
 * ahead = people still in front of you; state = WAITING | YOUR_TURN | DONE | CANCELLED.
 */
public record TokenResponse(Long id, Long providerId, String providerName, String providerCategory, String imageSlug,
                            int tokenNumber, int nowServing, int ahead, int waitMinutes, String state, LocalDateTime issuedAt) {

    public static TokenResponse of(QueueToken t, int nowServing) {
        var p = t.getProvider();
        int diff = t.getTokenNumber() - nowServing;
        String state = t.getStatus() == QueueToken.Status.CANCELLED ? "CANCELLED" : diff > 0 ? "WAITING" : diff == 0 ? "YOUR_TURN" : "DONE";
        int ahead = Math.max(0, diff - 1);
        return new TokenResponse(t.getId(), p.getId(), p.getName(), p.getCategory(), p.getImageSlug(), t.getTokenNumber(), nowServing,
                ahead, state.equals("WAITING") ? (ahead + 1) * p.getPerCustomerMinutes() : 0, state, t.getIssuedAt());
    }
}
