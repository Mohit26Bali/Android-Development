package com.campusconnect.dto.response;

import com.campusconnect.entity.AppUser;
import com.campusconnect.entity.Role;

public record UserResponse(Long id, String name, String email, Role role, String contact) {

    public static UserResponse from(AppUser u) {
        return new UserResponse(u.getId(), u.getName(), u.getEmail(), u.getRole(), u.getContact());
    }
}
