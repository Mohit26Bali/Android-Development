package com.quickcart.quickcart_backend.dto;

import com.quickcart.quickcart_backend.entity.AddressType;
import com.quickcart.quickcart_backend.entity.OrderStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record OrderResponse(
        Long orderId,
        String customerName,
        String customerEmail,
        LocalDateTime orderDate,
        OrderStatus status,
        BigDecimal totalAmount,
        List<OrderItemResponse> items,

        // Delivery address, copied into the order when it was placed.
        // All null for orders placed before addresses existed.
        String recipientName,
        String deliveryPhone,
        String deliveryAddressLine1,
        String deliveryAddressLine2,
        String deliveryCity,
        String deliveryState,
        String deliveryPinCode,
        AddressType deliveryAddressType
) {
}
