package com.transittrack.dto.response;

import com.transittrack.entity.AppUser;
import com.transittrack.entity.Role;

/** ridesHelped = shared rides that made a bus visible to others. commute is null until a stop is saved. */
public record UserResponse(Long id, String name, String email, Role role, Commute commute, int ridesHelped) {

    public record Commute(Long routeId, Long stopId) {
    }

    public static UserResponse from(AppUser u, int ridesHelped) {
        Commute commute = u.getCommuteRouteId() == null ? null : new Commute(u.getCommuteRouteId(), u.getCommuteStopId());
        return new UserResponse(u.getId(), u.getName(), u.getEmail(), u.getRole(), commute, ridesHelped);
    }
}
