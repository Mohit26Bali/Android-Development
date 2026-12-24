package com.eventhive.dto.response;

public record AuthResponse(String token, UserResponse user) {
}
