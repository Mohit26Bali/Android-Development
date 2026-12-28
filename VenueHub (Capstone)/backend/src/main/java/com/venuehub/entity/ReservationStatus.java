package com.venuehub.entity;

/**
 * PENDING_PAYMENT: the slot is held while the member pays (it is released if they do not pay in time).
 * CONFIRMED: paid (or free), the booking stands. CANCELLED: given up. EXPIRED: not paid in time, slot released.
 * PENDING_PAYMENT and CONFIRMED both HOLD their slots; the other two do not.
 */
public enum ReservationStatus {
    PENDING_PAYMENT,
    CONFIRMED,
    CANCELLED,
    EXPIRED
}
