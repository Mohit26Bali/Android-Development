package com.campusconnect.dto.response;

import java.time.Instant;
import java.time.LocalDate;

import com.campusconnect.entity.ItemCategory;
import com.campusconnect.entity.ItemStatus;
import com.campusconnect.entity.LostFoundItem;
import com.campusconnect.entity.ReportType;

/**
 * One post. limited: a found item that says too much about its owner, so its name and description are left out.
 * details is null for everybody but the desk and the person who posted it.
 */
public record ItemResponse(Long id, ReportType reportType, ItemCategory category, String itemName, String description,
                           LocationResponse location, LocalDate eventDate, ItemStatus status, boolean limited,
                           String question, Instant createdAt, Details details) {

    /** reference is a key to the post, so not even the desk gets it. */
    public record Details(String reference, String reporterName, String contact, String privateDetail, boolean hasPhoto,
                          Instant receivedAt) {
    }

    /** What anybody may see. */
    public static ItemResponse open(LostFoundItem i) {
        return of(i, i.isLimited(), null);
    }

    public static ItemResponse forDesk(LostFoundItem i) {
        return of(i, false, details(i, null));
    }

    public static ItemResponse forReporter(LostFoundItem i) {
        return of(i, false, details(i, i.getReference()));
    }

    private static Details details(LostFoundItem i, String reference) {
        return new Details(reference, i.getReporterName(), i.getContact(), i.getPrivateDetail(), i.isHasPhoto(), i.getReceivedAt());
    }

    private static ItemResponse of(LostFoundItem i, boolean limited, Details details) {
        return new ItemResponse(i.getId(), i.getReportType(), i.getCategory(),
                limited ? i.getCategory().label() : i.getItemName(), limited ? null : i.getDescription(),
                LocationResponse.from(i.getLocation()), i.getEventDate(), i.getStatus(), limited, i.getQuestion(),
                i.getCreatedAt(), details);
    }
}
