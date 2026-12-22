package com.carecircle.dto;

/** Dashboard counts for one assignee (or everyone). overdue = OPEN and due before today. */
public record SummaryResponse(long dueToday, long overdue, long open, long completed, long completedToday) {
}
