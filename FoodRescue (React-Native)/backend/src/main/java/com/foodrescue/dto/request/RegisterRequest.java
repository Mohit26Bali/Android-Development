package com.foodrescue.dto.request;

import com.foodrescue.entity.Role;
import com.foodrescue.validation.StrongPassword;
import com.foodrescue.validation.ValidPhone;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank(message = "Name is required")
        @Size(max = 100, message = "Name can be at most 100 characters") String name,
        @NotBlank(message = "Email is required")
        @Email(message = "Enter a valid email address")
        @Size(max = 150, message = "Email can be at most 150 characters") String email,
        @NotBlank(message = "Password is required")
        @StrongPassword String password,
        @NotBlank(message = "Phone number is required")
        @ValidPhone String phone,
        @NotBlank(message = "Address is required")
        @Size(min = 10, max = 255, message = "Enter the full address (10 to 255 characters)") String address,
        @NotNull(message = "Choose an account type") Role role,
        Long organisationId) {
}
