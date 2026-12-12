package com.quickcart.quickcart_backend.dto;

public record LoginRequest(
        String email,
        String password
) {
}
