package com.carecircle.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;

/**
 * Body of POST /api/tasks. `status` is accepted only so it can be REJECTED unless it is OPEN (new tasks always start OPEN).
 * Past due dates are allowed on purpose, so overdue tasks can be demonstrated.
 */
public record TaskRequest(
        @NotBlank(message = "Title is required") @Size(max = 100, message = "Title is too long (100 characters max)") String title,
        @Size(max = 500, message = "Notes are too long (500 characters max)") String description,
        @NotBlank(message = "Pick a category")
        @Pattern(regexp = "Cleaning|Kitchen|Laundry|Plants|Pets|Shopping|Bills|School|Events|Other", message = "Pick a valid category") String category,
        @NotNull(message = "Choose who should do it") Long assigneeId,
        @NotNull(message = "Pick a due date") LocalDate dueDate,
        @Pattern(regexp = "LOW|MEDIUM|HIGH", message = "Priority must be LOW, MEDIUM or HIGH") String priority,
        @Pattern(regexp = "NONE|DAILY|WEEKLY", message = "Repeat must be NONE, DAILY or WEEKLY") String recurrence,
        Boolean rotate,
        @Pattern(regexp = "OPEN", message = "New tasks always start as OPEN") String status) {
}
