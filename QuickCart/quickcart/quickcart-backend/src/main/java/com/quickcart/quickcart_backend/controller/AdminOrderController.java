package com.quickcart.quickcart_backend.controller;

import com.quickcart.quickcart_backend.dto.OrderResponse;
import com.quickcart.quickcart_backend.dto.UpdateOrderStatusRequest;
import com.quickcart.quickcart_backend.service.OrderService;

import jakarta.validation.Valid;

import org.springframework.web.bind.annotation.*;

import java.util.List;

// Only reachable by ADMIN: see SecurityConfig
@RestController
@RequestMapping("/api/admin/orders")
public class AdminOrderController {

    private final OrderService orderService;

    public AdminOrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @GetMapping
    public List<OrderResponse> allOrders() {

        return orderService.getAllOrders();
    }

    // PUT and PATCH do the same here: only the status changes
    @RequestMapping(path = "/{orderId}/status",
            method = {RequestMethod.PUT, RequestMethod.PATCH})
    public OrderResponse updateStatus(
            @PathVariable Long orderId,
            @Valid @RequestBody UpdateOrderStatusRequest request) {

        return orderService.updateStatus(orderId, request.status());
    }
}
