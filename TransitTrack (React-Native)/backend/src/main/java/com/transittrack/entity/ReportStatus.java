package com.transittrack.entity;

import java.util.List;

/** The only allowed path is OPEN -> IN_REVIEW -> RESOLVED. No skipping and no going back. */
public enum ReportStatus {
    OPEN, IN_REVIEW, RESOLVED;

    public List<ReportStatus> next() {
        return switch (this) {
            case OPEN -> List.of(IN_REVIEW);
            case IN_REVIEW -> List.of(RESOLVED);
            case RESOLVED -> List.of();
        };
    }
}
