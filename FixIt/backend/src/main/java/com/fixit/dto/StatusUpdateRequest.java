package com.fixit.dto;

import jakarta.validation.constraints.*;

public record StatusUpdateRequest(
        @NotBlank(message = "Status is required") @Pattern(regexp = "OPEN|IN_PROGRESS|ON_HOLD|RESOLVED", message = "Status must be OPEN, IN_PROGRESS, ON_HOLD or RESOLVED") String status,
        @Size(max = 500, message = "Note is too long (500 characters max)") String note) {
}
