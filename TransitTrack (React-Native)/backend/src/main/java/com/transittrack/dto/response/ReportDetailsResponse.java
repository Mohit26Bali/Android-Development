package com.transittrack.dto.response;

import java.time.Instant;
import java.util.List;

import com.transittrack.entity.ReportStatus;
import com.transittrack.entity.ReportStatusHistory;

public record ReportDetailsResponse(ReportResponse report, List<HistoryItem> history) {

    /** oldStatus is null on the first row, when the report was created. */
    public record HistoryItem(ReportStatus oldStatus, ReportStatus newStatus, String note, Instant changedAt) {

        public static HistoryItem from(ReportStatusHistory h) {
            return new HistoryItem(h.getOldStatus(), h.getNewStatus(), h.getNote(), h.getChangedAt());
        }
    }
}
