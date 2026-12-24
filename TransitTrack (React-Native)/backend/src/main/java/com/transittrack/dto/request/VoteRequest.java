package com.transittrack.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** deviceKey is a random id the app makes once. It says nothing about the person; it only stops double votes. */
public record VoteRequest(
        @NotNull(message = "Say whether it is still true") Boolean stillTrue,
        @NotNull(message = "deviceKey is required")
        @Size(min = 8, max = 64, message = "deviceKey must be 8 to 64 characters") String deviceKey) {
}
