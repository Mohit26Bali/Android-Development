package com.quickcart.quickcart_backend.service;

import com.quickcart.quickcart_backend.entity.OrderStatus;

import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.util.Map;

// Turns "order status changed" into a short message for the customer.
// - AFTER_COMMIT: only runs once the change is safely saved.
// - @Async: runs on another thread, so the admin's request does not wait for
//   the network call to Expo.
@Component
public class OrderStatusNotificationListener {

    private final PushNotificationService pushNotificationService;

    public OrderStatusNotificationListener(
            PushNotificationService pushNotificationService) {
        this.pushNotificationService = pushNotificationService;
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onStatusChanged(OrderStatusChangedEvent event) {

        pushNotificationService.sendToCustomer(
                event.userId(),
                titleFor(event.status()),
                "Order #" + event.orderId() + " " + messageFor(event.status()),
                // The app uses this to open the right order when tapped
                Map.of("type", "order", "orderId", event.orderId()));
    }

    static String titleFor(OrderStatus status) {
        return switch (status) {
            case PENDING_PAYMENT -> "Payment pending";
            case PAYMENT_FAILED -> "Payment failed";
            case PLACED -> "Order placed";
            case CONFIRMED -> "Order confirmed";
            case SHIPPED -> "Order shipped";
            case DELIVERED -> "Order delivered";
            case CANCELLED -> "Order cancelled";
        };
    }

    static String messageFor(OrderStatus status) {
        return switch (status) {
            case PENDING_PAYMENT -> "is waiting for your payment.";
            case PAYMENT_FAILED -> "payment did not go through. Please try again.";
            case PLACED -> "has been placed. Thank you for shopping with QuickCart!";
            case CONFIRMED -> "has been confirmed and is being prepared.";
            case SHIPPED -> "is on its way to you.";
            case DELIVERED -> "has been delivered. Enjoy!";
            case CANCELLED -> "has been cancelled.";
        };
    }
}
