package com.quickcart.quickcart_backend.dto;

import com.quickcart.quickcart_backend.model.Product;

import java.math.BigDecimal;
import java.util.List;

public record ProductResponse(
        Long id,
        String name,
        BigDecimal price,
        String category,
        String description,
        List<String> features,
        int stockQuantity,
        String imageUrl // null when the product has no picture
) {
    public static ProductResponse from(Product product) {
        return new ProductResponse(
                product.getId(),
                product.getName(),
                product.getPrice(),
                product.getCategory(),
                product.getDescription(),
                List.copyOf(product.getFeatures()),
                product.getStockQuantity(),
                product.getImageUrl());
    }
}
