package com.quickcart.quickcart_backend.dto;

import com.quickcart.quickcart_backend.entity.OrderStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateOrderStatusRequest(
        @NotNull OrderStatus status
) {
}
