package com.campusconnect.dto.request;

import jakarta.validation.constraints.NotBlank;

public record HandoverRequest(@NotBlank(message = "Enter the code") String code) {
}
