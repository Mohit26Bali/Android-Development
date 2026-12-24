package com.eventhive.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * waitlist: join the waiting list if there is no seat left. Without it, a full event answers 409.
 * clientKey: the same for every retry, so a lost answer never leads to a second registration.
 */
public record RegistrationRequest(
        @NotBlank(message = "Enter your name")
        @Size(max = 60, message = "Name can be at most 60 characters") String participantName,
        @NotBlank(message = "Enter an email or phone number")
        @Size(max = 120, message = "Contact can be at most 120 characters") String contact,
        @Size(max = 300, message = "Note can be at most 300 characters") String note,
        Boolean waitlist,
        @Size(max = 64) String clientKey) {

    // Left out means no
    public RegistrationRequest {
        waitlist = Boolean.TRUE.equals(waitlist);
    }
}
