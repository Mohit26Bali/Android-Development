package com.venuehub.entity;

/** CREATED: the order exists, nothing is paid yet. PAID: the money arrived. REFUNDED: it was given back in full. */
public enum PaymentStatus {
    CREATED,
    PAID,
    REFUNDED
}
