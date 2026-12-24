package com.foodrescue.dto.response;

import com.foodrescue.entity.Role;

public record AuthResponse(
        String token,
        Long userId,
        String name,
        Role role,
        Long organisationId) {
}
