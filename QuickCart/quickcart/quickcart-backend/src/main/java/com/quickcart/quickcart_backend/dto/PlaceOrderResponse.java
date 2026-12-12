package com.quickcart.quickcart_backend.dto;

public record PlaceOrderResponse(
        String message,
        OrderResponse order
) {
}
