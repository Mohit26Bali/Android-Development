package com.campusconnect.dto.request;

import java.time.LocalDate;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import com.campusconnect.entity.ItemCategory;
import com.campusconnect.entity.ReportType;

/**
 * A lost or found item. There is no status: a new post is always OPEN.
 * question and privateDetail are only for found items: something the listing does not say, to recognise the owner by.
 */
public record ReportRequest(
        @NotNull(message = "Choose lost or found") ReportType reportType,
        @NotBlank(message = "Enter what it is")
        @Size(max = 80, message = "Use at most 80 characters") String itemName,
        @NotNull(message = "Choose a category") ItemCategory category,
        @Size(max = 500, message = "Use at most 500 characters") String description,
        @NotNull(message = "Choose a place") Long locationId,
        @NotNull(message = "Choose a date") LocalDate eventDate,
        @Size(max = 160, message = "Use at most 160 characters") String question,
        @Size(max = 300, message = "Use at most 300 characters") String privateDetail,
        @Size(max = 60, message = "Use at most 60 characters") String reporterName,
        @Pattern(regexp = "\\+?[0-9 -]{7,18}", message = "This is not a phone number") String contact,
        @Size(min = 8, max = 64, message = "Must be 8 to 64 characters") String clientKey) {
}
