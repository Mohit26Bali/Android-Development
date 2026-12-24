package com.greencollect.dto.response;

import java.time.Instant;
import java.util.List;

import com.greencollect.entity.CollectionStatus;
import com.greencollect.entity.CollectionStatusHistory;
import com.greencollect.entity.HistoryEvent;
import com.greencollect.entity.Role;

public record DetailsResponse(CollectionResponse request, List<HistoryItem> history) {

    /** Notes can say where somebody lives, so they are hidden together with the other private details. */
    public record HistoryItem(HistoryEvent event, CollectionStatus oldStatus, CollectionStatus newStatus, Role byRole,
                              String note, Instant changedAt) {

        public static HistoryItem from(CollectionStatusHistory h, boolean showPrivate) {
            return new HistoryItem(h.getEvent(), h.getOldStatus(), h.getNewStatus(), h.getByRole(),
                    showPrivate ? h.getNote() : null, h.getChangedAt());
        }
    }
}
