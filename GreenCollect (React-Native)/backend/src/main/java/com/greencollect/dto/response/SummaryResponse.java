package com.greencollect.dto.response;

/** Counts of exactly those requests that GET /api/collections lists for the same person. */
public record SummaryResponse(long requested, long scheduled, long collected, long cancelled) {
}
