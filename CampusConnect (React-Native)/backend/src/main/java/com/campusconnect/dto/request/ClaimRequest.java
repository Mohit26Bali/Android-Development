package com.campusconnect.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Name and phone may be left out when signed in. lostReference: the claimant's own post about losing it, if there is one. */
public record ClaimRequest(
        @Size(max = 60, message = "Use at most 60 characters") String claimantName,
        @Pattern(regexp = "\\+?[0-9 -]{7,18}", message = "This is not a phone number") String contact,
        @NotBlank(message = "Say how we can tell it is yours")
        @Size(max = 500, message = "Use at most 500 characters") String identifyingDetails,
        @Size(max = 20, message = "This is not a reference") String lostReference,
        @Size(min = 8, max = 64, message = "Must be 8 to 64 characters") String clientKey) {
}
