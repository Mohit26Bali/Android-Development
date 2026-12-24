package com.transittrack.dto.response;

/** The confirmation screen shows this message and report.id. */
public record ReportCreatedResponse(String message, ReportResponse report) {
}
