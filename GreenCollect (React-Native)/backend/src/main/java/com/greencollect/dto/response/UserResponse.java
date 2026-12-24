package com.greencollect.dto.response;

import com.greencollect.entity.AppUser;
import com.greencollect.entity.Role;

/** society is null for a collector; home and contact are only filled in for a resident. */
public record UserResponse(Long id, String name, String email, Role role, SocietyResponse society, String home,
                           String contact) {

    public static UserResponse from(AppUser u) {
        return new UserResponse(u.getId(), u.getName(), u.getEmail(), u.getRole(), SocietyResponse.from(u.getSociety()),
                u.getHome(), u.getContact());
    }
}
