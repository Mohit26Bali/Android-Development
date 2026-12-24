package com.transittrack.dto.request;

import com.transittrack.entity.IssueType;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * There is no status field on purpose: every report starts OPEN, whatever the client sends.
 * clientKey is a random id made by the phone; sending the same key again returns the first report.
 */
public record CreateReportRequest(
        @NotNull(message = "Choose a route") Long routeId,
        @NotNull(message = "Choose a stop") Long stopId,
        @NotNull(message = "Choose what went wrong") IssueType issueType,
        @NotBlank(message = "Describe what happened")
        @Size(max = 500, message = "Description can be at most 500 characters") String description,
        @Min(value = 1, message = "Delay must be at least 1 minute")
        @Max(value = 120, message = "Delay can be at most 120 minutes") Integer delayMinutes,
        @Size(min = 8, max = 64, message = "clientKey must be 8 to 64 characters") String clientKey) {
}
