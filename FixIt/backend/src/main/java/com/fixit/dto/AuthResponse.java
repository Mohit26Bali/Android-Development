package com.fixit.dto;

import java.time.Instant;
import java.util.List;

/** Login/register/switch-role result: the JWT (it carries the ACTIVE role) and who it belongs to. */
public record AuthResponse(String token, Instant expiresAt, UserInfo user) {
    /** role = the role this token acts as right now; roles = every role the account may switch to. */
    public record UserInfo(Long id, String name, String email, String flat, String role, List<String> roles) {}
}
