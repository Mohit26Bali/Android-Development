package com.transittrack.dto.request;

import com.transittrack.entity.CrowdLevel;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CrowdRequest(
        @NotNull(message = "Choose how full it is") CrowdLevel level,
        @NotNull(message = "deviceKey is required")
        @Size(min = 8, max = 64, message = "deviceKey must be 8 to 64 characters") String deviceKey) {
}
