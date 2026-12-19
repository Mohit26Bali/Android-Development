package com.quickcart.quickcart_backend.dto;

import com.quickcart.quickcart_backend.entity.AddressType;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** What the app sends to add or change a delivery address. */
public record AddressRequest(

        @NotBlank(message = "Recipient name is required")
        @Size(max = 100, message = "Recipient name cannot exceed 100 characters")
        String recipientName,

        @NotBlank(message = "Phone number is required")
        @Pattern(
                regexp = "^[+]?[0-9()\\-\\s]{7,20}$",
                message = "Enter a valid phone number")
        String phoneNumber,

        @NotBlank(message = "Address line 1 is required")
        @Size(max = 200, message = "Address line 1 cannot exceed 200 characters")
        String addressLine1,

        @Size(max = 200, message = "Address line 2 cannot exceed 200 characters")
        String addressLine2,

        @NotBlank(message = "City is required")
        @Size(max = 100, message = "City cannot exceed 100 characters")
        String city,

        @NotBlank(message = "State is required")
        @Size(max = 100, message = "State cannot exceed 100 characters")
        String state,

        @NotBlank(message = "PIN code is required")
        @Pattern(
                regexp = "^[0-9]{6}$",
                message = "PIN code must contain exactly 6 digits")
        String pinCode,

        @NotNull(message = "Address type is required")
        AddressType addressType,

        // true asks for this address to become the default
        boolean defaultAddress

) {
}
