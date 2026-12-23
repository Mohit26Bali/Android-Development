package com.quickcart.quickcart_backend.dto;

import java.math.BigDecimal;
import java.util.List;

// unpaidOrderId is set while an online order is waiting for payment. The cart
// is locked then: it can be viewed, but not changed.
public record CartResponse(
        Long cartId,
        List<CartItemResponse> items,
        BigDecimal totalAmount,
        int totalItems,
        Long unpaidOrderId
) {}
