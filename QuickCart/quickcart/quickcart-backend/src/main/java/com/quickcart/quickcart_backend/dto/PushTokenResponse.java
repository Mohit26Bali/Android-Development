package com.quickcart.quickcart_backend.dto;

import java.time.LocalDateTime;

public record PushTokenResponse(
        Long id,
        String devicePlatform,
        boolean active,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
