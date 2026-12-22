package com.carecircle.dto;

/**
 * Result of completing a task. pointsAwarded is 0 when the call was a repeat (completion is idempotent: completing an
 * already-completed task changes nothing and awards nothing). `next` is the follow-up occurrence when the task repeats.
 */
public record CompletionResponse(TaskResponse task, int pointsAwarded, boolean onTime, TaskResponse next) {
}
