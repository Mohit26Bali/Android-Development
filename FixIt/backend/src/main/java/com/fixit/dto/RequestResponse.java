package com.fixit.dto;

import com.fixit.entity.MaintenanceRequest;
import com.fixit.entity.Status;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * A request as the app sees it. Computed here so every screen agrees:
 *  - code: the human ticket id, e.g. FX-0007
 *  - slaDueAt: createdAt + the priority's resolution target (HIGH 24 h, MEDIUM 72 h, LOW 7 days)
 *  - slaBreached: still unresolved past that time, or resolved after it
 *  - allowedNextStatuses: the legal moves from the current status (the state machine)
 */
public record RequestResponse(
        Long id, String code, String title, String description, String category, String location, String priority, String status,
        LocalDateTime createdAt, LocalDateTime updatedAt, LocalDateTime resolvedAt, LocalDate preferredVisitDate,
        String residentName, String residentFlat, LocalDateTime slaDueAt, boolean slaBreached, List<String> allowedNextStatuses) {

    public static RequestResponse of(MaintenanceRequest r, LocalDateTime now) {
        LocalDateTime due = r.getCreatedAt().plusHours(r.getPriority().getSlaHours());
        boolean breached = r.getStatus() == Status.RESOLVED ? r.getResolvedAt() != null && r.getResolvedAt().isAfter(due) : now.isAfter(due);
        return new RequestResponse(r.getId(), "FX-%04d".formatted(r.getId()), r.getTitle(), r.getDescription(), r.getCategory(), r.getLocation(),
                r.getPriority().name(), r.getStatus().name(), r.getCreatedAt(), r.getUpdatedAt(), r.getResolvedAt(), r.getPreferredVisitDate(),
                r.getResident().getName(), r.getResident().getFlat(), due, breached, r.getStatus().next().stream().map(Enum::name).toList());
    }
}
