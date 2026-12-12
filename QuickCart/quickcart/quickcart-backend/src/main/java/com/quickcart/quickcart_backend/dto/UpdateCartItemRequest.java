package com.quickcart.quickcart_backend.dto;

import jakarta.validation.constraints.Positive;

public record UpdateCartItemRequest(
        @Positive int quantity
) {}
