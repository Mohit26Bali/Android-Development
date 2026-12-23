package com.quickcart.quickcart_backend.entity;

public enum PaymentStatus {
    INITIATING, // attempt reserved, Razorpay order is being created
    CREATED,    // the Razorpay order exists, nothing paid yet
    VERIFIED,   // the payment was checked on the server
    FAILED
}
