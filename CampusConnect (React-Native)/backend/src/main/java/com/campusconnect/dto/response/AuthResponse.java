package com.campusconnect.dto.response;

public record AuthResponse(String token, UserResponse user) {
}
