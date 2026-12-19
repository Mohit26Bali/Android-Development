package com.avenir.dto;

import com.avenir.entity.Customer;
import java.time.LocalDateTime;

/** The customer's own details. Never includes the password hash. */
public record ProfileResponse(
        String name,
        String email,
        String phone,
        String role,
        LocalDateTime memberSince // null for customers created before this field existed
) {
    public static ProfileResponse from(Customer c) {
        return new ProfileResponse(c.getName(), c.getEmail(), c.getPhone(),
                c.getRole().name(), c.getCreatedAt());
    }
}
