package com.pantrypal.dto;

import com.pantrypal.entity.ShoppingItem;
import java.math.BigDecimal;

public record ShoppingItemResponse(Long id, String name, BigDecimal quantity, String unit, boolean purchased) {
    public static ShoppingItemResponse from(ShoppingItem s) {
        return new ShoppingItemResponse(s.getId(), s.getName(), s.getQuantity(), s.getUnit(), s.isPurchased());
    }
}
