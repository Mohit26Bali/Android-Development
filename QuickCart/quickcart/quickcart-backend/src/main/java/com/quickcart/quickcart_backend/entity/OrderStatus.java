package com.quickcart.quickcart_backend.entity;

public enum OrderStatus {

    // Online payment: the order exists, but nothing is paid yet and no stock
    // is taken. Only a verified payment can move it on to CONFIRMED.
    PENDING_PAYMENT,
    PAYMENT_FAILED,

    PLACED,
    CONFIRMED,
    SHIPPED,
    DELIVERED,
    CANCELLED;

    // The only moves an order may make
    public boolean canMoveTo(OrderStatus next) {
        return switch (this) {
            case PENDING_PAYMENT -> next == CONFIRMED
                    || next == PAYMENT_FAILED || next == CANCELLED;
            // A late success (a retry, or the webhook) may still arrive
            case PAYMENT_FAILED -> next == CONFIRMED || next == CANCELLED;
            case PLACED -> next == CONFIRMED || next == CANCELLED;
            case CONFIRMED -> next == SHIPPED || next == CANCELLED;
            case SHIPPED -> next == DELIVERED;
            case DELIVERED, CANCELLED -> false;
        };
    }

    // True while the customer still owes money for this order
    public boolean isUnpaid() {
        return this == PENDING_PAYMENT || this == PAYMENT_FAILED;
    }

    // These orders are not sales (used by the analytics charts)
    public boolean countsAsSale() {
        return this != CANCELLED && !isUnpaid();
    }
}
