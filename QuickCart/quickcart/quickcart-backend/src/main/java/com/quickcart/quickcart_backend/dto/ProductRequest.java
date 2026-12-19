package com.quickcart.quickcart_backend.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public record ProductRequest(
        @NotBlank String name,
        @NotNull @DecimalMin(value = "0.0", inclusive = false) BigDecimal price,
        @NotBlank String category,
        @NotBlank String description,
        List<String> features,
        @Min(0) Integer stockQuantity, // optional: null leaves stock unchanged
        // optional: null leaves the picture unchanged, "" removes it
        @Size(max = 500) @Pattern(regexp = "^$|^https?://\\S+$", message = "must be a web address starting with http:// or https://") String imageUrl
) {
}
