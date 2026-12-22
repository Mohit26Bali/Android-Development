package com.fixit.service;

import com.fixit.entity.Role;

/** Who is making the call: the user id and the role the TOKEN is acting as right now (taken from the verified JWT). */
public record Caller(Long userId, Role role) {
    public boolean isTechnician() { return role == Role.TECHNICIAN; }
}
