package com.carecircle.dto;

import com.carecircle.entity.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * A task as the app sees it. Everything the UI would otherwise have to guess is decided here:
 *  - overdue: still OPEN and the due date is before today (date comparison uses the server's local date)
 *  - points: what it is worth while open, what was awarded once completed
 *  - canComplete / canReopen / canReassign / canDelete: the CALLER's permissions, so the app just follows them
 */
public record TaskResponse(
        Long id, String title, String description, String category, String priority, String status, String recurrence, boolean rotate,
        LocalDate dueDate, LocalDateTime createdAt, LocalDateTime completedAt, int points, boolean overdue,
        MemberRef assignee, String createdByName, String completedByName, Long nextTaskId,
        boolean canComplete, boolean canReopen, boolean canReassign, boolean canDelete) {

    public record MemberRef(Long id, String name, String roleLabel, String avatarEmoji, String color) {
        public static MemberRef of(HouseholdMember m) { return new MemberRef(m.getId(), m.getName(), m.getRoleLabel(), m.getAvatarEmoji(), m.getColor()); }
    }

    public static TaskResponse of(Task t, HouseholdMember caller, LocalDate today) {
        boolean open = t.getStatus() == Status.OPEN;
        boolean manage = caller.isAdult() || t.getAssignee().getId().equals(caller.getId());
        boolean overdue = open && t.getDueDate().isBefore(today);
        return new TaskResponse(t.getId(), t.getTitle(), t.getDescription(), t.getCategory(), t.getPriority().name(), t.getStatus().name(),
                t.getRecurrence().name(), t.isRotate(), t.getDueDate(), t.getCreatedAt(), t.getCompletedAt(),
                open ? t.getPriority().getPoints() : t.getPoints(), overdue, MemberRef.of(t.getAssignee()), t.getCreatedBy().getName(),
                t.getCompletedBy() == null ? null : t.getCompletedBy().getName(), t.getNextTaskId(),
                open && manage, !open && manage && t.getNextTaskId() == null, open && caller.isAdult(),
                caller.isAdult() || t.getCreatedBy().getId().equals(caller.getId()));
    }
}
