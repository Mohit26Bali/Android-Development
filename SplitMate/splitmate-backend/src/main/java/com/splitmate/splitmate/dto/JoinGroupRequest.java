package com.splitmate.splitmate.dto;

import jakarta.validation.constraints.NotBlank;

// What the app sends to join a group
public record JoinGroupRequest(

        @NotBlank(message = "Enter the group code")
        String code
) {
}
