package com.splitmate.splitmate.dto;

// What the API sends back after login or sign-up
public record LoginResponse(
        // Bearer token used to authenticate later API requests.
        String token,
        // Identifies the signed-in member.
        Long memberId,
        String name,
        String email
) {
}

/*
 * Returns this JSON:
 * {
 *   "token": "eyJhbGciOiJIUzI1NiJ9...",
 *   "memberId": 1,
 *   "name": "Mohit Bali",
 *   "email": "mohit.bali@example.com"
 * }
 */
