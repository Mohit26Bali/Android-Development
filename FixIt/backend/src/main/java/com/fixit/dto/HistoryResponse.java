package com.fixit.dto;

import com.fixit.entity.StatusHistory;
import java.time.LocalDateTime;

/** One line of the audit trail. oldStatus is absent on the creation row. */
public record HistoryResponse(Long id, String oldStatus, String newStatus, String note, LocalDateTime changedAt, String changedByName, String changedByRole) {
    public static HistoryResponse of(StatusHistory h) {
        return new HistoryResponse(h.getId(), h.getOldStatus() == null ? null : h.getOldStatus().name(), h.getNewStatus().name(), h.getNote(),
                h.getChangedAt(), h.getChangedByName(), h.getChangedByRole().name());
    }
}
