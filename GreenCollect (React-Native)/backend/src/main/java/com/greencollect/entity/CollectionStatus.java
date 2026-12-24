package com.greencollect.entity;

import java.util.List;

/** REQUESTED -> SCHEDULED -> COLLECTED. Cancelling is possible until the pickup is collected. */
public enum CollectionStatus {
    REQUESTED, SCHEDULED, COLLECTED, CANCELLED;

    public List<CollectionStatus> next() {
        return switch (this) {
            case REQUESTED -> List.of(SCHEDULED, CANCELLED);
            case SCHEDULED -> List.of(COLLECTED, CANCELLED);
            case COLLECTED, CANCELLED -> List.of();
        };
    }
}
