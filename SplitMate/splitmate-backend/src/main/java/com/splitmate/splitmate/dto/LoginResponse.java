package com.splitmate.splitmate.dto;

// What the API sends back after a successful login
public record LoginResponse(
        // Bearer token used to authenticate later API requests.
        String token,
        // Identifies the signed-in member.
        Long memberId,
        String name,
        // Household the member is currently associated with.
        Long groupId
) {
}















/*
 * Returns this JSON:
 * {
 *   "token": "eyJhbGciOiJIUzI1NiJ9...",
 *   "memberId": 1,
 *   "name": "Mohit Bali",
 *   "groupId": 1
 * }
 */
