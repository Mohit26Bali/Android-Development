package com.quickcart.quickcart_backend.service;

import com.quickcart.quickcart_backend.entity.OrderStatus;

// Announced by OrderService when an order is placed or its status changes.
// It is delivered only AFTER the database change is saved, so a customer is
// never told about something that was rolled back.
public record OrderStatusChangedEvent(
        Long userId,
        Long orderId,
        OrderStatus status) {
}
