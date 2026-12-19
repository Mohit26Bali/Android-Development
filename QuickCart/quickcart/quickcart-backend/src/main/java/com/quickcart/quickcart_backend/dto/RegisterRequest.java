package com.quickcart.quickcart_backend.dto;

public record RegisterRequest(
        String name,
        String email,
        String password,
        String phoneNumber  // optional
) {
}
