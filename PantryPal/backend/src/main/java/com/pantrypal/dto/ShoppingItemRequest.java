package com.pantrypal.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record ShoppingItemRequest(
        @NotBlank(message = "Name is required") String name,
        @NotNull(message = "Quantity is required")
        @DecimalMin(value = "0.0", inclusive = false, message = "Quantity must be greater than zero") BigDecimal quantity,
        @NotBlank(message = "Unit is required") String unit) {
}
