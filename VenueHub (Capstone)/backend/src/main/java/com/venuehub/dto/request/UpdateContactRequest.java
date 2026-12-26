package com.venuehub.dto.request;

import com.venuehub.validation.ValidPhone;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Step 2 of sign-up (and later, Profile): an Indian mobile number and an address. */
public record UpdateContactRequest(
        @NotBlank(message = "Phone number is required") @ValidPhone String phone,
        @NotBlank(message = "Address is required")
        @Size(min = 10, max = 255, message = "Address must be between 10 and 255 characters") String address) {
}
