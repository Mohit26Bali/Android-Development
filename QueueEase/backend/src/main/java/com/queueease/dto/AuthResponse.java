package com.queueease.dto;

import java.time.Instant;

/** Returned by login/register: the JWT (send as "Authorization: Bearer ...") plus who it belongs to. */
public record AuthResponse(String token, Instant expiresAt, UserInfo user) {
    public record UserInfo(Long id, String name, String mobile) {}
}
