package com.quickcart.quickcart_backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record PushTokenRequest(

        @NotBlank(message = "Expo push token is required")
        @Size(max = 255, message = "Expo push token is too long")
        String expoPushToken,

        @NotBlank(message = "Device platform is required")
        @Pattern(
                regexp = "ANDROID|IOS",
                message = "Device platform must be ANDROID or IOS"
        )
        String devicePlatform
) {
}
