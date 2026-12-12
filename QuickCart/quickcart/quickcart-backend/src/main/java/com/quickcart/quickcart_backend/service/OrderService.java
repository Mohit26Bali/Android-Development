package com.quickcart.quickcart_backend.service;

import com.quickcart.quickcart_backend.dto.OrderItemResponse;
import com.quickcart.quickcart_backend.dto.OrderResponse;

import com.quickcart.quickcart_backend.entity.Cart;
import com.quickcart.quickcart_backend.entity.CartItem;
import com.quickcart.quickcart_backend.entity.Order;
import com.quickcart.quickcart_backend.entity.OrderItem;
import com.quickcart.quickcart_backend.entity.OrderStatus;
import com.quickcart.quickcart_backend.entity.Role;
import com.quickcart.quickcart_backend.entity.User;

import com.quickcart.quickcart_backend.repository.CartRepository;
import com.quickcart.quickcart_backend.repository.OrderRepository;
import com.quickcart.quickcart_backend.repository.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@Transactional
public class OrderService {

    private final OrderRepository orderRepository;
    private final CartRepository cartRepository;
    private final UserRepository userRepository;

    public OrderService(
            OrderRepository orderRepository,
            CartRepository cartRepository,
            UserRepository userRepository) {

        this.orderRepository = orderRepository;
        this.cartRepository = cartRepository;
        this.userRepository = userRepository;
    }

    // Find customer using authenticated email
    private User getCustomer(String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"));

        if (user.getRole() != Role.CUSTOMER) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only customers can place orders");
        }

        return user;
    }

    // Convert Order entity into OrderResponse DTO
    private OrderResponse toOrderResponse(Order order) {

        List<OrderItemResponse> itemResponses =
                order.getItems().stream()
                        .map(item -> new OrderItemResponse(
                                item.getProductId(),
                                item.getProductName(),
                                item.getUnitPrice(),
                                item.getQuantity(),
                                item.getSubtotal()))
                        .toList();

        return new OrderResponse(
                order.getId(),
                order.getUser().getName(),
                order.getUser().getEmail(),
                order.getOrderDate(),
                order.getStatus(),
                order.getTotalAmount(),
                itemResponses);
    }

    // PLACE ORDER
    public OrderResponse placeOrder(String email) {

        // Step 1: Identify authenticated customer
        User user = getCustomer(email);

        // Step 2: Retrieve customer's cart. A customer who never added
        // anything has no cart yet, which is the same as an empty one.
        Cart cart = cartRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Cannot place an order with an empty cart"));

        // Step 3: Validate cart
        if (cart.getItems().isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot place an order with an empty cart");
        }

        // Step 4: Create a new order
        Order order = new Order(user);

        // Step 5: Convert cart items into order items, using the current
        // product name and price from the database as the snapshot
        for (CartItem cartItem : cart.getItems()) {

            OrderItem orderItem = new OrderItem(
                    cartItem.getProduct().getId(),
                    cartItem.getProduct().getName(),
                    cartItem.getProduct().getPrice(),
                    cartItem.getQuantity());

            order.addItem(orderItem);
        }

        // Step 6: Calculate order total
        order.calculateTotal();

        // Step 7: Save order and order items
        Order savedOrder = orderRepository.save(order);

        // Step 8: Clear customer's cart (same transaction as the order)
        cart.getItems().clear();

        cartRepository.save(cart);

        // Step 9: Convert saved entity into response DTO
        return toOrderResponse(savedOrder);
    }

    // ORDER HISTORY: the customer's own orders, newest first
    @Transactional(readOnly = true)
    public List<OrderResponse> getMyOrders(String email) {

        User user = getCustomer(email);

        return orderRepository
                .findByUserIdOrderByOrderDateDesc(user.getId())
                .stream()
                .map(this::toOrderResponse)
                .toList();
    }

    // ORDER DETAILS: a customer sees only their own orders,
    // an admin can see any order
    @Transactional(readOnly = true)
    public OrderResponse getOrder(String email, Long orderId) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"));

        Order order = user.getRole() == Role.ADMIN
                ? orderRepository.findById(orderId).orElse(null)
                : orderRepository.findByIdAndUserId(orderId, user.getId())
                        .orElse(null);

        if (order == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Order not found");
        }

        return toOrderResponse(order);
    }

    // CANCEL: a customer may cancel their own order until it is confirmed
    public OrderResponse cancelOrder(String email, Long orderId) {

        User user = getCustomer(email);

        Order order = orderRepository
                .findByIdAndUserId(orderId, user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found"));

        if (order.getStatus() != OrderStatus.PLACED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only orders that have not been confirmed can be cancelled");
        }

        order.setStatus(OrderStatus.CANCELLED);

        return toOrderResponse(order);
    }

    // ADMIN: every order, newest first
    @Transactional(readOnly = true)
    public List<OrderResponse> getAllOrders() {

        return orderRepository.findAllByOrderByOrderDateDesc()
                .stream()
                .map(this::toOrderResponse)
                .toList();
    }

    // ADMIN: move an order along its lifecycle
    public OrderResponse updateStatus(Long orderId, OrderStatus next) {

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found"));

        if (!order.getStatus().canMoveTo(next)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "An order that is " + order.getStatus()
                            + " cannot become " + next);
        }

        order.setStatus(next);

        return toOrderResponse(order);
    }
}
