package com.quickcart.quickcart_backend.dto;

import java.math.BigDecimal;
import java.util.List;

// The assistant's answer: a short text, plus cards the app draws under it.
// The cards come from OUR database (never from the model), so the prices,
// stock and statuses on them are always real.
public record ChatResponse(
        String reply,
        List<ProductCard> products,
        List<OrderCard> orders) {

    public record ProductCard(
            Long id,
            String name,
            String category,
            BigDecimal price,
            int stockQuantity,
            String imageUrl) {
    }

    public record OrderCard(
            Long orderId,
            String date,
            String status,
            BigDecimal total,
            int itemCount) {
    }
}
