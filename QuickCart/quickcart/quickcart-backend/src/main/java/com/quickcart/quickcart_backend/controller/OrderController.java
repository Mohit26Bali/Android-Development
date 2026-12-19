package com.quickcart.quickcart_backend.controller;

import com.quickcart.quickcart_backend.dto.OrderResponse;
import com.quickcart.quickcart_backend.dto.PlaceOrderResponse;
import com.quickcart.quickcart_backend.service.OrderService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

import com.quickcart.quickcart_backend.dto.PlaceOrderRequest;
import jakarta.validation.Valid;


import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    // ORDER HISTORY (customer)
    @GetMapping
    public List<OrderResponse> myOrders(@AuthenticationPrincipal Jwt jwt) {

        return orderService.getMyOrders(jwt.getSubject());
    }

    // ORDER DETAILS
    @GetMapping("/{orderId}")
    public OrderResponse getOrder(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long orderId) {

        return orderService.getOrder(jwt.getSubject(), orderId);
    }

    // CANCEL (customer, before the order is confirmed)
    @PutMapping("/{orderId}/cancel")
    public OrderResponse cancel(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long orderId) {

        return orderService.cancelOrder(jwt.getSubject(), orderId);
    }

    // PLACE ORDER
    @PostMapping
    public ResponseEntity<PlaceOrderResponse> placeOrder(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody(required = false) PlaceOrderRequest request) {

        String email = jwt.getSubject();

        OrderResponse order = orderService.placeOrder(email, request);

        PlaceOrderResponse response =
                new PlaceOrderResponse("Order placed successfully", order);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}
