package com.pantrypal.dto;

import java.time.Instant;

/** Returned by login/register: the JWT to send as "Authorization: Bearer <token>" plus who it belongs to. */
public record AuthResponse(String token, Instant expiresAt, UserInfo user) {
    public record UserInfo(Long id, String name, String email) {}
}
