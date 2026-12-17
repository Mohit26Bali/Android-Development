package com.splitmate.splitmate.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

// What the app sends to add someone to a group: their account's email
public record AddMemberRequest(

        @NotBlank(message = "Enter an email")
        @Email(message = "Enter a valid email")
        String email
) {
}

/*
 * The app sends this JSON:
 * { "email": "rahul.bhat@example.com" }
 */
