package com.quickcart.quickcart_backend.dto;

import jakarta.validation.constraints.Positive;

// addressId is optional: leave it out to use the customer's default address
public record PlaceOrderRequest(
        @Positive(message = "Invalid delivery address ID")
        Long addressId
) {}
