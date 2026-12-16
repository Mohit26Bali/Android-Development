package com.splitmate.splitmate.dto;

import com.splitmate.splitmate.entity.Member;

// What the API sends to the app for one member
public record MemberResponse(
        Long id,
        String name,
        String email
) {

    // Exposes only public member details, not the password hash.
    public static MemberResponse from(Member member) {
        return new MemberResponse(
                member.getId(),
                member.getName(),
                member.getEmail()
        );
    }
}













/*
 * Returns this JSON:
 * {
 *   "id": 1,
 *   "name": "Mohit Bali",
 *   "email": "mohit.bali@example.com"
 * }
 */
