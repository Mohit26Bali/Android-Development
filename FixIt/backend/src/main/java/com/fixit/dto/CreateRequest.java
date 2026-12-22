package com.fixit.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;

/**
 * Body of POST /api/maintenance-requests. Note there is no way to choose the status: `status` is accepted only so we can
 * REJECT it when it is anything but OPEN (the brief: "client cannot create as RESOLVED").
 */
public record CreateRequest(
        @NotBlank(message = "Title is required") @Size(max = 100, message = "Title is too long (100 characters max)") String title,
        @NotBlank(message = "Description is required") @Size(max = 1000, message = "Description is too long (1000 characters max)") String description,
        @NotBlank(message = "Category is required")
        @Pattern(regexp = "Plumbing|Electrical|Appliance|Carpentry|Painting|Pest Control|Air Conditioning|Cleaning|Other", message = "Pick a valid category") String category,
        @NotBlank(message = "Location is required") @Size(max = 80, message = "Location is too long") String location,
        @NotBlank(message = "Priority is required") @Pattern(regexp = "LOW|MEDIUM|HIGH", message = "Priority must be LOW, MEDIUM or HIGH") String priority,
        @FutureOrPresent(message = "Preferred visit date cannot be in the past") LocalDate preferredVisitDate,
        @Pattern(regexp = "OPEN", message = "New requests always start as OPEN") String status) {
}
