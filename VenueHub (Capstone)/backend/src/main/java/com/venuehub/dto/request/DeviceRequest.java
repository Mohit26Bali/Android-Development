package com.venuehub.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** The phone's push token (an Expo push token looks like ExponentPushToken[...]). */
public record DeviceRequest(
        @NotBlank(message = "Token is required")
        @Size(max = 200, message = "Token is too long")
        @Pattern(regexp = "^(Exponent|Expo)PushToken\\[.+\\]$", message = "That is not an Expo push token") String token,
        @NotBlank(message = "Platform is required") @Size(max = 20) String platform) {
}
