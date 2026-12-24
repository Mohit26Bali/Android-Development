package com.foodrescue.dto.response;

import com.foodrescue.entity.AppUser;
import com.foodrescue.entity.Role;

/** The logged-in user's own details, for the Profile screen. Never includes the password. */
public record ProfileResponse(
        Long id,
        String name,
        String email,
        Role role,
        String phone,
        String address,
        Long organisationId,
        String organisationName) {

    public static ProfileResponse from(AppUser user, String organisationName) {
        return new ProfileResponse(user.getId(), user.getName(), user.getEmail(), user.getRole(), user.getPhone(),
                user.getAddress(), user.getOrganisationId(), organisationName);
    }
}
