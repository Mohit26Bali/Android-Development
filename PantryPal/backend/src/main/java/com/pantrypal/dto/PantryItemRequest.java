package com.pantrypal.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

/** Body for POST/PUT /api/pantry. Past expiry dates are allowed on purpose (to demo expired items). */
public record PantryItemRequest(
        @NotBlank(message = "Name is required") String name,
        String category,
        @NotNull(message = "Quantity is required")
        @DecimalMin(value = "0.0", inclusive = false, message = "Quantity must be greater than zero") BigDecimal quantity,
        @NotBlank(message = "Unit is required") String unit,
        LocalDate expiryDate,
        @DecimalMin(value = "0.0", message = "Minimum quantity cannot be negative") BigDecimal minimumQuantity) {
}
