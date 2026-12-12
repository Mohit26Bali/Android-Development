package com.avenir.dto;

/**
 * What the server returns after a successful login. A DTO, so the password
 * hash in the Customer entity is never sent out.
 */
public record LoginResponse(
        String token,
        String name,
        String email,
        String role
) {
}
