package com.carecircle.dto;

import jakarta.validation.constraints.*;

/** Body of POST /api/household/members (adults only). */
public record MemberRequest(
        @NotBlank(message = "Name is required") @Size(max = 40, message = "Name is too long") String name,
        @NotBlank(message = "Role label is required (e.g. Mum, Teen, Kid)") @Size(max = 20, message = "Role label is too long") String roleLabel,
        boolean adult,
        @NotBlank(message = "Pick an avatar") @Size(max = 16, message = "Avatar is too long") String avatarEmoji,
        @NotBlank(message = "Pick a colour") @Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "Colour must look like #FF8A65") String color,
        @NotBlank(message = "Set a PIN") @Pattern(regexp = "^\\d{4}$", message = "PIN must be 4 digits") String pin) {
}
