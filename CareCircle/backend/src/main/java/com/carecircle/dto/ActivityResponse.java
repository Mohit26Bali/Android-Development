package com.carecircle.dto;

import com.carecircle.entity.TaskActivity;
import java.time.LocalDateTime;

public record ActivityResponse(Long id, String action, String note, String actorName, LocalDateTime createdAt) {
    public static ActivityResponse of(TaskActivity a) { return new ActivityResponse(a.getId(), a.getAction(), a.getNote(), a.getActorName(), a.getCreatedAt()); }
}
