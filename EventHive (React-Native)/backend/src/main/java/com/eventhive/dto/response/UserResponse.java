package com.eventhive.dto.response;

import com.eventhive.entity.AppUser;
import com.eventhive.entity.Role;

public record UserResponse(Long id, String name, String email, Role role) {

    public static UserResponse from(AppUser u) {
        return new UserResponse(u.getId(), u.getName(), u.getEmail(), u.getRole());
    }
}
