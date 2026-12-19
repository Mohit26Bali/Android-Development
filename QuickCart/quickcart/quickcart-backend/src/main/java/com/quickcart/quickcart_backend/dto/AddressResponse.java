package com.quickcart.quickcart_backend.dto;

import com.quickcart.quickcart_backend.entity.AddressType;

/** A saved address as the app sees it. */
public record AddressResponse(

        Long id,
        String recipientName,
        String phoneNumber,
        String addressLine1,
        String addressLine2,
        String city,
        String state,
        String pinCode,
        AddressType addressType,
        boolean defaultAddress

) {
}
