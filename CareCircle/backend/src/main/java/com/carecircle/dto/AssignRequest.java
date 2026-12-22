package com.carecircle.dto;

import jakarta.validation.constraints.NotNull;

public record AssignRequest(@NotNull(message = "Choose who should do it") Long assigneeId) {
}
