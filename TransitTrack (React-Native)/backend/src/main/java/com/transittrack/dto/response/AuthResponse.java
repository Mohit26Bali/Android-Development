package com.transittrack.dto.response;

public record AuthResponse(String token, UserResponse user) {
}
