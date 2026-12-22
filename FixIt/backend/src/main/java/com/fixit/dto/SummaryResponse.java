package com.fixit.dto;

/** Dashboard counts. Scoped to the caller: a resident's own requests, or everything for a technician. */
public record SummaryResponse(long open, long inProgress, long onHold, long resolved, long total, long urgentOpen, long slaBreached, long resolvedThisWeek) {
}
