package com.venuehub.dto.request;

import com.venuehub.validation.ValidPhone;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Step 2 of sign-up (and later, Profile): an Indian mobile number and the address in parts.
 * The PIN code is six digits and never starts with 0.
 */
public record UpdateContactRequest(
        @NotBlank(message = "Phone number is required") @ValidPhone String phone,
        @NotBlank(message = "Enter your house number and street")
        @Size(min = 5, max = 150, message = "House number and street must be between 5 and 150 characters") String addressLine,
        @NotBlank(message = "Enter your city")
        @Size(min = 2, max = 60, message = "City must be between 2 and 60 characters")
        @Pattern(regexp = "^[\\p{L}][\\p{L} .'-]*$", message = "City can only have letters, spaces, dots and dashes") String city,
        @NotBlank(message = "Enter your PIN code")
        @Pattern(regexp = "^[1-9][0-9]{5}$", message = "Enter a valid 6-digit PIN code") String pinCode) {
}
