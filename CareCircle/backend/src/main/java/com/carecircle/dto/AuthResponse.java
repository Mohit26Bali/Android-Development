package com.carecircle.dto;

import java.time.Instant;

public record AuthResponse(String token, Instant expiresAt, ProfileResponse member) {
}
