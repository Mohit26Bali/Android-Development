package com.quickcart.quickcart_backend.dto;
public record CustomerProfileResponse(
        Long userId,
        String name,
        String email,
        String phoneNumber,
        String role) {
}
